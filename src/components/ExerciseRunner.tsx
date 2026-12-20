import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, Lightbulb, Play, RotateCcw, Send, XCircle } from 'lucide-react'
import type { Exercise } from '../data/types'
import { useLang, type UiKey } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { grade, expectedOutput, type GradeResult, type ResultSet } from '../lib/grader'
import { runIsolated } from '../lib/useDb'
import type { ScriptResult } from '../lib/db'
import { explainError } from '../lib/errors'
import SqlEditor from './SqlEditor'
import Results, { ResultTable } from './Results'
import { Tx } from './Prose'
import { MCQ, SqlBlock, labLink } from './LessonBlocks'
import { DATASETS } from '../data/datasets'

export const LEVEL_CLS: Record<number, string> = {
  1: 'border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300',
  2: 'border-sky-300 text-sky-700 dark:border-sky-800 dark:text-sky-300',
  3: 'border-amber-300 text-amber-700 dark:border-amber-800 dark:text-amber-300',
  4: 'border-orange-400 text-orange-700 dark:border-orange-800 dark:text-orange-300',
  5: 'border-rose-400 text-rose-700 dark:border-rose-800 dark:text-rose-300',
}

export function ExMeta({ ex }: { ex: Exercise }) {
  const { t } = useLang()
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={'chip ' + LEVEL_CLS[ex.level]}>{t(`level_${ex.level}` as UiKey)}</span>
      <span className="chip border-stone-300 text-stone-600 dark:border-stone-600 dark:text-stone-300">{t(`type_${ex.type}` as UiKey)}</span>
      <span className="chip border-stone-300 text-stone-500 dark:border-stone-600">M{String(ex.module).padStart(2, '0')}</span>
      <span className="chip border-stone-300 text-stone-500 dark:border-stone-600">{DATASETS[ex.dataset].name.en}</span>
    </div>
  )
}

function reasonText(r: GradeResult): { en: string; ur: string } {
  const d = r.details
  switch (r.reason) {
    case 'correct':
      return { en: 'Correct! Your query produces exactly the expected result.', ur: 'Durust! Aap ki query bilkul mutawaqqa result deti hai.' }
    case 'empty':
      return { en: 'The editor is empty — write a query first.', ur: 'Editor khali hai — pehle query likhein.' }
    case 'error':
      return { en: 'Your SQL raised a PostgreSQL error (explained below). Fix it and submit again.', ur: 'Aap ki SQL par PostgreSQL error aaya (neeche wazahat hai). Theek karke dobara submit karein.' }
    case 'no-result':
      return { en: 'Your script ran, but no statement returned rows. This task needs a SELECT whose result can be checked.', ur: 'Script chal gayi lekin kisi statement ne rows nahi di. Is task ke liye aisa SELECT chahiye jis ka result check ho sake.' }
    case 'columns':
      return { en: `Your result has ${d?.gotCols} column(s) but ${d?.expectedCols} are expected. Re-read which columns the task asks for (and in what form).`, ur: `Aap ke result mein ${d?.gotCols} column(s) hain jabke ${d?.expectedCols} chahiye. Dobara parhein ke task kaunse columns maang raha hai.` }
    case 'rowcount':
      return { en: `Your result has ${d?.gotRows} row(s); ${d?.expectedRows} are expected. Check your filter (WHERE/HAVING), the JOIN type, NULL handling and DISTINCT.`, ur: `Aap ke result mein ${d?.gotRows} row(s) hain; ${d?.expectedRows} chahiye. Apna filter (WHERE/HAVING), JOIN ki qisam, NULL handling aur DISTINCT check karein.` }
    case 'values':
      return { en: 'Same number of rows and columns, but some values differ. Check calculations, rounding, which column you selected, and NULL handling.', ur: 'Rows aur columns ki tadaad sahi hai, lekin kuch values mukhtalif hain. Calculations, rounding, selected column aur NULL handling check karein.' }
    case 'names':
      return { en: `The data is right, but the column names are not. Expected: ${r.expectedSet?.columns.join(', ')} — got: ${r.studentSet?.columns.join(', ')}. Use AS to give the required aliases.`, ur: `Data sahi hai lekin columns ke naam nahi. Chahiye: ${r.expectedSet?.columns.join(', ')} — aaye: ${r.studentSet?.columns.join(', ')}. Zaroori alias dene ke liye AS use karein.` }
    case 'order':
      return { en: 'The rows are right but in the wrong order. The task asks for a specific ORDER BY.', ur: 'Rows sahi hain lekin tarteeb ghalat hai. Task mein makhsoos ORDER BY maanga gaya hai.' }
    case 'opentx':
      return { en: 'Your script left a transaction open (BEGIN without COMMIT or ROLLBACK). Uncommitted changes are lost when the session ends, so finish the transaction and submit again.', ur: 'Aap ki script ne transaction khula chhor diya (BEGIN ke baad na COMMIT na ROLLBACK). Uncommitted tabdeeliyan session khatam hone par zaya ho jati hain, is liye transaction mukammal karke dobara submit karein.' }
    case 'state':
      return { en: 'Your statements ran, but the database ends up in a different state from what the task requires (checked by querying the tables/constraints afterwards). Re-read every requirement.', ur: 'Aap ke statements chal gaye, lekin database ki aakhri halat task ki requirement se mukhtalif hai (baad mein tables/constraints query karke check kiya gaya). Har requirement dobara parhein.' }
  }
}

export default function ExerciseRunner({ ex, onSolved }: { ex: Exercise; onSolved?: () => void }) {
  const { t, tr } = useLang()
  const { p, recordExercise } = useProgress()
  const rec = p.exercises[ex.id]
  const [sql, setSql] = useState(rec?.lastSql ?? ex.starter ?? '')
  const [test, setTest] = useState<ScriptResult | null>(null)
  const [result, setResult] = useState<GradeResult | null>(null)
  const [busy, setBusy] = useState<'run' | 'grade' | null>(null)
  const [hint, setHint] = useState(false)
  const [sol, setSol] = useState(false)
  const [expected, setExpected] = useState<ResultSet | null>(null)
  const [showExpected, setShowExpected] = useState(false)
  const runRef = useRef<() => void>(() => {})

  useEffect(() => {
    setSql(p.exercises[ex.id]?.lastSql ?? ex.starter ?? '')
    setTest(null)
    setResult(null)
    setHint(false)
    setSol(false)
    setShowExpected(false)
    setExpected(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex.id])

  const isMcq = ex.type === 'predict' || ex.type === 'explain'

  const run = async () => {
    setBusy('run')
    try {
      setTest(await runIsolated(ex.dataset, sql))
      setResult(null)
    } finally {
      setBusy(null)
    }
  }
  runRef.current = run

  const submit = async () => {
    setBusy('grade')
    try {
      const r = await grade(ex, sql)
      setResult(r)
      setTest(null)
      const failed = r.student?.results.find((x) => !x.ok)
      const mistake = failed?.error
        ? { code: failed.error.code, label: explainError(failed.error, failed.stmt).title.en }
        : r.pass
          ? undefined
          : { label: reasonText(r).en.split('.')[0] }
      if (r.reason !== 'empty') recordExercise(ex.id, ex.module, r.pass, sql, mistake)
      if (r.pass) onSolved?.()
    } finally {
      setBusy(null)
    }
  }

  const toggleExpected = async () => {
    if (!expected) setExpected((await expectedOutput(ex)) ?? null)
    setShowExpected((s) => !s)
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <ExMeta ex={ex} />
        <h2 className="text-xl font-semibold">
          <Tx v={ex.title} md={false} />
        </h2>
        <Tx v={ex.prompt} />
        {ex.tables && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="label">{t('tables')}:</span>
            {ex.tables.map((tb) => (
              <code key={tb} className="rounded bg-stone-100 px-1.5 py-0.5 font-mono dark:bg-stone-800">
                {tb}
              </code>
            ))}
            <Link to={`/playground?ds=${ex.dataset}`} className="text-brand-700 underline-offset-2 hover:underline dark:text-brand-300">
              ER diagram →
            </Link>
          </div>
        )}
        {rec?.solved && (
          <div className="inline-flex items-center gap-1 text-sm text-emerald-600">
            <CheckCircle2 size={15} /> {t('solved')}
          </div>
        )}
      </div>

      {isMcq ? (
        <>
          {ex.starter && <SqlBlock sql={ex.starter} />}
          <MCQ
            key={ex.id}
            q={{ q: { en: '', ur: '' }, options: ex.options ?? [], answer: ex.answer ?? 0, why: ex.explanation }}
            onAnswer={(c) => {
              recordExercise(ex.id, ex.module, c, '', c ? undefined : { label: 'Wrong answer: ' + ex.title.en })
              if (c) onSolved?.()
            }}
          />
          <div className="flex flex-wrap gap-2">
            {ex.starter && (
              <Link className="btn" to={labLink(ex.starter, ex.dataset)}>
                <Play size={14} /> {t('open_in_lab')}
              </Link>
            )}
            <button className="btn" onClick={() => setHint((h) => !h)}>
              <Lightbulb size={14} /> {t('show_hint')}
            </button>
          </div>
          {hint && (
            <div className="rounded-lg border-l-4 border-sky-400 bg-sky-50 p-3 text-sm dark:bg-sky-900/20">
              <Tx v={ex.hint} />
            </div>
          )}
        </>
      ) : (
        <>
          <SqlEditor value={sql} onChange={setSql} onRun={() => runRef.current()} minHeight="150px" ariaLabel={tr(ex.title)} />
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={run} disabled={!!busy}>
              <Play size={14} /> {busy === 'run' ? t('running') : t('run')}
            </button>
            <button className="btn btn-primary" onClick={submit} disabled={!!busy}>
              <Send size={14} /> {busy === 'grade' ? t('checking') : t('submit')}
            </button>
            <button className="btn btn-ghost" onClick={() => setHint((h) => !h)}>
              <Lightbulb size={14} /> {t('show_hint')}
            </button>
            {!ex.verify && (
              <button className="btn btn-ghost" onClick={toggleExpected}>
                {showExpected ? <EyeOff size={14} /> : <Eye size={14} />} {t('expected_output')}
              </button>
            )}
            <button
              className="btn btn-ghost"
              onClick={() => setSol((s) => !s)}
              disabled={!rec && !sol}
              title={!rec ? tr({ en: 'Submit at least one attempt first', ur: 'Pehle kam az kam ek dafa submit karein' }) : ''}
            >
              {sol ? t('hide_solution') : t('show_solution')}
            </button>
            {ex.starter && (
              <button className="btn btn-ghost" onClick={() => setSql(ex.starter ?? '')} title="Reset editor">
                <RotateCcw size={14} />
              </button>
            )}
          </div>
          {!rec && <p className="text-xs text-stone-500">{tr({ en: 'Try it yourself first — the solution unlocks after your first submission.', ur: 'Pehle khud koshish karein — pehli submission ke baad solution khulega.' })}</p>}
          {hint && (
            <div className="rounded-lg border-l-4 border-sky-400 bg-sky-50 p-3 text-sm dark:bg-sky-900/20">
              <div className="label mb-1">{t('hint')}</div>
              <Tx v={ex.hint} />
            </div>
          )}
          {showExpected && expected && (
            <div>
              <div className="label mb-1">{t('expected_output')}</div>
              <ResultTable columns={expected.columns} rows={expected.rows} light max={50} />
            </div>
          )}
          {result && (
            <div className={'flex items-start gap-2 rounded-lg p-3 text-sm ' + (result.pass ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-900/25 dark:text-emerald-200' : 'bg-rose-50 text-rose-900 dark:bg-rose-900/25 dark:text-rose-200')} role="status">
              {result.pass ? <CheckCircle2 className="mt-0.5 shrink-0" size={18} /> : <XCircle className="mt-0.5 shrink-0" size={18} />}
              <div>
                <div className="font-semibold">{result.pass ? t('correct') : t('incorrect')}</div>
                <div>{tr(reasonText(result))}</div>
              </div>
            </div>
          )}
          {result?.student && <Results res={result.student} fullSql={sql} compact />}
          {test && <Results res={test} fullSql={sql} compact />}
          {(sol || result?.pass) && (
            <div className="card space-y-2 p-4">
              <div className="label">{t('expected_solution')}</div>
              <SqlBlock sql={ex.solution} />
              <Tx v={ex.explanation} />
              <Link className="btn" to={labLink(ex.solution, ex.dataset)}>
                {t('open_in_lab')}
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}

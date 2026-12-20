import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlarmClock, CheckCircle2, ChevronLeft, ChevronRight, Flag, Loader2, Play, XCircle } from 'lucide-react'
import { ALL_EXERCISES, EXAM_ONLY, MODULES } from '../data/modules'
import type { Exercise } from '../data/types'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { grade, type GradeResult } from '../lib/grader'
import { runIsolated } from '../lib/useDb'
import type { ScriptResult } from '../lib/db'
import { explainError } from '../lib/errors'
import SqlEditor from '../components/SqlEditor'
import Results from '../components/Results'
import { Tx } from '../components/Prose'
import { ExMeta } from '../components/ExerciseRunner'
import { SqlBlock } from '../components/LessonBlocks'
import QuestionSchema from '../components/QuestionSchema'

const POOL = [...EXAM_ONLY, ...ALL_EXERCISES]
const byId = (id: string) => POOL.find((e) => e.id === id)!
const KEY = 'dblab.exam.current'

interface ExamState {
  ids: string[]
  answers: Record<string, string>
  mcq: Record<string, number>
  marked: Record<string, boolean>
  endsAt: number
  minutes: number
  done?: boolean
}
interface Outcome {
  id: string
  correct: boolean
  g?: GradeResult
  /** false when the student left the question blank */
  answered?: boolean
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

function buildExam(n: number): string[] {
  const picked: Exercise[] = []
  const sqlTypes = (e: Exercise) => e.type !== 'predict' && e.type !== 'explain'
  // 1) one practical task from every module (exam-only tasks preferred)
  for (const m of MODULES) {
    const own = shuffle(EXAM_ONLY.filter((e) => e.module === m.id && sqlTypes(e)))
    const fallback = shuffle(ALL_EXERCISES.filter((e) => e.module === m.id && sqlTypes(e) && e.level >= 2))
    const e = own[0] ?? fallback[0]
    if (e) picked.push(e)
  }
  // 2) two short output-prediction questions
  const mcqs = shuffle(POOL.filter((e) => !sqlTypes(e) && !picked.includes(e))).slice(0, 2)
  picked.push(...mcqs)
  // 3) fill with intermediate/challenging/exam-level practical tasks
  const rest = shuffle(POOL.filter((e) => sqlTypes(e) && e.level >= 3 && !picked.includes(e)))
  while (picked.length < n && rest.length) picked.push(rest.pop()!)
  return picked.slice(0, Math.max(n, 1)).sort((a, b) => a.module - b.module || a.level - b.level).map((e) => e.id)
}

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0')
}

export default function Exam() {
  const { t, tr } = useLang()
  const { recordExam, recordMistake, p } = useProgress()
  const [state, setState] = useState<ExamState | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? 'null')
    } catch {
      return null
    }
  })
  const [minutes, setMinutes] = useState(60)
  const [count, setCount] = useState(14)
  const [idx, setIdx] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [test, setTest] = useState<ScriptResult | null>(null)
  const [testing, setTesting] = useState(false)
  const [grading, setGrading] = useState<number | null>(null)
  const [outcomes, setOutcomes] = useState<Outcome[] | null>(null)
  const submittingRef = useRef(false)
  const [schemaOpen, setSchemaOpen] = useState(true)

  useEffect(() => {
    if (state && !state.done) localStorage.setItem(KEY, JSON.stringify(state))
    else localStorage.removeItem(KEY)
  }, [state])

  useEffect(() => {
    if (!state) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [state])

  const submit = useCallback(async () => {
    if (!state || submittingRef.current) return
    submittingRef.current = true
    const out: Outcome[] = []
    for (let i = 0; i < state.ids.length; i++) {
      setGrading(i)
      const ex = byId(state.ids[i])
      if (ex.type === 'predict' || ex.type === 'explain') {
        const ok = state.mcq[ex.id] === ex.answer
        out.push({ id: ex.id, correct: ok, answered: state.mcq[ex.id] != null })
        if (!ok && state.mcq[ex.id] != null) recordMistake({ module: ex.module, label: 'Exam: ' + ex.title.en })
      } else {
        const sql = state.answers[ex.id] ?? ''
        const g = await grade(ex, sql)
        out.push({ id: ex.id, correct: g.pass, g, answered: !!sql.trim() })
        if (!g.pass && sql.trim()) {
          const f = g.student?.results.find((x) => !x.ok)
          recordMistake({ module: ex.module, exId: ex.id, code: f?.error?.code, label: 'Exam: ' + (f?.error ? explainError(f.error, f.stmt).title.en : ex.title.en) })
        }
      }
    }
    // per-module evidence for mastery / revision: only questions the student actually answered
    const byModule: Record<number, { correct: number; total: number }> = {}
    out.filter((o) => o.answered).forEach((o) => {
      const m = byId(o.id).module
      byModule[m] = byModule[m] ?? { correct: 0, total: 0 }
      byModule[m].total++
      if (o.correct) byModule[m].correct++
    })
    recordExam({ ts: Date.now(), score: out.filter((o) => o.correct).length, total: out.length, minutes: state.minutes, byModule })
    setOutcomes(out)
    setState((s) => (s ? { ...s, done: true } : s))
    setGrading(null)
    submittingRef.current = false
  }, [state, recordExam, recordMistake])

  const left = state ? state.endsAt - now : 0
  useEffect(() => {
    if (state && !state.done && !outcomes && left <= 0 && grading === null) submit()
  }, [left, state, outcomes, grading, submit])

  const ex = state ? byId(state.ids[idx]) : null
  useEffect(() => setTest(null), [idx])

  const stats = useMemo(() => {
    if (!state) return { answered: 0, marked: 0 }
    const answered = state.ids.filter((id) => (state.answers[id] ?? '').trim() || state.mcq[id] != null).length
    return { answered, marked: Object.values(state.marked).filter(Boolean).length }
  }, [state])

  // ---------- SETUP ----------
  if (!state) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">{t('nav_exam')}</h1>
        <div className="card space-y-4 p-5">
          <h2 className="font-semibold">{t('exam_setup')}</h2>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {tr({ en: 'A practical mock exam: at least one hands-on SQL task from every one of the 10 modules (easy → exam-level), plus a couple of output-prediction questions. Each answer is executed on a fresh database and checked against the expected result after you submit.', ur: 'Practical mock exam: 10 modules mein se har ek ka kam az kam ek hands-on SQL task (aasaan → exam-level), aur do output-prediction sawal. Submit karne ke baad har jawab nayi database par chala kar mutawaqqa result se check hota hai.' })}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="label">{t('duration')}</span>
              <input type="number" min={5} max={240} className="input mt-1 block w-full" value={minutes} onChange={(e) => setMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 60)))} />
            </label>
            <label className="text-sm">
              <span className="label">{t('question_count')}</span>
              <input type="number" min={10} max={30} className="input mt-1 block w-full" value={count} onChange={(e) => setCount(Math.max(10, Math.min(30, Number(e.target.value) || 14)))} />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              [30, 10],
              [60, 14],
              [120, 24],
            ].map(([mi, c]) => (
              <button key={mi} className="btn" onClick={() => { setMinutes(mi); setCount(c) }}>
                {mi} min · {c} Q
              </button>
            ))}
          </div>
          <p className="text-xs text-stone-500">{t('exam_mode_note')}</p>
          <button
            className="btn btn-primary !px-5 !py-2"
            onClick={() => {
              setOutcomes(null)
              setIdx(0)
              setState({ ids: buildExam(count), answers: {}, mcq: {}, marked: {}, endsAt: Date.now() + minutes * 60000, minutes })
            }}
          >
            <AlarmClock size={16} /> {t('start_exam')}
          </button>
        </div>
        {p.exams.length > 0 && (
          <div className="card p-5">
            <h2 className="mb-2 font-semibold">{t('past_exams')}</h2>
            <ul className="space-y-1 text-sm">
              {p.exams.slice(0, 8).map((e) => (
                <li key={e.ts}>
                  {new Date(e.ts).toLocaleString()} — <b>{e.score}/{e.total}</b> ({Math.round((e.score / e.total) * 100)}%)
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )
  }

  // ---------- RESULTS ----------
  if (outcomes) {
    const score = outcomes.filter((o) => o.correct).length
    const pct = Math.round((score / outcomes.length) * 100)
    const mods = MODULES.map((m) => {
      const os = outcomes.filter((o) => byId(o.id).module === m.id)
      return { m, c: os.filter((o) => o.correct).length, n: os.length }
    }).filter((x) => x.n > 0)
    const weak = mods.filter((x) => x.c / x.n < 0.6)
    return (
      <div className="mx-auto max-w-5xl space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">{t('results_title')}</h1>
        <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
          <div className="card p-5">
            <div className="label">{t('score')}</div>
            <div className="text-4xl font-bold">{pct}%</div>
            <div className="text-sm text-stone-500">
              {score}/{outcomes.length} {t('correct').toLowerCase()}
            </div>
            <button className="btn btn-primary mt-4" onClick={() => { setState(null); setOutcomes(null) }}>
              {t('new_exam')}
            </button>
          </div>
          <div className="card p-5">
            <div className="label mb-2">{t('topic_perf')}</div>
            <ul className="space-y-1.5">
              {mods.map(({ m, c, n }) => (
                <li key={m.id} className="flex items-center gap-3 text-sm">
                  <span className="w-48 truncate">
                    M{m.id} · {tr(m.title)}
                  </span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                    <span className={'block h-full ' + (c / n >= 0.6 ? 'bg-emerald-500' : 'bg-rose-500')} style={{ width: `${(c / n) * 100}%` }} />
                  </span>
                  <span className="w-10 text-right font-mono text-xs">
                    {c}/{n}
                  </span>
                </li>
              ))}
            </ul>
            {weak.length > 0 && (
              <div className="mt-4">
                <div className="label mb-1">{t('revise_these')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {weak.map(({ m }) => (
                    <Link key={m.id} to={`/learn/${m.slug}`} className="chip border-amber-300 text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300">
                      M{m.id} · {tr(m.title)}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-3">
          {outcomes.map((o, i) => {
            const e = byId(o.id)
            const f = o.g?.student?.results.find((x) => !x.ok)
            return (
              <details key={o.id} className="card p-4" open={!o.correct}>
                <summary className="flex cursor-pointer items-center gap-2">
                  {o.correct ? <CheckCircle2 size={18} className="text-emerald-600" /> : <XCircle size={18} className="text-rose-500" />}
                  <span className="font-mono text-xs text-stone-400">Q{i + 1}</span>
                  <span className="font-medium">{tr(e.title)}</span>
                </summary>
                <div className="mt-3 space-y-3">
                  <ExMeta ex={e} />
                  <Tx v={e.prompt} />
                  {e.type === 'predict' || e.type === 'explain' ? (
                    <>
                      {e.starter && <SqlBlock sql={e.starter} />}
                      <div className="text-sm">
                        {t('your_answer')}: <b>{state.mcq[e.id] != null ? tr(e.options![state.mcq[e.id]]) : t('not_answered')}</b>
                      </div>
                      <div className="text-sm">
                        {t('correct')}: <b>{tr(e.options![e.answer!])}</b>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="label">{t('your_answer')}</div>
                      <pre className="sql-code">{(state.answers[e.id] ?? '').trim() || '— ' + t('not_answered') + ' —'}</pre>
                      {!o.correct && (state.answers[e.id] ?? '').trim() && (
                        <div className="rounded-lg bg-rose-50 p-3 text-sm dark:bg-rose-900/20">
                          <b>{tr({ en: 'Mistake analysis', ur: 'Ghalti ka tajziya' })}: </b>
                          {f?.error ? (
                            <>
                              {tr(explainError(f.error, f.stmt).title)} — <span className="font-mono text-xs">{f.error.message}</span>. {tr(explainError(f.error, f.stmt).fix)}
                            </>
                          ) : o.g?.reason === 'rowcount' ? (
                            tr({ en: `returned ${o.g.details?.gotRows} rows, expected ${o.g.details?.expectedRows}.`, ur: `${o.g.details?.gotRows} rows aayin, ${o.g.details?.expectedRows} chahiye thin.` })
                          ) : o.g?.reason === 'columns' ? (
                            tr({ en: `returned ${o.g.details?.gotCols} columns, expected ${o.g.details?.expectedCols}.`, ur: `${o.g.details?.gotCols} columns aaye, ${o.g.details?.expectedCols} chahiye the.` })
                          ) : o.g?.reason === 'order' ? (
                            tr({ en: 'correct rows but wrong ORDER BY.', ur: 'rows sahi lekin ORDER BY ghalat.' })
                          ) : o.g?.reason === 'opentx' ? (
                            tr({ en: 'a transaction was left open (no COMMIT/ROLLBACK).', ur: 'transaction khula reh gaya (COMMIT/ROLLBACK nahi).' })
                          ) : o.g?.reason === 'state' ? (
                            tr({ en: 'the final database state does not meet every requirement.', ur: 'database ki aakhri halat har requirement poori nahi karti.' })
                          ) : (
                            tr({ en: 'values differ from the expected result.', ur: 'values mutawaqqa result se mukhtalif hain.' })
                          )}
                        </div>
                      )}
                      <div className="label">{t('expected_solution')}</div>
                      <SqlBlock sql={e.solution} />
                    </>
                  )}
                  <Tx v={e.explanation} className="text-sm" />
                </div>
              </details>
            )
          })}
        </div>
      </div>
    )
  }

  // ---------- RUNNING ----------
  const isMcq = ex!.type === 'predict' || ex!.type === 'explain'
  const answer = state.answers[ex!.id] ?? ex!.starter ?? ''
  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-b border-stone-200 bg-paper/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 dark:border-line dark:bg-night/95">
        <span className="font-semibold">{t('nav_exam')}</span>
        <span className={'flex items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-lg font-bold ' + (left < 5 * 60000 ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' : 'bg-stone-200/70 dark:bg-stone-800')} role="timer" aria-label={t('time_left')}>
          <AlarmClock size={16} /> {fmt(left)}
        </span>
        <span className="text-sm text-stone-500">
          {stats.answered}/{state.ids.length} {t('answered').toLowerCase()} · {stats.marked} {t('marked').toLowerCase()}
        </span>
        <button className="btn btn-primary ml-auto" disabled={grading !== null} onClick={() => confirm(t('confirm_submit')) && submit()}>
          {grading !== null ? (
            <>
              <Loader2 size={14} className="animate-spin" /> {t('checking')} {grading + 1}/{state.ids.length}
            </>
          ) : (
            t('submit_exam')
          )}
        </button>
      </div>
      <div className="grid gap-5 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Questions">
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-4">
            {state.ids.map((id, i) => {
              const ans = (state.answers[id] ?? '').trim() || state.mcq[id] != null
              return (
                <button
                  key={id}
                  onClick={() => setIdx(i)}
                  className={
                    'relative h-9 rounded-md border text-sm font-semibold ' +
                    (i === idx ? 'border-brand-600 ring-2 ring-brand-500/40 ' : 'border-stone-300 dark:border-stone-700 ') +
                    (ans ? 'bg-brand-700 text-white' : 'bg-white dark:bg-stone-900')
                  }
                  aria-label={`${t('question')} ${i + 1}`}
                >
                  {i + 1}
                  {state.marked[id] && <Flag size={10} className="absolute top-0.5 right-0.5 fill-amber-400 text-amber-500" />}
                </button>
              )
            })}
          </div>
          <div className="mt-3 space-y-1 text-xs text-stone-500">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded bg-brand-700" /> {t('answered')}
            </div>
            <div className="flex items-center gap-1.5">
              <Flag size={11} className="fill-amber-400 text-amber-500" /> {t('marked')}
            </div>
          </div>
        </nav>
        <section className="min-w-0 space-y-3">
          <div className="flex items-center justify-between">
            <span className="label">
              {t('question')} {idx + 1}/{state.ids.length}
            </span>
            <button className={'btn !py-1 ' + (state.marked[ex!.id] ? 'border-amber-400 text-amber-700 dark:text-amber-300' : '')} onClick={() => setState({ ...state, marked: { ...state.marked, [ex!.id]: !state.marked[ex!.id] } })}>
              <Flag size={14} /> {state.marked[ex!.id] ? t('marked') : t('mark_review')}
            </button>
          </div>
          <ExMeta ex={ex!} />
          <h2 className="text-lg font-semibold">{tr(ex!.title)}</h2>
          <Tx v={ex!.prompt} />
          <QuestionSchema ex={ex!} open={schemaOpen} onToggle={() => setSchemaOpen((o) => !o)} />
          {isMcq ? (
            <>
              {ex!.starter && <SqlBlock sql={ex!.starter} />}
              <div className="space-y-1.5" role="radiogroup">
                {ex!.options!.map((o, i) => (
                  <label key={i} className={'flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm ' + (state.mcq[ex!.id] === i ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-stone-200 dark:border-stone-700')}>
                    <input type="radio" className="mt-1 accent-brand-600" checked={state.mcq[ex!.id] === i} onChange={() => setState({ ...state, mcq: { ...state.mcq, [ex!.id]: i } })} />
                    {tr(o)}
                  </label>
                ))}
              </div>
            </>
          ) : (
            <>
              <SqlEditor
                key={ex!.id}
                value={answer}
                onChange={(v) => setState((s) => (s ? { ...s, answers: { ...s.answers, [ex!.id]: v } } : s))}
                onRun={async () => {
                  setTesting(true)
                  setTest(await runIsolated(ex!.dataset, answer))
                  setTesting(false)
                }}
                minHeight="180px"
              />
              <button
                className="btn"
                disabled={testing}
                onClick={async () => {
                  setTesting(true)
                  setTest(await runIsolated(ex!.dataset, answer))
                  setTesting(false)
                }}
              >
                <Play size={14} /> {testing ? t('running') : t('test_run')}
              </button>
              {test && <Results res={test} fullSql={answer} compact />}
            </>
          )}
          <div className="flex justify-between border-t border-stone-200 pt-3 dark:border-stone-700">
            <button className="btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
              <ChevronLeft size={14} /> {t('prev_lesson')}
            </button>
            <button className="btn" disabled={idx === state.ids.length - 1} onClick={() => setIdx(idx + 1)}>
              {t('next_lesson').split(' ')[0]} <ChevronRight size={14} />
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

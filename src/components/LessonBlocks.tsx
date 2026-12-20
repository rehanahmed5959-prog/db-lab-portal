import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BookOpen, CheckCircle2, GraduationCap, Info, Lightbulb, Play, Terminal, XCircle } from 'lucide-react'
import type { Block, QuizQ } from '../data/types'
import type { DatasetId } from '../data/datasets'
import { useLang } from '../lib/i18n'
import { runIsolated } from '../lib/useDb'
import type { ScriptResult } from '../lib/db'
import { Tx } from './Prose'
import Results from './Results'
import Visual from './Visuals'

export function SqlBlock({ sql }: { sql: string }) {
  return <pre className="sql-code">{sql}</pre>
}

export function labLink(sql: string, ds: DatasetId) {
  return `/lab?ds=${ds}&q=${encodeURIComponent(sql)}`
}

function Example({ b, ds }: { b: Extract<Block, { t: 'example' }>; ds: DatasetId }) {
  const { t } = useLang()
  const [res, setRes] = useState<ScriptResult | null>(null)
  const [busy, setBusy] = useState(false)
  const dataset = b.dataset ?? ds
  const run = async () => {
    setBusy(true)
    try {
      setRes(await runIsolated(dataset, b.sql))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="card my-5 overflow-hidden">
      <div className="flex items-center gap-2 border-b border-stone-200 bg-stone-50 px-4 py-2.5 dark:border-stone-700 dark:bg-stone-800/40">
        <Terminal size={16} className="text-brand-600" />
        <h4 className="font-semibold">
          <Tx v={b.title} md={false} />
        </h4>
        <span className="ml-auto chip border-stone-300 text-stone-500 dark:border-stone-600">{dataset}</span>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <div className="label mb-1">{t('problem')}</div>
          <Tx v={b.problem} />
        </div>
        <SqlBlock sql={b.sql} />
        <div>
          <div className="label mb-1">{t('line_by_line')}</div>
          <dl className="space-y-1.5">
            {b.lines.map((l, i) => (
              <div key={i} className="grid gap-1 sm:grid-cols-[minmax(0,260px)_1fr] sm:gap-3">
                <dt>
                  <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[12.5px] text-brand-800 dark:bg-stone-800 dark:text-brand-300">{l.code}</code>
                </dt>
                <dd className="text-sm">
                  <Tx v={l.v} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={run} disabled={busy}>
            <Play size={14} /> {busy ? t('running') : t('run_example')}
          </button>
          <Link className="btn" to={labLink(b.sql, dataset)}>
            {t('open_in_lab')}
          </Link>
        </div>
        {res && (
          <div className="space-y-3">
            <div className="label">{t('actual_result')}</div>
            <Results res={res} fullSql={b.sql} compact />
            <div className="rounded-lg border-l-4 border-brand-500 bg-brand-50 p-3 dark:bg-brand-900/20">
              <div className="label mb-1 !text-brand-700 dark:!text-brand-300">{t('why_result')}</div>
              <Tx v={b.why} />
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export function MCQ({ q, onAnswer, compact = false }: { q: QuizQ; onAnswer?: (correct: boolean) => void; compact?: boolean }) {
  const { t, tr } = useLang()
  const [sel, setSel] = useState<number | null>(null)
  const [done, setDone] = useState(false)
  const check = () => {
    if (sel === null) return
    setDone(true)
    onAnswer?.(sel === q.answer)
  }
  return (
    <div className={compact ? '' : 'space-y-3'} data-mcq>
      <div className="font-medium">
        <Tx v={q.q} />
      </div>
      {q.sql && <SqlBlock sql={q.sql} />}
      <div className="mt-2 space-y-1.5" role="radiogroup">
        {q.options.map((o, i) => {
          const state = done ? (i === q.answer ? 'right' : i === sel ? 'wrong' : '') : ''
          return (
            <label
              key={i}
              className={
                'flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ' +
                (state === 'right'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                  : state === 'wrong'
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-900/20'
                    : sel === i
                      ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                      : 'border-stone-200 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800/50')
              }
            >
              <input type="radio" className="mt-1 accent-brand-600" name={tr(q.q)} checked={sel === i} disabled={done} onChange={() => setSel(i)} />
              <span className="flex-1">{tr(o)}</span>
              {state === 'right' && <CheckCircle2 size={16} className="text-emerald-600" />}
              {state === 'wrong' && <XCircle size={16} className="text-rose-600" />}
            </label>
          )
        })}
      </div>
      {!done ? (
        <button className="btn btn-primary mt-2" disabled={sel === null} onClick={check}>
          {t('check_answer')}
        </button>
      ) : (
        <div data-result={sel === q.answer ? 'correct' : 'wrong'} className={'mt-2 rounded-lg p-3 text-sm ' + (sel === q.answer ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-rose-50 dark:bg-rose-900/20')}>
          <div className="font-semibold">{sel === q.answer ? t('correct') : t('incorrect')}</div>
          <Tx v={q.why} />
          {sel !== q.answer && (
            <button className="btn mt-2" onClick={() => { setDone(false); setSel(null) }}>
              {t('retry')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const NOTE = {
  tip: { icon: Lightbulb, cls: 'border-sky-400 bg-sky-50 dark:bg-sky-900/20', label: 'tip_label' },
  warn: { icon: AlertTriangle, cls: 'border-amber-500 bg-amber-50 dark:bg-amber-900/20', label: 'warn_label' },
  exam: { icon: GraduationCap, cls: 'border-violet-500 bg-violet-50 dark:bg-violet-900/20', label: 'exam_label' },
  supp: { icon: Info, cls: 'border-stone-400 bg-stone-100 dark:bg-stone-800/50', label: 'supp_label' },
  instructor: { icon: BookOpen, cls: 'border-brand-600 bg-brand-50 dark:bg-brand-900/20', label: 'instructor_label' },
} as const

export default function LessonBlocks({ blocks, ds, onCheck }: { blocks: Block[]; ds: DatasetId; onCheck?: (idx: number, correct: boolean) => void }) {
  const { t } = useLang()
  let checkIdx = -1
  return (
    <div>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'text':
            return <Tx key={i} v={b.v} className="leading-relaxed" />
          case 'note': {
            const n = NOTE[b.kind]
            const Icon = n.icon
            return (
              <aside key={i} className={'my-4 rounded-lg border-l-4 p-3 text-sm ' + n.cls}>
                <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
                  <Icon size={14} /> {t(n.label)}
                </div>
                <Tx v={b.v} />
              </aside>
            )
          }
          case 'syntax':
            return (
              <div key={i} className="my-4">
                <SqlBlock sql={b.sql} />
                <dl className="mt-2 space-y-1">
                  {b.parts.map((p, j) => (
                    <div key={j} className="grid gap-1 text-sm sm:grid-cols-[minmax(0,240px)_1fr] sm:gap-3">
                      <dt>
                        <code className="font-mono text-[12.5px] font-semibold text-brand-800 dark:text-brand-300">{p.code}</code>
                      </dt>
                      <dd>
                        <Tx v={p.v} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )
          case 'example':
            return <Example key={i} b={b} ds={ds} />
          case 'mistake':
            return (
              <div key={i} className="my-4 grid gap-2 rounded-lg border border-stone-200 p-3 md:grid-cols-2 dark:border-stone-700">
                <div>
                  <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-rose-600">
                    <XCircle size={13} /> {t('incorrect')}
                  </div>
                  <pre className="sql-code !text-xs">{b.wrong}</pre>
                </div>
                <div>
                  <div className="mb-1 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 size={13} /> {t('correct')}
                  </div>
                  <pre className="sql-code !text-xs">{b.right}</pre>
                </div>
                <div className="text-sm md:col-span-2">
                  <Tx v={b.v} />
                </div>
              </div>
            )
          case 'visual':
            return <Visual key={i} kind={b.kind} props={b.props} />
          case 'table':
            return (
              <figure key={i} className="my-4">
                <figcaption className="label mb-1">
                  <Tx v={b.caption} md={false} />
                </figcaption>
                <div className="overflow-x-auto">
                  <table className="light-table border-collapse">
                    <thead>
                      <tr>{b.columns.map((c) => <th key={c}>{c}</th>)}</tr>
                    </thead>
                    <tbody>
                      {b.rows.map((r, ri) => (
                        <tr key={ri}>{r.map((c, ci) => <td key={ci}>{c === null ? <span className="text-stone-400 italic">NULL</span> : c}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </figure>
            )
          case 'check': {
            checkIdx++
            const idx = checkIdx
            return (
              <div key={i} className="card my-5 border-brand-300 p-4 dark:border-brand-800">
                <div className="label mb-2 !text-brand-700 dark:!text-brand-300">{t('check_understanding')}</div>
                <MCQ q={b.q} onAnswer={(c) => onCheck?.(idx, c)} />
              </div>
            )
          }
        }
      })}
    </div>
  )
}

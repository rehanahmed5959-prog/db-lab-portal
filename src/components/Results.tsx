import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Info, Lightbulb, XCircle } from 'lucide-react'
import type { Cell, ScriptResult, StmtResult } from '../lib/db'
import { errorLocation, explainError, insights } from '../lib/errors'
import { useLang } from '../lib/i18n'
import { Tx } from './Prose'

export function fmtCell(v: Cell) {
  if (v === null) return <span className="text-stone-500 italic">NULL</span>
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return String(v)
}

export function ResultTable({ columns, rows, max = 300, light = false }: { columns: string[]; rows: Cell[][]; max?: number; light?: boolean }) {
  const { t } = useLang()
  const shown = rows.slice(0, max)
  return (
    <div>
      <div className={light ? 'max-h-80 overflow-auto rounded-lg border border-stone-200 dark:border-stone-700' : 'max-h-[420px] overflow-auto'}>
        <table className={(light ? 'light-table' : 'rtable') + ' w-full border-collapse'}>
          <thead>
            <tr>
              <th className="w-10 text-right !text-stone-500">#</th>
              {columns.map((c, i) => (
                <th key={i}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={i}>
                <td className="text-right !text-stone-500">{i + 1}</td>
                {r.map((c, j) => (
                  <td key={j} className={typeof c === 'number' || (typeof c === 'string' && /^-?\d+(\.\d+)?$/.test(c)) ? 'text-right' : ''}>
                    {fmtCell(c)}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-3 text-center !text-stone-500 italic">
                  (0 {t('rows')})
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > max && <div className="px-3 py-1 text-xs text-stone-400">Showing first {max} of {rows.length} {t('rows')}.</div>}
    </div>
  )
}

function commandLine(r: StmtResult, t: ReturnType<typeof useLang>['t']) {
  const cmd = r.command ?? r.stmt.split(/\s+/)[0].toUpperCase()
  if (r.fields.length > 0) return `${cmd} — ${r.rows.length} ${r.rows.length === 1 ? t('row') : t('rows')}`
  if (['INSERT', 'UPDATE', 'DELETE', 'MERGE'].includes(cmd)) return `${cmd} — ${r.affectedRows ?? 0} ${t('affected')}`
  return cmd
}

export function ErrorCard({ r, fullSql }: { r: StmtResult; fullSql: string }) {
  const { t, tr } = useLang()
  const err = r.error!
  const ex = explainError(err, r.stmt)
  const loc = errorLocation(fullSql, err)
  return (
    <div className="space-y-3 p-4 text-sm">
      <div className="flex items-start gap-2">
        <XCircle className="mt-0.5 shrink-0 text-rose-400" size={18} />
        <div>
          <div className="font-semibold text-rose-300">{tr(ex.title)}</div>
          <div className="mt-0.5 font-mono text-[12.5px] text-rose-200/90">
            ERROR{err.code ? ` [${err.code}]` : ''}: {err.message}
          </div>
          {err.detail && <div className="font-mono text-[12px] text-stone-400">DETAIL: {err.detail}</div>}
          {err.hint && <div className="font-mono text-[12px] text-stone-400">HINT: {err.hint}</div>}
        </div>
      </div>
      {loc && (
        <div>
          <div className="label !text-stone-400">
            {t('where_happened')}: {t('line')} {loc.line}, {t('col')} {loc.col}
          </div>
          <pre className="mt-1 overflow-x-auto rounded bg-black/40 p-2 font-mono text-[12.5px] text-stone-200">
            {loc.lineText}
            {'\n'}
            <span className="text-rose-400">{' '.repeat(Math.max(0, loc.col - 1))}^</span>
          </pre>
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-lg bg-white/5 p-3">
          <div className="label mb-1 !text-stone-400">{t('pg_says')}</div>
          <Tx v={ex.what} className="text-stone-200" />
        </div>
        <div className="rounded-lg bg-white/5 p-3">
          <div className="label mb-1 !text-stone-400">{t('why_happened')}</div>
          <Tx v={ex.why} className="text-stone-200" />
        </div>
        <div className="rounded-lg bg-brand-900/40 p-3">
          <div className="label mb-1 !text-brand-300">{t('how_fix')}</div>
          <Tx v={ex.fix} className="text-stone-100" />
          {ex.example && <pre className="mt-2 overflow-x-auto rounded bg-black/40 p-2 font-mono text-[12px] text-stone-200">{ex.example}</pre>}
        </div>
      </div>
    </div>
  )
}

/** Dark results area used by the Lab, exercises and exam. */
export default function Results({ res, fullSql, compact = false }: { res: ScriptResult | null; fullSql: string; compact?: boolean }) {
  const { t, tr } = useLang()
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  if (!res) return null
  const failed = res.results.find((r) => !r.ok)
  const lastRowsIdx = (() => {
    for (let i = res.results.length - 1; i >= 0; i--) if (res.results[i].ok && res.results[i].fields.length > 0) return i
    return -1
  })()
  const notes = failed ? [] : insights(res)
  return (
    <div className="overflow-hidden rounded-lg border border-stone-800 bg-[#1b1e24] text-stone-200" role="region" aria-label={t('results')}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-stone-800 px-3 py-2 text-xs">
        {failed ? (
          <span className="flex items-center gap-1 font-semibold text-rose-400">
            <XCircle size={14} /> {t('error')}
          </span>
        ) : (
          <span className="flex items-center gap-1 font-semibold text-emerald-400">
            <CheckCircle2 size={14} /> {t('success')}
          </span>
        )}
        <span className="text-stone-400">
          {res.results.length} {res.results.length === 1 ? t('statement_one') : t('statements')} · {res.totalMs.toFixed(1)} {t('ms')}
        </span>
        {lastRowsIdx >= 0 && !failed && (
          <span className="text-stone-400">
            {res.results[lastRowsIdx].rows.length} {t('rows')}
          </span>
        )}
        {res.skipped > 0 && (
          <span className="text-amber-400">
            {res.skipped} {t('skipped')}
          </span>
        )}
        {res.inTransaction && (
          <span className="flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
            <AlertTriangle size={12} /> {t('tx_open')}
          </span>
        )}
      </div>
      {res.results.length > 1 && (
        <div className="max-h-40 overflow-auto border-b border-stone-800 text-xs">
          {res.results.map((r, i) => (
            <button
              key={i}
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className={'flex w-full items-center gap-2 px-3 py-1 text-left font-mono hover:bg-white/5 ' + (openIdx === i ? 'bg-white/5' : '')}
            >
              {r.fields.length > 0 ? openIdx === i ? <ChevronDown size={12} /> : <ChevronRight size={12} /> : <span className="w-3" />}
              {r.ok ? <CheckCircle2 size={12} className="text-emerald-500" /> : <XCircle size={12} className="text-rose-500" />}
              <span className="text-stone-500">{i + 1}.</span>
              <span className="truncate text-stone-300">{r.stmt.replace(/\s+/g, ' ').slice(0, 70)}</span>
              <span className="ml-auto shrink-0 text-stone-500">{r.ok ? commandLine(r, t) : 'ERROR'}</span>
            </button>
          ))}
        </div>
      )}
      {openIdx !== null && res.results[openIdx]?.fields.length > 0 && openIdx !== lastRowsIdx && (
        <div className="border-b border-stone-800">
          <div className="px-3 pt-2 text-xs text-stone-400">
            {t('statement')} {openIdx + 1}
          </div>
          <ResultTable columns={res.results[openIdx].fields.map((f) => f.name)} rows={res.results[openIdx].rows} max={compact ? 50 : 300} />
        </div>
      )}
      {failed ? (
        <ErrorCard r={failed} fullSql={fullSql} />
      ) : lastRowsIdx >= 0 ? (
        <ResultTable columns={res.results[lastRowsIdx].fields.map((f) => f.name)} rows={res.results[lastRowsIdx].rows} max={compact ? 100 : 500} />
      ) : (
        <div className="flex items-center gap-2 px-3 py-3 font-mono text-sm text-stone-300">
          <Info size={14} className="text-sky-400" />
          {res.results.length ? res.results.map((r) => commandLine(r, t)).join('  ·  ') : '—'}
        </div>
      )}
      {notes.length > 0 && (
        <div className="space-y-2 border-t border-stone-800 p-3">
          {notes.map((n, i) => (
            <div key={i} className="flex gap-2 text-sm text-amber-200">
              <Lightbulb size={16} className="mt-0.5 shrink-0 text-amber-400" />
              <span>{tr(n)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

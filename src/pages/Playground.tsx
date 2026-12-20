import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { KeyRound, Link2, RotateCcw, TerminalSquare } from 'lucide-react'
import { DATASETS, DATASET_IDS, type DatasetId } from '../data/datasets'
import { useLang } from '../lib/i18n'
import { useLabDb } from '../lib/useDb'
import { ERDiagram } from '../components/Schema'
import { ResultTable } from '../components/Results'
import type { ScriptResult } from '../lib/db'
import { Tx } from '../components/Prose'

export default function Playground() {
  const [sp, setSp] = useSearchParams()
  const { t, tr } = useLang()
  const ds = (DATASET_IDS.includes(sp.get('ds') as DatasetId) ? sp.get('ds') : 'university') as DatasetId
  const { ready, schema, run, reset } = useLabDb(ds)
  const tables = schema.filter((s) => s.kind === 'table')
  const [sel, setSel] = useState<string | null>(null)
  const [preview, setPreview] = useState<ScriptResult | null>(null)
  const current = tables.find((x) => x.name === sel) ?? tables[0]

  useEffect(() => {
    setSel(null)
  }, [ds])

  useEffect(() => {
    if (!ready || !current) return
    run(`SELECT * FROM ${current.name} LIMIT 25;`).then(setPreview)
  }, [ready, current?.name, run, current])

  const rels = tables.flatMap((tb) => tb.columns.filter((c) => c.fk).map((c) => ({ from: `${tb.name}.${c.name}`, to: `${c.fk!.table}.${c.fk!.column}`, onDelete: c.fk!.onDelete })))

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('nav_playground')}</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400">{tr({ en: 'Explore the practice databases: structure, keys, relationships and data.', ur: 'Practice databases ko dekhein: structure, keys, relationships aur data.' })}</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/lab?ds=${ds}`} className="btn btn-primary">
            <TerminalSquare size={14} /> {t('query_this')}
          </Link>
          <button className="btn" onClick={() => reset()}>
            <RotateCcw size={14} /> {t('reset_db')}
          </button>
        </div>
      </header>
      <div className="flex flex-wrap gap-2" role="tablist">
        {DATASET_IDS.map((d) => (
          <button key={d} role="tab" aria-selected={d === ds} onClick={() => setSp({ ds: d })} className={'btn ' + (d === ds ? 'btn-primary' : '')}>
            {DATASETS[d].name.en}
          </button>
        ))}
      </div>
      <div className="card p-4 text-sm">
        <Tx v={DATASETS[ds].description} />
      </div>
      {!ready ? (
        <div className="card p-6 text-center text-sm text-stone-500">{t('loading_db')}</div>
      ) : (
        <>
          <section>
            <h2 className="mb-2 font-semibold">{t('er_diagram')}</h2>
            <ERDiagram tables={schema} layout={DATASETS[ds].layout} width={DATASETS[ds].width} height={DATASETS[ds].height} />
            <p className="mt-1 text-xs text-stone-500">{tr({ en: '🔑 primary key · ↗ foreign key · the line ends: fork = "many" side, bar = "one" side. Hover a line to see ON DELETE behaviour. Tables you create in the Lab appear here too.', ur: '🔑 primary key · ↗ foreign key · line ke siray: fork = "many" side, bar = "one" side. ON DELETE dekhne ke liye line par hover karein. Lab mein banaye gaye tables bhi yahan nazar aate hain.' })}</p>
          </section>
          <section className="grid gap-4 lg:grid-cols-[220px_1fr]">
            <div className="space-y-1">
              <div className="label mb-1">{t('tables')}</div>
              {tables.map((tb) => (
                <button key={tb.name} onClick={() => setSel(tb.name)} className={'flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left font-mono text-sm ' + (current?.name === tb.name ? 'bg-brand-700 text-white' : 'hover:bg-stone-100 dark:hover:bg-stone-800')}>
                  {tb.name}
                  <span className="text-xs opacity-70">{tb.rowCount}</span>
                </button>
              ))}
              <div className="label mt-4 mb-1">{t('relationships')}</div>
              <ul className="space-y-1 font-mono text-[11.5px] text-stone-600 dark:text-stone-400">
                {rels.map((r) => (
                  <li key={r.from}>
                    {r.from} → {r.to}
                    <div className="text-[10px] text-stone-400">ON DELETE {r.onDelete}</div>
                  </li>
                ))}
              </ul>
            </div>
            {current && (
              <div className="min-w-0 space-y-4">
                <div className="card overflow-x-auto p-4">
                  <h3 className="mb-2 font-mono font-semibold">{current.name}</h3>
                  <table className="light-table w-full border-collapse">
                    <thead>
                      <tr>
                        <th>{t('columns')}</th>
                        <th>type</th>
                        <th>key</th>
                        <th>null?</th>
                        <th>default</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.columns.map((c) => (
                        <tr key={c.name}>
                          <td className="font-semibold">{c.name}</td>
                          <td className="text-stone-500">{c.type}</td>
                          <td>
                            {c.pk && (
                              <span className="inline-flex items-center gap-1 text-amber-600">
                                <KeyRound size={12} /> PK
                              </span>
                            )}
                            {c.fk && (
                              <span className="inline-flex items-center gap-1 text-brand-700 dark:text-brand-300">
                                <Link2 size={12} /> FK → {c.fk.table}.{c.fk.column}
                              </span>
                            )}
                            {c.unique && <span className="ml-1 text-sky-600">UNIQUE</span>}
                          </td>
                          <td>{c.nullable ? 'YES' : 'NO'}</td>
                          <td className="text-stone-500">{c.default ?? ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {current.checks.length > 0 && (
                    <div className="mt-2 space-y-0.5 font-mono text-xs text-stone-500">
                      {current.checks.map((c) => (
                        <div key={c}>{c}</div>
                      ))}
                    </div>
                  )}
                </div>
                {preview?.results[0]?.ok && (
                  <div>
                    <div className="label mb-1">
                      {t('data')} ({Math.min(25, current.rowCount ?? 0)} / {current.rowCount})
                    </div>
                    <ResultTable columns={preview.results[0].fields.map((f) => f.name)} rows={preview.results[0].rows} light />
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

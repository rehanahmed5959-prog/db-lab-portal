import { useEffect, useState } from 'react'
import { ArrowRight, ChevronDown, ChevronRight, Database, KeyRound, Link2, Loader2, Plus } from 'lucide-react'
import type { Exercise } from '../data/types'
import { DATASETS } from '../data/datasets'
import type { TableInfo } from '../lib/db'
import { useLang } from '../lib/i18n'
import { createdObjects, datasetSchema, relationships, relevantTables } from '../lib/questionTables'

const shortType = (t: string) => t.replace('character varying', 'varchar').replace('timestamp without time zone', 'timestamp').replace('character(', 'char(')

/**
 * Collapsible "Database schema" panel for one question: the tables it needs, their columns, types, keys and the
 * foreign-key relationships between them, read from the real exam database (never typed in by hand).
 */
export default function QuestionSchema({ ex, open, onToggle }: { ex: Exercise; open: boolean; onToggle: () => void }) {
  const { tr } = useLang()
  const [loaded, setLoaded] = useState<{ ds: string; schema?: TableInfo[]; failed?: boolean } | null>(null)
  const [showAllFor, setShowAllFor] = useState<string | null>(null)
  const schema = loaded?.ds === ex.dataset ? (loaded.schema ?? null) : null
  const failed = loaded?.ds === ex.dataset && !!loaded.failed
  const showAll = showAllFor === ex.id
  const setShowAll = (f: (v: boolean) => boolean) => setShowAllFor(f(showAll) ? ex.id : null)

  useEffect(() => {
    let live = true
    datasetSchema(ex.dataset)
      .then((s) => live && setLoaded({ ds: ex.dataset, schema: s }))
      .catch(() => live && setLoaded({ ds: ex.dataset, failed: true }))
    return () => {
      live = false
    }
  }, [ex.dataset])

  const ds = DATASETS[ex.dataset]
  const names = schema?.map((t) => t.name) ?? []
  const needed = schema ? relevantTables(ex, names) : []
  const others = schema?.filter((t) => !needed.includes(t.name)) ?? []
  const created = createdObjects(ex)
  const rels = schema ? relationships(schema, needed) : []
  const inner = rels.filter((r) => needed.includes(r.to))
  const outer = rels.filter((r) => !needed.includes(r.to))

  return (
    <section className="rounded-xl border border-stone-200 bg-stone-50/70 dark:border-stone-700 dark:bg-stone-900/40" data-schema-panel>
      <button className="flex w-full items-center gap-2 px-3 py-2.5 text-left" onClick={onToggle} aria-expanded={open}>
        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        <Database size={15} className="text-brand-700 dark:text-brand-300" />
        <span className="font-semibold">{tr({ en: 'Database schema', ur: 'Database schema' })}</span>
        <span className="ml-1 flex min-w-0 flex-wrap gap-1">
          {needed.map((n) => (
            <code key={n} className="rounded bg-white px-1.5 py-0.5 font-mono text-xs ring-1 ring-stone-200 dark:bg-stone-800 dark:ring-stone-700">
              {n}
            </code>
          ))}
        </span>
        <span className="ml-auto shrink-0 text-xs text-stone-500">{open ? tr({ en: 'Hide', ur: 'Chupayein' }) : tr({ en: 'Show', ur: 'Dikhayein' })}</span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-stone-200 px-3 pt-2.5 pb-3 text-sm dark:border-stone-700">
          {failed ? (
            <p className="text-rose-600">{tr({ en: 'The schema could not be loaded. Refresh the page to try again.', ur: 'Schema load nahi ho saka. Dobara koshish ke liye page refresh karein.' })}</p>
          ) : !schema ? (
            <p className="flex items-center gap-2 text-stone-500">
              <Loader2 size={14} className="animate-spin" /> {tr({ en: 'Reading the exam database…', ur: 'Exam database parha ja raha hai…' })}
            </p>
          ) : (
            <>
              <div className="space-y-1">
                <p>
                  <span className="font-medium">{tr({ en: 'Database', ur: 'Database' })}:</span> {tr(ds.name)} ·{' '}
                  {tr({ en: `${schema.length} tables available`, ur: `${schema.length} tables maujood hain` })}
                </p>
                {needed.length > 0 && (
                  <p data-scope>
                    <span className="font-medium">{tr({ en: 'Use for this question', ur: 'Is sawal ke liye istemal karein' })}:</span>{' '}
                    <span className="font-mono">{needed.join(', ')}</span>.{' '}
                    {needed.length === schema.length
                      ? tr({ en: 'This question uses every table in the database.', ur: 'Yeh sawal database ke tamam tables istemal karta hai.' })
                      : tr({ en: 'The other tables are available but not needed.', ur: 'Baqi tables maujood hain lekin is sawal ke liye zaroori nahi.' })}
                  </p>
                )}
                {needed.length === 0 && (
                  <p data-scope>
                    {tr({ en: 'This question does not use any existing table.', ur: 'Yeh sawal kisi mojooda table ko istemal nahi karta.' })}
                  </p>
                )}
                {created.length > 0 && (
                  <p className="flex flex-wrap items-center gap-1.5" data-created>
                    <Plus size={13} className="text-brand-700 dark:text-brand-300" />
                    <span className="font-medium">{tr({ en: 'You will create', ur: 'Aap banayenge' })}:</span>
                    {created.map((c) => (
                      <code key={c.name} className="font-mono">
                        {c.name} <span className="text-xs text-stone-500">({c.kind === 'view' ? 'view' : 'table'})</span>
                      </code>
                    ))}
                    <span className="text-stone-500">{tr({ en: '— it does not exist yet; its columns are given in the question.', ur: '— yeh abhi maujood nahi; is ke columns sawal mein diye gaye hain.' })}</span>
                  </p>
                )}
              </div>

              {needed.length > 1 && (
                <div data-relationships>
                  <div className="label mb-1">{tr({ en: 'Relationships (foreign keys)', ur: 'Rishtay (foreign keys)' })}</div>
                  {inner.length ? (
                    <ul className="space-y-0.5 font-mono text-[13px]">
                      {inner.map((r) => (
                        <li key={r.from + r.fromCol} className="flex flex-wrap items-center gap-1">
                          {r.from}.{r.fromCol} <ArrowRight size={12} className="text-brand-600" /> {r.to}.{r.toCol}
                          <span className="font-sans text-xs text-stone-500">
                            {r.from === r.to
                              ? tr({ en: '(same table: each row points to another row)', ur: '(wahi table: har row kisi doosri row ki taraf ishara karti hai)' })
                              : tr({ en: `(many ${r.from} rows → one ${r.to} row)`, ur: `(${r.from} ki kai rows → ${r.to} ki ek row)` })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-stone-500">{tr({ en: 'No foreign key links these tables directly.', ur: 'In tables ko koi foreign key seedha nahi jorti.' })}</p>
                  )}
                </div>
              )}

              <div className="grid gap-3">
                {schema
                  .filter((t) => needed.includes(t.name))
                  .map((t) => (
                    <TableCard key={t.name} t={t} />
                  ))}
              </div>

              {outer.length > 0 && (
                <p className="text-xs text-stone-500">
                  {tr({ en: 'Links to tables not needed here', ur: 'Un tables se links jo yahan zaroori nahi' })}:{' '}
                  <span className="font-mono">{outer.map((r) => `${r.from}.${r.fromCol} → ${r.to}.${r.toCol}`).join(' · ')}</span>
                </p>
              )}

              {others.length > 0 && (
                <div>
                  <button className="btn !py-1 text-xs" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
                    {showAll ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    {showAll
                      ? tr({ en: 'Hide the other tables', ur: 'Baqi tables chupayein' })
                      : tr({ en: `Show the other ${others.length} tables in this database`, ur: `Is database ke baqi ${others.length} tables dikhayein` })}
                  </button>
                  {showAll && (
                    <div className="mt-2 grid gap-3">
                      {others.map((t) => (
                        <TableCard key={t.name} t={t} muted />
                      ))}
                    </div>
                  )}
                </div>
              )}
              <p className="text-xs text-stone-500">
                {tr({
                  en: 'PK = primary key · FK = foreign key (column → table.column). Read from the database your answers run on.',
                  ur: 'PK = primary key · FK = foreign key (column → table.column). Yeh usi database se parha gaya hai jis par aap ke jawab chalte hain.',
                })}
              </p>
            </>
          )}
        </div>
      )}
    </section>
  )
}

const rules = (c: TableInfo['columns'][number]) =>
  [!c.nullable && !c.pk ? 'NOT NULL' : '', c.unique ? 'UNIQUE' : '', c.fk ? `ON DELETE ${c.fk.onDelete}` : ''].filter(Boolean).join(' · ')

function TableCard({ t, muted = false }: { t: TableInfo; muted?: boolean }) {
  const { tr } = useLang()
  return (
    <div className={'overflow-hidden rounded-lg border bg-white dark:bg-[#1b1e25] ' + (muted ? 'border-stone-200 dark:border-stone-700' : 'border-brand-200 dark:border-brand-800')} data-table-card={t.name}>
      <div className="flex items-center justify-between bg-brand-700 px-3 py-1.5 text-white">
        <span className="font-mono text-sm font-semibold">{t.name}</span>
        <span className="text-xs text-brand-100">
          {t.kind === 'view' ? 'view · ' : ''}
          {t.rowCount ?? '?'} {tr({ en: 'rows', ur: 'rows' })}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="text-xs text-stone-500">
            <tr className="border-b border-stone-200 dark:border-stone-700">
              <th className="px-2 py-1 font-medium sm:px-3">{tr({ en: 'Column', ur: 'Column' })}</th>
              <th className="px-2 py-1 font-medium sm:px-3">{tr({ en: 'Type', ur: 'Type' })}</th>
              <th className="px-2 py-1 font-medium sm:px-3">{tr({ en: 'Key', ur: 'Key' })}</th>
              <th className="hidden px-2 py-1 font-medium sm:table-cell sm:px-3">{tr({ en: 'Rules', ur: 'Qawaid' })}</th>
            </tr>
          </thead>
          <tbody>
            {t.columns.map((c) => (
              <tr key={c.name} className="border-b border-stone-100 last:border-0 dark:border-stone-800">
                <td className="px-2 py-1 sm:px-3 font-mono whitespace-nowrap">{c.name}</td>
                <td className="px-2 py-1 sm:px-3 font-mono whitespace-nowrap text-stone-500">{shortType(c.type)}</td>
                <td className="px-2 py-1 sm:px-3">
                  <div className="flex flex-col gap-0.5">
                  {c.pk && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                      <KeyRound size={11} /> PK
                    </span>
                  )}
                  {c.fk && (
                    <span className="inline-flex flex-wrap items-center gap-x-1 text-brand-700 dark:text-brand-300" title={`ON DELETE ${c.fk.onDelete}`}>
                      <Link2 size={11} /> FK → <span className="font-mono">{c.fk.table}.<wbr />{c.fk.column}</span>
                    </span>
                  )}
                  {rules(c) && <span className="text-xs text-stone-500 sm:hidden">{rules(c)}</span>}
                  </div>
                </td>
                <td className="hidden px-2 py-1 text-xs whitespace-nowrap text-stone-500 sm:table-cell sm:px-3">
                  {rules(c)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {t.checks.length > 0 && (
        <div className="border-t border-stone-100 px-3 py-1 font-mono text-[11px] text-stone-500 dark:border-stone-800">
          {t.checks.map((ch) => (
            <div key={ch}>{ch}</div>
          ))}
        </div>
      )}
    </div>
  )
}

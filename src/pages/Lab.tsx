import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { format } from 'sql-formatter'
import { BookMarked, Copy, Eraser, Library, Loader2, Play, RotateCcw, Save, Sparkles, TextCursorInput, Trash2, Wand2, X } from 'lucide-react'
import SqlEditor, { type EditorHandle } from '../components/SqlEditor'
import Results from '../components/Results'
import { SchemaExplorer } from '../components/Schema'
import { DATASETS, DATASET_IDS, type DatasetId } from '../data/datasets'
import { useLang } from '../lib/i18n'
import { useLabDb } from '../lib/useDb'
import type { ScriptResult } from '../lib/db'
import { ReferenceBrowser } from './Reference'
import { useProgress } from '../lib/progress'
import { explainError } from '../lib/errors'

interface Saved {
  name: string
  sql: string
  ds: DatasetId
  ts: number
}
const SAVED_KEY = 'dblab.saved.v1'
const draftKey = (ds: DatasetId) => `dblab.draft.${ds}`

export default function Lab() {
  const [sp, setSp] = useSearchParams()
  const { t, tr } = useLang()
  const { recordMistake, setLast } = useProgress()
  const ds = (DATASET_IDS.includes(sp.get('ds') as DatasetId) ? sp.get('ds') : 'university') as DatasetId
  const { ready, error, schema, run, reset } = useLabDb(ds)
  const [sql, setSql] = useState(() => sp.get('q') ?? localStorage.getItem(draftKey(ds)) ?? DATASETS[ds].samples[0].sql)
  const [res, setRes] = useState<ScriptResult | null>(null)
  const [ranSql, setRanSql] = useState('')
  const [busy, setBusy] = useState(false)
  const [panel, setPanel] = useState<'none' | 'ref' | 'saved'>('none')
  const [saved, setSaved] = useState<Saved[]>(() => JSON.parse(localStorage.getItem(SAVED_KEY) ?? '[]'))
  const [copied, setCopied] = useState(false)
  const [formatErr, setFormatErr] = useState(false)
  const handle = useRef<EditorHandle | null>(null)

  useEffect(() => {
    setLast('/lab', 'SQL Laboratory')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // when a lesson sends a query via ?q=, load it once and clean the URL
  useEffect(() => {
    const q = sp.get('q')
    if (q != null) {
      setSql(q)
      const next = new URLSearchParams(sp)
      next.delete('q')
      setSp(next, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp.get('q')])

  useEffect(() => {
    localStorage.setItem(draftKey(ds), sql)
  }, [sql, ds])

  const cmSchema = useMemo(() => Object.fromEntries(schema.map((tb) => [tb.name, tb.columns.map((c) => c.name)])), [schema])

  const exec = async (selectionOnly: boolean) => {
    if (!ready || busy) return
    const sel = selectionOnly ? handle.current?.getSelection() : null
    const text = sel ? sel.text : sql
    const offset = sel ? sel.from : 0
    setBusy(true)
    try {
      const r = await run(text, offset)
      setRes(r)
      setRanSql(sql)
      const failed = r.results.find((x) => !x.ok)
      if (failed?.error) recordMistake({ module: 0, code: failed.error.code, label: 'Lab: ' + explainError(failed.error, failed.stmt).title.en })
    } finally {
      setBusy(false)
    }
  }

  const switchDs = (next: DatasetId) => {
    setRes(null)
    setSp({ ds: next })
    setSql(localStorage.getItem(draftKey(next)) ?? DATASETS[next].samples[0].sql)
  }

  const doFormat = () => {
    try {
      setSql(format(sql, { language: 'postgresql', keywordCase: 'upper', tabWidth: 2 }))
      setFormatErr(false)
    } catch {
      setFormatErr(true)
      setTimeout(() => setFormatErr(false), 2500)
    }
  }

  const doSave = () => {
    const name = prompt(tr({ en: 'Name for this query:', ur: 'Is query ka naam:' }), sql.split('\n')[0].slice(0, 40))
    if (!name) return
    const next = [{ name, sql, ds, ts: Date.now() }, ...saved].slice(0, 100)
    setSaved(next)
    localStorage.setItem(SAVED_KEY, JSON.stringify(next))
    setPanel('saved')
  }
  const delSaved = (i: number) => {
    const next = saved.filter((_, j) => j !== i)
    setSaved(next)
    localStorage.setItem(SAVED_KEY, JSON.stringify(next))
  }

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('nav_lab')}</h1>
          <p className="text-xs text-stone-500">{t('engine_note')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="label">{t('dataset')}</span>
            <select className="input" value={ds} onChange={(e) => switchDs(e.target.value as DatasetId)} title={t('dataset_switch_note')}>
              {DATASET_IDS.map((d) => (
                <option key={d} value={d}>
                  {DATASETS[d].name.en}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn"
            onClick={async () => {
              if (confirm(tr({ en: 'Reset this dataset to its original data? Your tables/changes will be lost (your editor text is kept).', ur: 'Is dataset ko original data par reset karein? Aap ke tables/changes khatam ho jayenge (editor ka text rahega).' }))) {
                setRes(null)
                await reset()
              }
            }}
          >
            <RotateCcw size={14} /> {t('reset_db')}
          </button>
          <button className={'btn ' + (panel === 'ref' ? 'btn-primary' : '')} onClick={() => setPanel(panel === 'ref' ? 'none' : 'ref')}>
            <Library size={14} /> {t('reference_from_lab')}
          </button>
        </div>
      </header>

      <div className="grid gap-3 xl:grid-cols-[250px_minmax(0,1fr)_auto]">
        <aside className="order-2 max-h-[70vh] overflow-auto rounded-lg border border-stone-800 bg-[#1b1e24] p-2 xl:order-1">
          <div className="mb-1 flex items-center justify-between px-1.5">
            <span className="label !text-stone-400">{t('schema')}</span>
            <span className="text-[11px] text-stone-500">{DATASETS[ds].name.en}</span>
          </div>
          {ready ? <SchemaExplorer tables={schema} onPick={(q) => setSql(q)} /> : <div className="p-2 text-xs text-stone-500">{t('loading_db')}</div>}
          <div className="mt-3 border-t border-stone-800 pt-2">
            <div className="label mb-1 px-1.5 !text-stone-400">{t('samples')}</div>
            {DATASETS[ds].samples.map((s) => (
              <button key={s.label} onClick={() => setSql(s.sql)} className="flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[12.5px] text-stone-300 hover:bg-stone-800">
                <Sparkles size={12} className="shrink-0 text-amber-400" /> {s.label}
              </button>
            ))}
          </div>
        </aside>

        <section className="order-1 min-w-0 space-y-3 xl:order-2">
          <div className="overflow-hidden rounded-xl border border-stone-800 bg-[#21252b] shadow-sm">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-stone-800 px-2 py-1.5">
              <button className="btn btn-primary !py-1" onClick={() => exec(false)} disabled={!ready || busy} title="Ctrl/⌘ + Enter">
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />} {t('run')}
              </button>
              <button className="btn btn-dark !py-1" onClick={() => exec(true)} disabled={!ready || busy} title={tr({ en: 'Select part of the editor text first', ur: 'Pehle editor ka kuch hissa select karein' })}>
                <TextCursorInput size={14} /> {t('run_selected')}
              </button>
              <span className="mx-1 h-5 w-px bg-stone-700" />
              <button className="btn btn-dark !py-1" onClick={doFormat}>
                <Wand2 size={14} /> {formatErr ? '✕' : t('format')}
              </button>
              <button
                className="btn btn-dark !py-1"
                onClick={() => {
                  navigator.clipboard?.writeText(sql)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }}
              >
                <Copy size={14} /> {copied ? t('copied') : t('copy')}
              </button>
              <button className="btn btn-dark !py-1" onClick={doSave}>
                <Save size={14} /> {t('save_query')}
              </button>
              <button className={'btn btn-dark !py-1 ' + (panel === 'saved' ? '!bg-stone-600' : '')} onClick={() => setPanel(panel === 'saved' ? 'none' : 'saved')}>
                <BookMarked size={14} /> {saved.length}
              </button>
              <button className="btn btn-dark !py-1" onClick={() => setSql('')}>
                <Eraser size={14} /> {t('clear')}
              </button>
              <span className="ml-auto pr-1 text-[11px] text-stone-500">{ready ? 'PostgreSQL ●' : t('loading_db')}</span>
            </div>
            <SqlEditor value={sql} onChange={setSql} onRun={() => exec(false)} schema={cmSchema} minHeight="220px" maxHeight="45vh" handleRef={handle} />
          </div>
          {error && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-900/30 dark:text-rose-200">{error}</div>}
          {res ? (
            <Results res={res} fullSql={ranSql} />
          ) : (
            <div className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-700">{ready ? t('no_results_yet') : t('loading_db')}</div>
          )}
          <p className="text-xs text-stone-500">{t('lab_db_note')}</p>
        </section>

        {panel !== 'none' && (
          <aside className="order-3 w-full rounded-lg border border-stone-200 bg-white xl:w-[360px] dark:border-stone-700 dark:bg-panel">
            <div className="flex items-center justify-between border-b border-stone-200 px-3 py-2 dark:border-stone-700">
              <span className="font-semibold">{panel === 'ref' ? t('nav_reference') : t('saved_queries')}</span>
              <button className="btn btn-ghost !p-1" onClick={() => setPanel('none')} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto p-3">
              {panel === 'ref' ? (
                <ReferenceBrowser compact onUse={(s) => setSql(s)} />
              ) : saved.length === 0 ? (
                <p className="text-sm text-stone-500">{t('none_yet')}</p>
              ) : (
                <ul className="space-y-2">
                  {saved.map((s, i) => (
                    <li key={s.ts} className="rounded-lg border border-stone-200 p-2 dark:border-stone-700">
                      <div className="flex items-center gap-2">
                        <button className="flex-1 text-left text-sm font-medium hover:text-brand-700" onClick={() => { if (s.ds !== ds) switchDs(s.ds); setTimeout(() => setSql(s.sql), 0) }}>
                          {s.name}
                        </button>
                        <span className="text-[10px] text-stone-400">{s.ds}</span>
                        <button className="btn btn-ghost !p-1" onClick={() => delSaved(i)} aria-label="Delete">
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <pre className="mt-1 max-h-20 overflow-hidden font-mono text-[11px] text-stone-500">{s.sql}</pre>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

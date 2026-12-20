import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, TerminalSquare } from 'lucide-react'
import { REFERENCE, REF_CATS } from '../data/reference'
import { useLang } from '../lib/i18n'
import { labLink } from '../components/LessonBlocks'

export function ReferenceBrowser({ compact = false, onUse }: { compact?: boolean; onUse?: (sql: string) => void }) {
  const { t, tr } = useLang()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const list = useMemo(() => {
    const s = q.toLowerCase().trim()
    return REFERENCE.filter((r) => (!cat || r.cat === cat) && (!s || (r.title + ' ' + r.sql + ' ' + r.cat + ' ' + tr(r.note)).toLowerCase().includes(s)))
  }, [q, cat, tr])
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search size={15} className="absolute top-2.5 left-2.5 text-stone-400" />
        <input className="input w-full pl-8" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('search')} />
      </div>
      <div className="flex flex-wrap gap-1">
        <button className={'chip ' + (!cat ? 'border-brand-600 bg-brand-700 text-white' : 'border-stone-300 dark:border-stone-600')} onClick={() => setCat('')}>
          {t('all')}
        </button>
        {REF_CATS.map((c) => (
          <button key={c} className={'chip ' + (cat === c ? 'border-brand-600 bg-brand-700 text-white' : 'border-stone-300 dark:border-stone-600')} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>
      <div className={compact ? 'space-y-3' : 'grid gap-4 md:grid-cols-2'}>
        {list.map((r) => (
          <article key={r.title} className="rounded-lg border border-stone-200 p-3 dark:border-stone-700">
            <div className="mb-1 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{r.title}</h3>
              <span className="text-[10px] tracking-wide text-stone-400 uppercase">{r.cat}</span>
            </div>
            <pre className="sql-code !p-2 !text-[12px]">{r.sql}</pre>
            <p className="mt-1.5 text-xs text-stone-600 dark:text-stone-400">{tr(r.note)}</p>
            <div className="mt-2">
              {onUse ? (
                <button className="btn !py-0.5 text-xs" onClick={() => onUse(r.sql)}>
                  {tr({ en: 'Insert into editor', ur: 'Editor mein daalein' })}
                </button>
              ) : (
                <Link className="btn !py-0.5 text-xs" to={labLink(r.sql, r.cat === 'Transactions' ? 'bank' : r.cat === 'Indexes / EXPLAIN' ? 'store' : 'university')}>
                  <TerminalSquare size={12} /> {t('open_in_lab')}
                </Link>
              )}
            </div>
          </article>
        ))}
        {list.length === 0 && <p className="text-sm text-stone-500">{t('none_yet')}</p>}
      </div>
    </div>
  )
}

export default function Reference() {
  const { t } = useLang()
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('nav_reference')}</h1>
      <ReferenceBrowser />
    </div>
  )
}

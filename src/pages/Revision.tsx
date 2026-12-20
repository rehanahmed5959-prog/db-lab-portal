import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { RotateCcw, TriangleAlert } from 'lucide-react'
import { ALL_EXERCISES, MODULES } from '../data/modules'
import { useLang, type UiKey } from '../lib/i18n'
import { moduleStats, useProgress } from '../lib/progress'
import { ExMeta } from '../components/ExerciseRunner'
import { STATUS_CLS } from './Dashboard'

export default function Revision() {
  const { t, tr } = useLang()
  const { p, reset } = useProgress()
  const weak = useMemo(() => MODULES.map((m) => ({ m, s: moduleStats(m, p) })).filter((x) => x.s.status === 'needs_revision'), [p])
  const retry = ALL_EXERCISES.filter((e) => p.exercises[e.id] && !p.exercises[e.id].solved)
  const repeated = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const m of p.mistakes) counts[m.label] = (counts[m.label] ?? 0) + 1
    return Object.entries(counts).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 8)
  }, [p.mistakes])
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('nav_revision')}</h1>
        <p className="text-sm text-stone-600 dark:text-stone-400">{tr({ en: 'Built automatically from your real attempts: weak modules, exercises you have not solved yet, and mistakes you keep repeating.', ur: 'Aap ki asal koshishon se khud bana hai: kamzor modules, abhi tak hal na hone wali exercises, aur baar baar hone wali ghaltiyan.' })}</p>
      </header>
      <section className="card p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><TriangleAlert size={16} className="text-amber-500" /> {t('weak_topics')}</h2>
        {weak.length === 0 ? <p className="text-sm text-stone-500">{t('no_weak')}</p> : (
          <ul className="space-y-2">
            {weak.map(({ m, s }) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 p-3 dark:border-amber-900">
                <span className="font-mono text-xs text-stone-400">M{m.id}</span>
                <Link to={`/learn/${m.slug}`} className="flex-1 font-medium hover:underline">{tr(m.title)}</Link>
                <span className="text-xs text-stone-500">{s.exFails}/{s.exAttempts} {t('failed').toLowerCase()} · {t('quiz').split(' ')[0]} {s.quizBest ?? '—'}%{s.examPct != null ? ` · exam ${Math.round(s.examPct * 100)}%` : ''}</span>
                <span className={'chip ' + STATUS_CLS[s.status]}>{t(s.status as UiKey)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t('retry_failed')} ({retry.length})</h2>
        {retry.length === 0 ? <p className="text-sm text-stone-500">{t('none_yet')}</p> : (
          <ul className="grid gap-2 md:grid-cols-2">
            {retry.map((e) => (
              <li key={e.id}>
                <Link to={`/practice/${e.id}`} className="block rounded-lg border border-stone-200 p-3 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800/50">
                  <div className="mb-1 text-sm font-medium">{tr(e.title)}</div>
                  <ExMeta ex={e} />
                  <div className="mt-1 text-xs text-rose-600">{p.exercises[e.id].fails} {t('failed').toLowerCase()}</div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{tr({ en: 'Repeated mistakes', ur: 'Baar baar hone wali ghaltiyan' })}</h2>
        {repeated.length === 0 ? <p className="text-sm text-stone-500">{t('none_yet')}</p> : (
          <ul className="space-y-1 text-sm">{repeated.map(([l, n]) => <li key={l}><span className="mr-2 font-mono text-xs text-rose-600">{n}×</span>{l}</li>)}</ul>
        )}
      </section>
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">{t('past_exams')}</h2>
        {p.exams.length === 0 ? <p className="text-sm text-stone-500">{t('none_yet')}</p> : (
          <ul className="space-y-1 text-sm">
            {p.exams.map((e) => <li key={e.ts}>{new Date(e.ts).toLocaleString()} — <b>{e.score}/{e.total}</b> ({Math.round((e.score / e.total) * 100)}%) · {e.minutes} min</li>)}
          </ul>
        )}
      </section>
      <button className="btn text-rose-600" onClick={() => confirm(t('confirm_reset_progress')) && reset()}><RotateCcw size={14} /> {t('reset_progress')}</button>
    </div>
  )
}

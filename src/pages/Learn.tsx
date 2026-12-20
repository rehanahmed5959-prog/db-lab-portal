import { Link } from 'react-router-dom'
import { MODULES } from '../data/modules'
import { useLang, type UiKey } from '../lib/i18n'
import { moduleStats, useProgress } from '../lib/progress'
import { Tx } from '../components/Prose'
import { STATUS_CLS } from './Dashboard'

export default function Learn() {
  const { t, tr } = useLang()
  const { p } = useProgress()
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">{t('nav_learn')}</h1>
        <p className="mt-1 max-w-3xl text-stone-600 dark:text-stone-400">
          {tr({
            en: 'Ten modules that match your exam syllabus exactly. Each one teaches from zero: concept → foundations → visuals → syntax → worked examples you can run → practice → assessment.',
            ur: 'Das modules jo aap ke exam syllabus se bilkul match karte hain. Har module zero se sikhata hai: concept → buniyaad → visuals → syntax → run hone wale examples → practice → assessment.',
          })}
        </p>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {MODULES.map((m) => {
          const s = moduleStats(m, p)
          return (
            <Link key={m.id} to={`/learn/${m.slug}`} className="card group flex flex-col p-5 transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-500">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-brand-700 dark:text-brand-300">MODULE {String(m.id).padStart(2, '0')}</span>
                <span className={'chip ' + STATUS_CLS[s.status]}>{t(s.status as UiKey)}</span>
              </div>
              <h2 className="mt-2 text-lg font-semibold group-hover:text-brand-700 dark:group-hover:text-brand-300">
                <Tx v={m.title} md={false} />
              </h2>
              <div className="mt-1 flex-1 text-sm text-stone-600 dark:text-stone-400">
                <Tx v={m.summary} />
              </div>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                <div className="h-full bg-brand-600" style={{ width: `${s.pct * 100}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-xs text-stone-500">
                <span>
                  {s.lessonsDone}/{s.lessonsTotal} {t('lessons_done')}
                </span>
                <span>
                  {s.exSolved}/{s.exTotal} {t('exercises').toLowerCase()}
                </span>
                <span>
                  {t('quiz').split(' ')[0]}: {s.quizBest != null ? `${s.quizBest}%` : '—'}
                </span>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

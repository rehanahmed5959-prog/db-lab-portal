import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarClock, CheckCircle2, ClipboardCheck, Dumbbell, PlayCircle, TerminalSquare, TriangleAlert } from 'lucide-react'
import { MODULES, ALL_EXERCISES } from '../data/modules'
import { useLang, type UiKey } from '../lib/i18n'
import { moduleStats, useProgress, type ModuleStatus } from '../lib/progress'
import { Tx } from '../components/Prose'

export const STATUS_CLS: Record<ModuleStatus, string> = {
  mastered: 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  in_progress: 'border-sky-300 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-900/30 dark:text-sky-300',
  needs_revision: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  not_started: 'border-stone-300 bg-stone-50 text-stone-500 dark:border-stone-700 dark:bg-stone-800/40 dark:text-stone-400',
}

function Countdown({ iso }: { iso: string }) {
  const { t } = useLang()
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])
  const diff = new Date(iso).getTime() - now
  if (Number.isNaN(diff)) return null
  if (diff <= 0) return <div className="text-2xl font-bold">—</div>
  const d = Math.floor(diff / 864e5)
  const h = Math.floor((diff % 864e5) / 36e5)
  const m = Math.floor((diff % 36e5) / 6e4)
  return (
    <div className="flex items-baseline gap-3 font-mono">
      {d > 0 && (
        <span>
          <span className="text-3xl font-bold">{d}</span>
          <span className="ml-0.5 text-sm text-stone-500">{t('days')}</span>
        </span>
      )}
      <span>
        <span className="text-3xl font-bold">{h}</span>
        <span className="ml-0.5 text-sm text-stone-500">{t('hours')}</span>
      </span>
      <span>
        <span className="text-3xl font-bold">{m}</span>
        <span className="ml-0.5 text-sm text-stone-500">{t('minutes')}</span>
      </span>
    </div>
  )
}

export default function Dashboard() {
  const { t, tr } = useLang()
  const { p, setExamDate } = useProgress()
  const stats = useMemo(() => MODULES.map((m) => ({ m, s: moduleStats(m, p) })), [p])
  const overall = stats.reduce((a, x) => a + x.s.pct, 0) / stats.length
  const recs = Object.values(p.exercises)
  const attempts = recs.reduce((a, r) => a + r.attempts, 0)
  const passes = recs.reduce((a, r) => a + r.passes, 0)
  const mastered = stats.filter((x) => x.s.status === 'mastered')
  const revise = stats.filter((x) => x.s.status === 'needs_revision')

  // suggested next: first module (in syllabus order) that is not mastered; inside it the first incomplete lesson
  const next = stats.find((x) => x.s.status !== 'mastered')
  let nextLink = '/learn'
  let nextLabel = { en: 'Review all modules', ur: 'Saare modules dobara dekhein' }
  if (next) {
    const lesson = next.m.lessons.find((l) => !p.lessonsDone[l.id])
    if (lesson) {
      nextLink = `/learn/${next.m.slug}/${lesson.id}`
      nextLabel = { en: `Module ${next.m.id}: ${lesson.title.en}`, ur: `Module ${next.m.id}: ${lesson.title.ur ?? lesson.title.en}` }
    } else if (next.s.exSolved < Math.ceil(next.s.exTotal / 2)) {
      nextLink = `/learn/${next.m.slug}?tab=practice`
      nextLabel = { en: `Module ${next.m.id}: solve practice exercises`, ur: `Module ${next.m.id}: practice exercises hal karein` }
    } else {
      nextLink = `/learn/${next.m.slug}?tab=quiz`
      nextLabel = { en: `Module ${next.m.id}: take the module assessment`, ur: `Module ${next.m.id}: module assessment dein` }
    }
  }
  const continuePath = p.last?.path ?? nextLink

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card flex flex-col justify-between gap-4 p-5">
          <div>
            <div className="label">{t('overall')}</div>
            <div className="mt-1 flex items-end gap-3">
              <span className="text-4xl font-bold tracking-tight">{Math.round(overall * 100)}%</span>
              <span className="pb-1 text-sm text-stone-500">
                {mastered.length}/10 {t('mastered').toLowerCase()}
              </span>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
              <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${overall * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-stone-500">
              {tr({ en: 'Progress is based on evidence: completed lesson checks, solved exercises and assessment scores — not on pages opened.', ur: 'Progress saboot par mabni hai: mukammal lesson checks, hal shuda exercises aur assessment scores — sirf page kholne par nahi.' })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={continuePath} className="btn btn-primary !px-4 !py-2 text-base">
              <PlayCircle size={18} /> {t('continue')}
            </Link>
            <span className="text-sm text-stone-500">{p.last ? p.last.label : tr(nextLabel)}</span>
          </div>
        </div>
        <div className="card p-5">
          <div className="label flex items-center gap-1.5">
            <CalendarClock size={14} /> {t('exam_countdown')}
          </div>
          <div className="mt-2">
            <Countdown iso={p.examDate} />
          </div>
          <label className="mt-3 block text-xs text-stone-500">
            {t('set_exam_date')}
            <input type="datetime-local" className="input mt-1 block w-full" value={p.examDate} onChange={(e) => setExamDate(e.target.value)} />
          </label>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <div className="label">{t('exercises')}</div>
          <div className="mt-1 text-2xl font-bold">
            {recs.filter((r) => r.solved).length}
            <span className="text-base font-normal text-stone-500">/{ALL_EXERCISES.length}</span>
          </div>
          <div className="text-xs text-stone-500">{t('solved')}</div>
        </div>
        <div className="card p-4">
          <div className="label">{t('attempted')}</div>
          <div className="mt-1 text-2xl font-bold">{attempts}</div>
          <div className="text-xs text-stone-500">
            <span className="text-emerald-600">{passes} {t('correct').toLowerCase()}</span> · <span className="text-rose-600">{attempts - passes} {t('incorrect').toLowerCase()}</span>
          </div>
        </div>
        <div className="card p-4">
          <div className="label">{t('accuracy')}</div>
          <div className="mt-1 text-2xl font-bold">{attempts ? Math.round((passes / attempts) * 100) + '%' : '—'}</div>
          <div className="text-xs text-stone-500">{t('exercises')}</div>
        </div>
        <div className="card p-4">
          <div className="label">{t('nav_exam')}</div>
          <div className="mt-1 text-2xl font-bold">{p.exams[0] ? `${Math.round((p.exams[0].score / p.exams[0].total) * 100)}%` : '—'}</div>
          <div className="text-xs text-stone-500">{p.exams.length} {t('past_exams').toLowerCase()}</div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{t('modules')}</h2>
            <Link to="/learn" className="text-sm text-brand-700 hover:underline dark:text-brand-300">
              {t('nav_learn')} →
            </Link>
          </div>
          <ul className="divide-y divide-stone-100 dark:divide-stone-800">
            {stats.map(({ m, s }) => (
              <li key={m.id}>
                <Link to={`/learn/${m.slug}`} className="flex items-center gap-3 py-2 hover:text-brand-700 dark:hover:text-brand-300">
                  <span className="w-7 font-mono text-xs text-stone-400">{String(m.id).padStart(2, '0')}</span>
                  <span className="flex-1 truncate text-sm font-medium">
                    <Tx v={m.title} md={false} />
                  </span>
                  <span className="hidden w-24 sm:block">
                    <span className="block h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                      <span className="block h-full bg-brand-600" style={{ width: `${s.pct * 100}%` }} />
                    </span>
                  </span>
                  <span className={'chip ' + STATUS_CLS[s.status]}>{t(s.status as UiKey)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="mb-2 font-semibold">{t('suggested_next')}</h2>
            <Link to={nextLink} className="flex items-center justify-between gap-2 rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm font-medium text-brand-800 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-200">
              {tr(nextLabel)} <ArrowRight size={16} />
            </Link>
            {revise.length > 0 && (
              <div className="mt-3">
                <div className="label mb-1 flex items-center gap-1 !text-amber-600">
                  <TriangleAlert size={13} /> {t('needs_revision')}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {revise.map(({ m }) => (
                    <Link key={m.id} to={`/learn/${m.slug}`} className="chip border-amber-300 text-amber-800 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300">
                      M{m.id} · {tr(m.title)}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <Link to="/lab" className="rounded-lg border border-stone-200 p-2 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800">
                <TerminalSquare className="mx-auto mb-1 text-brand-600" size={18} />
                {t('nav_lab')}
              </Link>
              <Link to="/practice" className="rounded-lg border border-stone-200 p-2 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800">
                <Dumbbell className="mx-auto mb-1 text-brand-600" size={18} />
                {t('nav_practice')}
              </Link>
              <Link to="/exam" className="rounded-lg border border-stone-200 p-2 hover:bg-stone-50 dark:border-stone-700 dark:hover:bg-stone-800">
                <ClipboardCheck className="mx-auto mb-1 text-brand-600" size={18} />
                {t('nav_exam')}
              </Link>
            </div>
          </div>
          <div className="card p-5">
            <h2 className="mb-2 font-semibold">{t('recent_mistakes')}</h2>
            {p.mistakes.length === 0 ? (
              <p className="text-sm text-stone-500">{t('mistake_log_empty')}</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {p.mistakes.slice(0, 6).map((m, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 chip shrink-0 border-stone-300 font-mono text-[10px] text-stone-500 dark:border-stone-700">M{m.module}</span>
                    {m.exId ? (
                      <Link to={`/practice/${m.exId}`} className="hover:underline">
                        {m.label}
                        {m.code ? <span className="ml-1 font-mono text-xs text-stone-400">[{m.code}]</span> : null}
                      </Link>
                    ) : (
                      <span>{m.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {p.mistakes.length > 0 && (
              <Link to="/revision" className="mt-2 inline-flex items-center gap-1 text-sm text-brand-700 hover:underline dark:text-brand-300">
                <CheckCircle2 size={14} /> {t('nav_revision')} →
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

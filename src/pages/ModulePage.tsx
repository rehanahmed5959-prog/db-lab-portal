import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Dumbbell, GraduationCap, ListChecks } from 'lucide-react'
import { MODULES } from '../data/modules'
import { useLang, type UiKey } from '../lib/i18n'
import { moduleStats, useProgress } from '../lib/progress'
import { Tx } from '../components/Prose'
import LessonBlocks, { MCQ } from '../components/LessonBlocks'
import ExerciseRunner, { LEVEL_CLS } from '../components/ExerciseRunner'
import { STATUS_CLS } from './Dashboard'
import type { Module } from '../data/types'

function Quiz({ m }: { m: Module }) {
  const { t, tr } = useLang()
  const { recordQuiz, recordMistake, p } = useProgress()
  const [answers, setAnswers] = useState<Record<number, boolean>>({})
  const [round, setRound] = useState(0)
  const done = Object.keys(answers).length === m.quiz.length
  const correct = Object.values(answers).filter(Boolean).length
  const pct = Math.round((correct / m.quiz.length) * 100)
  useEffect(() => {
    if (done) recordQuiz(m.id, pct)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])
  return (
    <div className="space-y-4">
      <div className="card p-4 text-sm">
        <div className="font-semibold">{t('quiz')}</div>
        <p className="text-stone-600 dark:text-stone-400">{t('quiz_pass')}</p>
        {p.quizzes[m.id] && (
          <p className="mt-1 text-stone-500">
            Best: {p.quizzes[m.id].best}% · {p.quizzes[m.id].attempts}×
          </p>
        )}
      </div>
      {m.quiz.map((q, i) => (
        <div key={`${round}-${i}`} className="card p-4">
          <div className="label mb-1">
            {t('question')} {i + 1}/{m.quiz.length}
          </div>
          <MCQ
            q={q}
            onAnswer={(c) => {
              setAnswers((a) => (i in a ? a : { ...a, [i]: c }))
              if (!c) recordMistake({ module: m.id, label: 'Assessment: ' + q.q.en.slice(0, 70) })
            }}
          />
        </div>
      ))}
      {done && (
        <div className={'card p-5 ' + (pct >= 70 ? 'border-emerald-400' : 'border-amber-400')}>
          <div className="text-lg font-semibold">
            {t('score')}: {correct}/{m.quiz.length} ({pct}%)
          </div>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            {pct >= 70
              ? tr({ en: 'Passed. Your first answer to each question counts.', ur: 'Pass. Har sawal ka pehla jawab count hota hai.' })
              : tr({ en: 'Below 70%. Re-read the lessons for the questions you missed, then try again.', ur: '70% se kam. Jo sawal ghalat hue un ke lessons dobara parhein, phir koshish karein.' })}
          </p>
          <button className="btn mt-3" onClick={() => { setAnswers({}); setRound((r) => r + 1) }}>
            {t('retry')}
          </button>
        </div>
      )}
    </div>
  )
}

export default function ModulePage() {
  const { slug, lessonId } = useParams()
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const { t, tr } = useLang()
  const { p, openLesson, completeLesson, setLast } = useProgress()
  const m = MODULES.find((x) => x.slug === slug)
  const tab = sp.get('tab') ?? 'lessons'
  const lesson = m ? (m.lessons.find((l) => l.id === lessonId) ?? (tab === 'lessons' ? m.lessons[0] : undefined)) : undefined
  const [exIdx, setExIdx] = useState(0)
  const [checks, setChecks] = useState<Record<number, boolean>>({})

  const checkCount = useMemo(() => lesson?.blocks.filter((b) => b.t === 'check').length ?? 0, [lesson])

  useEffect(() => {
    setChecks({})
    if (lesson && m) {
      openLesson(lesson.id)
      setLast(`/learn/${m.slug}/${lesson.id}`, `M${m.id} · ${lesson.title.en}`)
      if (checkCount === 0) completeLesson(lesson.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id])

  useEffect(() => {
    if (lesson && checkCount > 0 && Object.values(checks).filter(Boolean).length === checkCount) completeLesson(lesson.id)
  }, [checks, checkCount, lesson, completeLesson])

  if (!m) return <div>Module not found. <Link to="/learn">Back</Link></div>
  const s = moduleStats(m, p)
  const li = lesson ? m.lessons.indexOf(lesson) : -1
  const setTab = (tb: string) => {
    if (tb === 'lessons') nav(`/learn/${m.slug}`)
    else setSp({ tab: tb })
  }

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <Link to="/learn" className="inline-flex items-center gap-1 text-sm text-stone-500 hover:text-brand-700">
          <ArrowLeft size={14} /> {t('nav_learn')}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-semibold text-brand-700 dark:text-brand-300">MODULE {String(m.id).padStart(2, '0')}</span>
          <span className={'chip ' + STATUS_CLS[s.status]}>{t(s.status as UiKey)}</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          <Tx v={m.title} md={false} />
        </h1>
        <div className="flex flex-wrap gap-1 border-b border-stone-200 dark:border-stone-700" role="tablist">
          {[
            ['lessons', t('lessons'), ListChecks, `${s.lessonsDone}/${s.lessonsTotal}`],
            ['practice', t('practice'), Dumbbell, `${s.exSolved}/${s.exTotal}`],
            ['quiz', t('quiz'), GraduationCap, s.quizBest != null ? `${s.quizBest}%` : ''],
          ].map(([k, label, Icon, badge]) => {
            const I = Icon as typeof ListChecks
            return (
              <button
                key={k as string}
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k as string)}
                className={'-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium ' + (tab === k ? 'border-brand-600 text-brand-700 dark:text-brand-300' : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200')}
              >
                <I size={15} /> {label as string} <span className="text-xs text-stone-400">{badge as string}</span>
              </button>
            )
          })}
        </div>
      </header>

      {tab === 'lessons' && lesson && (
        <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
          <nav className="lg:sticky lg:top-4 lg:self-start" aria-label={t('lessons')}>
            <ol className="space-y-0.5">
              {m.lessons.map((l, i) => (
                <li key={l.id}>
                  <Link
                    to={`/learn/${m.slug}/${l.id}`}
                    className={'flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-sm ' + (l.id === lesson.id ? 'bg-brand-50 font-medium text-brand-800 dark:bg-brand-900/30 dark:text-brand-200' : 'text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800')}
                  >
                    {p.lessonsDone[l.id] ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={15} className="mt-0.5 shrink-0 text-stone-300" />}
                    <span>
                      {i + 1}. {tr(l.title)}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <article className="min-w-0">
            {li === 0 && (
              <div className="mb-5 rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-700 dark:bg-stone-900/50">
                <div className="mb-2 text-sm text-stone-700 dark:text-stone-300">
                  <Tx v={m.summary} />
                </div>
                <div className="label mb-1">{t('prerequisites')}</div>
                <Tx v={m.prerequisites} className="text-sm" />
              </div>
            )}
            <div className="mb-3 flex items-center gap-2">
              <span className="font-mono text-xs text-stone-400">
                {t('lesson')} {li + 1}/{m.lessons.length}
              </span>
              {p.lessonsDone[lesson.id] && (
                <span className="chip border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 size={12} /> {t('lesson_complete')}
                </span>
              )}
            </div>
            <h2 className="mb-3 text-xl font-semibold">
              <Tx v={lesson.title} md={false} />
            </h2>
            <LessonBlocks key={lesson.id} blocks={lesson.blocks} ds={m.dataset} onCheck={(i, c) => setChecks((x) => ({ ...x, [i]: x[i] || c }))} />
            {checkCount > 0 && !p.lessonsDone[lesson.id] && <p className="mt-4 text-sm text-stone-500">{t('mark_lesson_hint')}</p>}
            <div className="mt-8 flex flex-wrap justify-between gap-2 border-t border-stone-200 pt-4 dark:border-stone-700">
              {li > 0 ? (
                <Link className="btn" to={`/learn/${m.slug}/${m.lessons[li - 1].id}`}>
                  <ArrowLeft size={14} /> {t('prev_lesson')}
                </Link>
              ) : (
                <span />
              )}
              {li < m.lessons.length - 1 ? (
                <Link className="btn btn-primary" to={`/learn/${m.slug}/${m.lessons[li + 1].id}`}>
                  {t('next_lesson')} <ArrowRight size={14} />
                </Link>
              ) : (
                <button className="btn btn-primary" onClick={() => setTab('practice')}>
                  {t('practice_module')} <ArrowRight size={14} />
                </button>
              )}
            </div>
          </article>
        </div>
      )}

      {tab === 'practice' && (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <nav className="space-y-0.5 lg:sticky lg:top-4 lg:self-start">
            {m.exercises.map((e, i) => (
              <button
                key={e.id}
                onClick={() => setExIdx(i)}
                className={'flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm ' + (i === exIdx ? 'bg-brand-50 font-medium text-brand-800 dark:bg-brand-900/30 dark:text-brand-200' : 'text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800')}
              >
                {p.exercises[e.id]?.solved ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" /> : p.exercises[e.id] ? <Circle size={15} className="mt-0.5 shrink-0 text-rose-400" /> : <Circle size={15} className="mt-0.5 shrink-0 text-stone-300" />}
                <span className="flex-1">{tr(e.title)}</span>
                <span className={'chip shrink-0 !px-1.5 text-[10px] ' + LEVEL_CLS[e.level]}>L{e.level}</span>
              </button>
            ))}
          </nav>
          <div className="min-w-0">
            <ExerciseRunner ex={m.exercises[exIdx]} />
            <div className="mt-6 flex justify-between border-t border-stone-200 pt-4 dark:border-stone-700">
              <button className="btn" disabled={exIdx === 0} onClick={() => setExIdx((i) => i - 1)}>
                <ArrowLeft size={14} /> {t('prev_lesson')}
              </button>
              {exIdx < m.exercises.length - 1 ? (
                <button className="btn btn-primary" onClick={() => setExIdx((i) => i + 1)}>
                  {t('next_lesson').split(' ')[0]} <ArrowRight size={14} />
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => setTab('quiz')}>
                  {t('take_quiz')} <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'quiz' && <Quiz m={m} />}
    </div>
  )
}

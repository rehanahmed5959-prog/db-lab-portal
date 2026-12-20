import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Module } from '../data/types'

export interface ExerciseRecord {
  attempts: number
  passes: number
  fails: number
  solved: boolean
  lastSql?: string
  lastTs: number
}
export interface Mistake {
  ts: number
  module: number
  code?: string
  label: string
  exId?: string
}
export interface ExamRecord {
  ts: number
  score: number
  total: number
  minutes: number
  byModule: Record<number, { correct: number; total: number }>
}
export interface ProgressState {
  lessonsOpened: Record<string, number>
  lessonsDone: Record<string, number>
  exercises: Record<string, ExerciseRecord>
  quizzes: Record<number, { best: number; attempts: number; last: number }>
  mistakes: Mistake[]
  exams: ExamRecord[]
  last?: { path: string; label: string }
  examDate: string
}

const KEY = 'dblab.progress.v1'

function defaultExamDate() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(9, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T09:00`
}

function load(): ProgressState {
  const empty: ProgressState = { lessonsOpened: {}, lessonsDone: {}, exercises: {}, quizzes: {}, mistakes: [], exams: [], examDate: defaultExamDate() }
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty
    return { ...empty, ...JSON.parse(raw) }
  } catch {
    return empty
  }
}

export type ModuleStatus = 'not_started' | 'in_progress' | 'needs_revision' | 'mastered'

export interface ModuleStats {
  status: ModuleStatus
  lessonsDone: number
  lessonsTotal: number
  exSolved: number
  exTotal: number
  exAttempts: number
  exFails: number
  quizBest?: number
  examPct?: number
  /** 0..1 evidence-based progress */
  pct: number
}

interface Ctx {
  p: ProgressState
  openLesson: (id: string) => void
  completeLesson: (id: string) => void
  recordExercise: (id: string, module: number, pass: boolean, sql: string, mistake?: { code?: string; label: string }) => void
  recordQuiz: (module: number, pct: number) => void
  recordMistake: (m: Omit<Mistake, 'ts'>) => void
  recordExam: (e: ExamRecord) => void
  setLast: (path: string, label: string) => void
  setExamDate: (iso: string) => void
  reset: () => void
}

const PCtx = createContext<Ctx>(null as unknown as Ctx)

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<ProgressState>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(p))
  }, [p])

  const openLesson = useCallback((id: string) => setP((s) => (s.lessonsOpened[id] ? s : { ...s, lessonsOpened: { ...s.lessonsOpened, [id]: Date.now() } })), [])
  const completeLesson = useCallback((id: string) => setP((s) => (s.lessonsDone[id] ? s : { ...s, lessonsDone: { ...s.lessonsDone, [id]: Date.now() } })), [])
  const recordMistake = useCallback((m: Omit<Mistake, 'ts'>) => setP((s) => ({ ...s, mistakes: [{ ...m, ts: Date.now() }, ...s.mistakes].slice(0, 80) })), [])
  const recordExercise = useCallback(
    (id: string, module: number, pass: boolean, sql: string, mistake?: { code?: string; label: string }) =>
      setP((s) => {
        const prev = s.exercises[id] ?? { attempts: 0, passes: 0, fails: 0, solved: false, lastTs: 0 }
        const rec: ExerciseRecord = {
          attempts: prev.attempts + 1,
          passes: prev.passes + (pass ? 1 : 0),
          fails: prev.fails + (pass ? 0 : 1),
          solved: prev.solved || pass,
          lastSql: sql,
          lastTs: Date.now(),
        }
        const mistakes = !pass && mistake ? [{ ts: Date.now(), module, exId: id, ...mistake }, ...s.mistakes].slice(0, 80) : s.mistakes
        return { ...s, exercises: { ...s.exercises, [id]: rec }, mistakes }
      }),
    [],
  )
  const recordQuiz = useCallback(
    (module: number, pct: number) =>
      setP((s) => {
        const prev = s.quizzes[module]
        return { ...s, quizzes: { ...s.quizzes, [module]: { best: Math.max(prev?.best ?? 0, pct), attempts: (prev?.attempts ?? 0) + 1, last: pct } } }
      }),
    [],
  )
  const recordExam = useCallback((e: ExamRecord) => setP((s) => ({ ...s, exams: [e, ...s.exams].slice(0, 30) })), [])
  const setLast = useCallback((path: string, label: string) => setP((s) => (s.last?.path === path ? s : { ...s, last: { path, label } })), [])
  const setExamDate = useCallback((iso: string) => setP((s) => ({ ...s, examDate: iso })), [])
  const reset = useCallback(() => setP({ lessonsOpened: {}, lessonsDone: {}, exercises: {}, quizzes: {}, mistakes: [], exams: [], examDate: defaultExamDate() }), [])

  const value = useMemo(
    () => ({ p, openLesson, completeLesson, recordExercise, recordQuiz, recordMistake, recordExam, setLast, setExamDate, reset }),
    [p, openLesson, completeLesson, recordExercise, recordQuiz, recordMistake, recordExam, setLast, setExamDate, reset],
  )
  return <PCtx.Provider value={value}>{children}</PCtx.Provider>
}

export const useProgress = () => useContext(PCtx)

/** Evidence-based module status. Opening lessons alone never counts as mastery. */
export function moduleStats(m: Module, p: ProgressState): ModuleStats {
  const lessonsTotal = m.lessons.length
  const lessonsDone = m.lessons.filter((l) => p.lessonsDone[l.id]).length
  const exTotal = m.exercises.length
  let exSolved = 0
  let exAttempts = 0
  let exFails = 0
  for (const e of m.exercises) {
    const r = p.exercises[e.id]
    if (!r) continue
    exAttempts += r.attempts
    exFails += r.fails
    if (r.solved) exSolved++
  }
  const quizBest = p.quizzes[m.id]?.best
  let examCorrect = 0
  let examTotal = 0
  for (const ex of p.exams.slice(0, 3)) {
    const b = ex.byModule[m.id]
    if (b) {
      examCorrect += b.correct
      examTotal += b.total
    }
  }
  const examPct = examTotal ? examCorrect / examTotal : undefined
  const started = lessonsDone > 0 || exAttempts > 0 || quizBest != null || m.lessons.some((l) => p.lessonsOpened[l.id])
  const failRatio = exAttempts ? exFails / exAttempts : 0
  const mastered = (quizBest ?? 0) >= 70 && exSolved >= Math.ceil(exTotal / 2) && (examPct == null || examPct >= 0.5)
  const weak = (exAttempts >= 3 && failRatio > 0.5 && exSolved < exTotal) || (quizBest != null && quizBest < 70) || (examPct != null && examPct < 0.5)
  const status: ModuleStatus = mastered ? 'mastered' : weak ? 'needs_revision' : started ? 'in_progress' : 'not_started'
  const pct = (lessonsDone / Math.max(1, lessonsTotal)) * 0.35 + (exSolved / Math.max(1, exTotal)) * 0.4 + Math.min(1, (quizBest ?? 0) / 100) * 0.25
  return { status, lessonsDone, lessonsTotal, exSolved, exTotal, exAttempts, exFails, quizBest, examPct, pct }
}

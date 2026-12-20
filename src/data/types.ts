import type { DatasetId } from './datasets'

/** Bilingual text. `ur` is Roman Urdu. If ur is missing the UI says so instead of faking a translation. */
export interface T {
  en: string
  ur?: string
}

export type Level = 1 | 2 | 3 | 4 | 5 // beginner, easy, intermediate, challenging, exam-level

export type ExerciseType = 'write' | 'fix' | 'complete' | 'predict' | 'explain' | 'build'

export type VerifyStep = { sql: string } | { probe: string }

export interface Exercise {
  id: string
  module: number
  level: Level
  type: ExerciseType
  dataset: DatasetId
  title: T
  prompt: T
  /** pre-filled editor text (broken query for 'fix', query with ___ blanks for 'complete') */
  starter?: string
  hint: T
  solution: string
  explanation: T
  /** row order matters (the task asks for a specific ORDER BY) */
  ordered?: boolean
  /** column names (aliases) must match the solution's, case-insensitively */
  names?: boolean
  /**
   * For DDL / DML tasks: after running the student's SQL (and separately the solution),
   * these queries/probes are run on both databases and their outputs compared.
   * Without verify, the last result set of each script is compared.
   */
  verify?: VerifyStep[]
  /** MCQ options for predict/explain types */
  options?: T[]
  answer?: number
  /** tables relevant to this task (shown to the student) */
  tables?: string[]
}

export interface QuizQ {
  q: T
  options: T[]
  answer: number
  why: T
  /** optional SQL shown with the question */
  sql?: string
}

export type Block =
  | { t: 'text'; v: T }
  | { t: 'note'; kind: 'tip' | 'warn' | 'exam' | 'supp' | 'instructor'; v: T }
  | { t: 'syntax'; sql: string; parts: { code: string; v: T }[] }
  | {
      t: 'example'
      title: T
      problem: T
      sql: string
      lines: { code: string; v: T }[]
      why: T
      dataset?: DatasetId
      /** run inside a throw-away copy (always true; DML examples never touch the lab DB) */
    }
  | { t: 'mistake'; wrong: string; right: string; v: T }
  | { t: 'visual'; kind: VisualKind; props?: Record<string, unknown> }
  | { t: 'table'; caption: T; columns: string[]; rows: (string | number | null)[][] }
  | { t: 'check'; q: QuizQ }

export type VisualKind =
  | 'exec-order'
  | 'venn'
  | 'grouping'
  | 'where-vs-having'
  | 'subquery-flow'
  | 'fk-delete'
  | 'null-logic'
  | 'tx-timeline'
  | 'index-book'
  | 'view-layer'
  | 'relationship'
  | 'join-rows'

export interface Lesson {
  id: string
  title: T
  blocks: Block[]
}

export interface Module {
  id: number
  slug: string
  title: T
  summary: T
  prerequisites: T
  dataset: DatasetId
  lessons: Lesson[]
  exercises: Exercise[]
  quiz: QuizQ[]
}

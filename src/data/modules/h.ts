import type { Block, Exercise, QuizQ, T } from '../types'

/** compact constructors for lesson content */
export const b = (en: string, ur: string): T => ({ en, ur })
export const text = (en: string, ur: string): Block => ({ t: 'text', v: { en, ur } })
export const note = (kind: 'tip' | 'warn' | 'exam' | 'supp' | 'instructor', en: string, ur: string): Block => ({ t: 'note', kind, v: { en, ur } })
export const visual = (kind: Extract<Block, { t: 'visual' }>['kind'], props?: Record<string, unknown>): Block => ({ t: 'visual', kind, props })
export const syntax = (sql: string, parts: [string, string, string][]): Block => ({ t: 'syntax', sql, parts: parts.map(([code, en, ur]) => ({ code, v: { en, ur } })) })
export const mistake = (wrong: string, right: string, en: string, ur: string): Block => ({ t: 'mistake', wrong, right, v: { en, ur } })
export const example = (o: { title: T; problem: T; sql: string; lines: [string, string, string][]; why: T; dataset?: Extract<Block, { t: 'example' }>['dataset'] }): Block => ({
  t: 'example',
  title: o.title,
  problem: o.problem,
  sql: o.sql,
  lines: o.lines.map(([code, en, ur]) => ({ code, v: { en, ur } })),
  why: o.why,
  dataset: o.dataset,
})
export const table = (caption: T, columns: string[], rows: (string | number | null)[][]): Block => ({ t: 'table', caption, columns, rows })
export const q = (question: T, options: T[], answer: number, why: T, sql?: string): QuizQ => ({ q: question, options, answer, why, sql })
export const check = (question: T, options: T[], answer: number, why: T, sql?: string): Block => ({ t: 'check', q: q(question, options, answer, why, sql) })
export const ex = (e: Exercise): Exercise => e

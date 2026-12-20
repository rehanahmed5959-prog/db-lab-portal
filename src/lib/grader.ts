import type { PGlite } from '@electric-sql/pglite'
import { freshDb, runScript, type Cell, type ScriptResult, type StmtResult } from './db'
import type { Exercise, VerifyStep } from '../data/types'

export interface ResultSet {
  columns: string[]
  rows: Cell[][]
}

export type GradeReason =
  | 'correct'
  | 'error'
  | 'no-result'
  | 'columns'
  | 'rowcount'
  | 'values'
  | 'order'
  | 'state'
  | 'empty'
  | 'names'
  | 'opentx'

export interface GradeResult {
  pass: boolean
  reason: GradeReason
  student?: ScriptResult
  studentSet?: ResultSet
  expectedSet?: ResultSet
  /** for verify-based checks, which step differed */
  failedStep?: number
  details?: { expectedRows?: number; gotRows?: number; expectedCols?: number; gotCols?: number }
}

function lastSet(r: ScriptResult): ResultSet | undefined {
  for (let i = r.results.length - 1; i >= 0; i--) {
    const x = r.results[i]
    if (x.ok && x.fields.length > 0) return { columns: x.fields.map((f) => f.name), rows: x.rows }
  }
  return undefined
}

export function normValue(v: Cell): string {
  if (v === null) return '∅'
  if (typeof v === 'boolean') return v ? 't' : 'f'
  if (typeof v === 'number') return fmtNum(v)
  const s = String(v).replace(/\s+$/, '')
  if (/^-?\d+(\.\d+)?$/.test(s)) return fmtNum(Number(s))
  return s
}
function fmtNum(n: number): string {
  const r = Math.round(n * 100) / 100
  return Object.is(r, -0) ? '0' : String(r)
}

const rowKey = (r: Cell[]) => r.map(normValue).join('\u0001')

export function compareSets(expected: ResultSet, got: ResultSet, ordered: boolean): GradeReason {
  if (expected.columns.length !== got.columns.length) return 'columns'
  if (expected.rows.length !== got.rows.length) return 'rowcount'
  const e = expected.rows.map(rowKey)
  const g = got.rows.map(rowKey)
  const es = [...e].sort()
  const gs = [...g].sort()
  for (let i = 0; i < es.length; i++) if (es[i] !== gs[i]) return 'values'
  if (ordered) for (let i = 0; i < e.length; i++) if (e[i] !== g[i]) return 'order'
  return 'correct'
}

async function runVerify(db: PGlite, steps: VerifyStep[]): Promise<string[]> {
  const out: string[] = []
  for (const s of steps) {
    if ('sql' in s) {
      const r = await runScript(db, s.sql)
      const last = r.results[r.results.length - 1]
      if (!last || !last.ok) out.push('ERR:' + (last?.error?.code ?? '?'))
      else out.push(last.rows.map(rowKey).sort().join('\n'))
    } else {
      // A probe tries a statement (e.g. an INSERT that a constraint should reject) and records only
      // whether it succeeded. It always runs inside a transaction that is rolled back afterwards,
      // so a probe never changes the state that later steps check.
      await db.query('BEGIN')
      const r = await runScript(db, s.probe)
      const last = r.results[r.results.length - 1]
      out.push(last?.ok ? 'OK' : 'ERR:' + (last?.error?.code ?? '?'))
      try { await db.query('ROLLBACK') } catch { /* ignore */ }
    }
  }
  return out
}

const solutionCache = new Map<string, { set?: ResultSet; verify?: string[] }>()

async function solutionOutput(ex: Exercise) {
  const hit = solutionCache.get(ex.id)
  if (hit) return hit
  const db = await freshDb(ex.dataset)
  try {
    const r = await runScript(db, ex.solution)
    const failed = r.results.find((x) => !x.ok)
    if (failed) throw new Error(`Solution for ${ex.id} failed: ${failed.error?.message}`)
    const out = ex.verify ? { verify: await runVerify(db, ex.verify) } : { set: lastSet(r) }
    solutionCache.set(ex.id, out)
    return out
  } finally {
    await db.close()
  }
}

export async function expectedOutput(ex: Exercise): Promise<ResultSet | undefined> {
  return (await solutionOutput(ex)).set
}

/** Grades a student's SQL by executing it in an isolated copy of the dataset and comparing results with the model solution. */
export async function grade(ex: Exercise, sql: string): Promise<GradeResult> {
  if (!sql.trim()) return { pass: false, reason: 'empty' }
  const expected = await solutionOutput(ex)
  const db = await freshDb(ex.dataset)
  try {
    const student = await runScript(db, sql)
    const failed = student.results.find((x: StmtResult) => !x.ok)
    if (failed) return { pass: false, reason: 'error', student }
    if (student.results.length === 0) return { pass: false, reason: 'empty', student }
    if (ex.verify) {
      // uncommitted work would be lost when the session ends, so it does not count as done
      if (db.isInTransaction()) return { pass: false, reason: 'opentx', student, studentSet: lastSet(student) }
      const got = await runVerify(db, ex.verify)
      const exp = expected.verify ?? []
      for (let i = 0; i < exp.length; i++) {
        if (exp[i] !== got[i]) return { pass: false, reason: 'state', student, failedStep: i, studentSet: lastSet(student) }
      }
      return { pass: true, reason: 'correct', student, studentSet: lastSet(student) }
    }
    const got = lastSet(student)
    if (!got) return { pass: false, reason: 'no-result', student }
    const exp = expected.set!
    let reason = compareSets(exp, got, !!ex.ordered)
    if (reason === 'correct' && ex.names && exp.columns.map((c) => c.toLowerCase()).join('|') !== got.columns.map((c) => c.toLowerCase()).join('|')) reason = 'names'
    return {
      pass: reason === 'correct',
      reason,
      student,
      studentSet: got,
      expectedSet: exp,
      details: { expectedRows: exp.rows.length, gotRows: got.rows.length, expectedCols: exp.columns.length, gotCols: got.columns.length },
    }
  } finally {
    await db.close()
  }
}

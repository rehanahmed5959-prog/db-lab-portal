import type { Exercise } from '../data/types'
import type { DatasetId } from '../data/datasets'
import { freshDb, introspect, type TableInfo } from './db'

const isMcq = (ex: Exercise) => ex.type === 'predict' || ex.type === 'explain'

/**
 * Existing tables a question works with. Uses the exercise's own `tables` list; for questions without one
 * (multiple-choice), the tables named in the query shown to the student. Only names that really exist in the
 * dataset are returned, so the panel never shows a table that is not in the exam database.
 */
export function relevantTables(ex: Exercise, existing: string[]): string[] {
  const listed = ex.tables?.length ? ex.tables : found(`${ex.starter ?? ''}\n${ex.solution}`, existing)
  return existing.filter((t) => listed.includes(t))
}

function found(sql: string, names: string[]): string[] {
  const s = sql.toLowerCase()
  return names.filter((n) => new RegExp(`\\b${n}\\b`).test(s))
}

/** Tables / views the student is asked to create (named in the task, so showing them gives nothing away). */
export function createdObjects(ex: Exercise): { kind: 'table' | 'view'; name: string }[] {
  if (isMcq(ex)) return []
  const out: { kind: 'table' | 'view'; name: string }[] = []
  for (const m of ex.solution.matchAll(/create\s+(?:or\s+replace\s+)?(?:materialized\s+)?(table|view)\s+(?:if\s+not\s+exists\s+)?([a-z_][a-z0-9_]*)/gi)) {
    const name = m[2].toLowerCase()
    if (!out.some((o) => o.name === name)) out.push({ kind: m[1].toLowerCase() as 'table' | 'view', name })
  }
  return out
}

export interface Relationship {
  from: string
  fromCol: string
  to: string
  toCol: string
  onDelete: string
}

export function relationships(schema: TableInfo[], tables: string[]): Relationship[] {
  return schema
    .filter((t) => tables.includes(t.name))
    .flatMap((t) => t.columns.filter((c) => c.fk).map((c) => ({ from: t.name, fromCol: c.name, to: c.fk!.table, toCol: c.fk!.column, onDelete: c.fk!.onDelete })))
}

const cache = new Map<DatasetId, Promise<TableInfo[]>>()

/** The schema of the dataset exactly as it is loaded for the exam (read from a fresh copy, then closed). */
export function datasetSchema(ds: DatasetId): Promise<TableInfo[]> {
  let p = cache.get(ds)
  if (!p) {
    p = (async () => {
      const db = await freshDb(ds)
      try {
        return await introspect(db)
      } finally {
        db.close().catch(() => {})
      }
    })()
    p.catch(() => cache.delete(ds))
    cache.set(ds, p)
  }
  return p
}

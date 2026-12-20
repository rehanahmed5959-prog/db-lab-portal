import { PGlite } from '@electric-sql/pglite'
import { splitSql } from './splitSql'
import { DATASETS, type DatasetId } from '../data/datasets'

export type Cell = string | number | boolean | null

export interface DbErrorInfo {
  code?: string
  message: string
  detail?: string
  hint?: string
  /** 0-based offset into the FULL script (not only the statement), when PostgreSQL reported one */
  position?: number
}

export interface StmtResult {
  stmt: string
  start: number
  ok: boolean
  command?: string
  fields: { name: string; typeId: number }[]
  rows: Cell[][]
  affectedRows?: number
  ms: number
  error?: DbErrorInfo
}

export interface ScriptResult {
  results: StmtResult[]
  /** statements that were not executed because an earlier statement failed */
  skipped: number
  totalMs: number
  inTransaction: boolean
}

// Return dates, timestamps, numerics and intervals exactly as PostgreSQL prints them.
const raw = (v: string) => v
const PARSERS: Record<number, (v: string) => unknown> = {
  1082: raw, 1083: raw, 1114: raw, 1184: raw, 1186: raw, 1700: raw, 20: (v: string) => {
    const n = Number(v)
    return Number.isSafeInteger(n) ? n : v
  },
}

const templates = new Map<DatasetId, Promise<PGlite>>()

/** Builds (once) a template database containing the dataset; later sessions are cheap clones. */
export function getTemplate(ds: DatasetId): Promise<PGlite> {
  let p = templates.get(ds)
  if (!p) {
    p = (async () => {
      const db = new PGlite()
      await db.waitReady
      await db.exec(DATASETS[ds].seed)
      await db.exec('ANALYZE;')
      return db
    })()
    p.catch(() => templates.delete(ds))
    templates.set(ds, p)
  }
  return p
}

/** A brand-new, isolated copy of the dataset. Caller must close() it when done. */
export async function freshDb(ds: DatasetId): Promise<PGlite> {
  const t = await getTemplate(ds)
  return (await t.clone()) as PGlite
}

function toErr(e: unknown, stmtStart: number): DbErrorInfo {
  const any = e as { code?: string; message?: string; detail?: string; hint?: string; position?: string | number }
  const pos = any.position != null ? Number(any.position) : undefined
  return {
    code: any.code,
    message: any.message ?? String(e),
    detail: any.detail,
    hint: any.hint,
    position: pos != null && !Number.isNaN(pos) ? stmtStart + pos - 1 : undefined,
  }
}

/**
 * Executes every statement of a script, one by one, exactly as written.
 * Stops at the first error (like psql with ON_ERROR_STOP) and reports how many statements were skipped.
 */
export async function runScript(db: PGlite, sql: string, offset = 0): Promise<ScriptResult> {
  const stmts = splitSql(sql)
  const results: StmtResult[] = []
  const t0 = performance.now()
  let skipped = 0
  for (let i = 0; i < stmts.length; i++) {
    const s = stmts[i]
    const ts = performance.now()
    try {
      const r = await db.query<Cell[]>(s.text, [], { rowMode: 'array', parsers: PARSERS })
      results.push({
        stmt: s.text,
        start: s.start + offset,
        ok: true,
        command: (r as unknown as { command?: string }).command,
        fields: r.fields.map((f) => ({ name: f.name, typeId: f.dataTypeID })),
        rows: r.rows.map((row) => row.map(normCell)),
        affectedRows: r.affectedRows,
        ms: performance.now() - ts,
      })
    } catch (e) {
      results.push({
        stmt: s.text,
        start: s.start + offset,
        ok: false,
        fields: [],
        rows: [],
        ms: performance.now() - ts,
        error: toErr(e, s.start + offset),
      })
      skipped = stmts.length - i - 1
      break
    }
  }
  return { results, skipped, totalMs: performance.now() - t0, inTransaction: safeInTx(db) }
}

function safeInTx(db: PGlite): boolean {
  try {
    return db.isInTransaction()
  } catch {
    return false
  }
}

function normCell(v: unknown): Cell {
  if (v === null || v === undefined) return null
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v
  if (v instanceof Date) return v.toISOString()
  if (typeof v === 'bigint') return v.toString()
  if (Array.isArray(v)) return '{' + v.map((x) => (x === null ? 'NULL' : String(x))).join(',') + '}'
  if (v instanceof Uint8Array) return '\\x' + Array.from(v).map((b) => b.toString(16).padStart(2, '0')).join('')
  return JSON.stringify(v)
}

// ---------- Schema introspection (for the explorer and ER diagram) ----------

export interface ColumnInfo {
  name: string
  type: string
  nullable: boolean
  default: string | null
  pk: boolean
  fk?: { table: string; column: string; onDelete: string }
  unique: boolean
}
export interface TableInfo {
  name: string
  kind: 'table' | 'view'
  columns: ColumnInfo[]
  rowCount?: number
  checks: string[]
  viewDef?: string
}

export async function introspect(db: PGlite): Promise<TableInfo[]> {
  const q = async (sql: string) => (await db.query<Record<string, unknown>>(sql)).rows
  const rels = await q(`SELECT c.relname AS name, c.relkind AS kind, c.oid::int AS oid
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind IN ('r','v') ORDER BY c.relkind, c.relname`)
  const cols = await q(`SELECT c.relname AS tbl, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type,
      NOT a.attnotnull AS nullable, pg_get_expr(d.adbin, d.adrelid) AS def, a.attnum AS num
    FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid JOIN pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
    WHERE n.nspname = 'public' AND a.attnum > 0 AND NOT a.attisdropped AND c.relkind IN ('r','v')
    ORDER BY c.relname, a.attnum`)
  const cons = await q(`SELECT c.relname AS tbl, k.contype AS type, k.conkey AS cols, f.relname AS ftbl, k.confkey AS fcols,
      k.confdeltype AS deltype, pg_get_constraintdef(k.oid) AS def
    FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_class f ON f.oid = k.confrelid
    WHERE n.nspname = 'public'`)
  const views = await q(`SELECT viewname AS name, definition FROM pg_views WHERE schemaname = 'public'`)
  const delMap: Record<string, string> = { a: 'NO ACTION', r: 'RESTRICT', c: 'CASCADE', n: 'SET NULL', d: 'SET DEFAULT' }
  const out: TableInfo[] = []
  for (const r of rels) {
    const name = r.name as string
    const myCols = cols.filter((c) => c.tbl === name)
    const myCons = cons.filter((c) => c.tbl === name)
    const pkNums = new Set<number>(myCons.filter((c) => c.type === 'p').flatMap((c) => c.cols as number[]))
    const uqNums = new Set<number>(myCons.filter((c) => c.type === 'u' && (c.cols as number[]).length === 1).flatMap((c) => c.cols as number[]))
    const fks = myCons.filter((c) => c.type === 'f')
    const info: TableInfo = {
      name,
      kind: r.kind === 'v' ? 'view' : 'table',
      checks: myCons.filter((c) => c.type === 'c' || (c.type === 'u' && (c.cols as number[]).length > 1)).map((c) => c.def as string),
      viewDef: views.find((v) => v.name === name)?.definition as string | undefined,
      columns: myCols.map((c) => {
        const num = Number(c.num)
        const fk = fks.find((f) => (f.cols as number[]).length === 1 && (f.cols as number[])[0] === num)
        let fkInfo: ColumnInfo['fk']
        if (fk) {
          const ftbl = fk.ftbl as string
          const fcolNum = (fk.fcols as number[])[0]
          const fcol = cols.find((x) => x.tbl === ftbl && Number(x.num) === fcolNum)?.col as string
          fkInfo = { table: ftbl, column: fcol, onDelete: delMap[fk.deltype as string] ?? 'NO ACTION' }
        }
        return {
          name: c.col as string,
          type: c.type as string,
          nullable: c.nullable as boolean,
          default: (c.def as string) ?? null,
          pk: pkNums.has(num),
          unique: uqNums.has(num),
          fk: fkInfo,
        }
      }),
    }
    try {
      const rc = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM "${name.replace(/"/g, '""')}"`)
      info.rowCount = rc.rows[0]?.n
    } catch {
      /* view may be broken */
    }
    out.push(info)
  }
  return out
}

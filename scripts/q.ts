// Usage: node scripts/q.ts <dataset> "<sql>"   — runs SQL on a fresh copy of a dataset (dev helper)
import { PGlite } from '@electric-sql/pglite'
import { DATASETS } from '../src/data/datasets.ts'
const [ds, sql] = process.argv.slice(2)
const db = new PGlite()
await db.exec((DATASETS as any)[ds].seed)
for (const stmt of sql.split(/;\s*\n/).filter((s) => s.trim())) {
  try {
    const r = await db.query(stmt, [], { rowMode: 'array' })
    console.log('>', stmt.replace(/\s+/g, ' ').slice(0, 100))
    if (r.fields.length) { console.log(r.fields.map((f) => f.name).join(' | ')); for (const row of r.rows as any[]) console.log(row.map((v: any) => v === null ? 'NULL' : v instanceof Date ? v.toISOString().slice(0, 10) : v).join(' | ')) }
    else console.log((r as any).command, r.affectedRows)
  } catch (e: any) { console.log('ERR', e.code, e.message) }
}
process.exit(0)

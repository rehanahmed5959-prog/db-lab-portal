// Content validator: runs every exercise solution through the real grader, checks that broken starters
// really fail, runs every lesson example / mistake block, and prints results for review.
// Usage: npx tsx scripts/validate.ts [--verbose]
import { ALL_EXERCISES, EXAM_ONLY, MODULES } from '../src/data/modules'
import { grade, expectedOutput } from '../src/lib/grader'
import { freshDb, runScript, introspect } from '../src/lib/db'
import { relevantTables, createdObjects } from '../src/lib/questionTables'
import { REFERENCE } from '../src/data/reference'
import type { Exercise } from '../src/data/types'

const verbose = process.argv.includes('--verbose')
let problems = 0
const bad = (msg: string) => {
  problems++
  console.log('  ✗ ' + msg)
}

const fmt = (rows: unknown[][], max = 8) =>
  rows
    .slice(0, max)
    .map((r) => '      ' + r.map((v) => (v === null ? 'NULL' : String(v))).join(' | '))
    .join('\n') + (rows.length > max ? `\n      … ${rows.length} rows` : '')

async function runOn(ds: Exercise['dataset'], sql: string) {
  const db = await freshDb(ds)
  try {
    return await runScript(db, sql)
  } finally {
    await db.close()
  }
}

async function checkExercises() {
  const all = [...ALL_EXERCISES, ...EXAM_ONLY]
  const ids = new Set<string>()
  console.log(`\n=== ${all.length} exercises (${ALL_EXERCISES.length} practice + ${EXAM_ONLY.length} exam-only) ===`)
  for (const ex of all) {
    if (ids.has(ex.id)) bad(`duplicate id ${ex.id}`)
    ids.add(ex.id)
    for (const k of ['title', 'prompt', 'hint', 'explanation'] as const) if (!ex[k].ur) bad(`${ex.id}: missing Roman Urdu for ${k}`)
    const mcq = !!ex.options
    if (mcq) {
      if (ex.answer == null || ex.answer < 0 || ex.answer >= ex.options!.length) bad(`${ex.id}: answer index out of range`)
      for (const o of ex.options!) if (!o.ur) bad(`${ex.id}: option without Roman Urdu`)
      if (ex.starter) {
        const r = await runOn(ex.dataset, ex.starter)
        const last = r.results[r.results.length - 1]
        console.log(`• ${ex.id} [MCQ] starter → ${last?.ok ? `ok (${last.rows.length} rows)` : 'ERROR ' + last?.error?.code + ' ' + last?.error?.message}`)
        if (verbose && last?.ok) console.log(fmt(last.rows))
      } else console.log(`• ${ex.id} [MCQ] (no SQL)`)
      continue
    }
    const g = await grade(ex, ex.solution)
    if (!g.pass) {
      bad(`${ex.id}: model solution does not pass (${g.reason}) ${g.student?.results.find((x) => !x.ok)?.error?.message ?? ''}`)
      continue
    }
    let line = `• ${ex.id} [${ex.type}${ex.ordered ? ', ordered' : ''}${ex.verify ? ', verify' : ''}] solution passes`
    if (ex.starter && (ex.type === 'fix' || ex.type === 'complete')) {
      const s = await grade(ex, ex.starter)
      if (s.pass) bad(`${ex.id}: the broken starter already passes!`)
      else line += `; starter fails (${s.reason})`
    }
    if (ex.verify) {
      const nothing = await grade(ex, (ex.starter ?? '') + '\nSELECT 1;')
      if (nothing.pass) bad(`${ex.id}: doing nothing passes the verify checks`)
      else line += `; no-op fails (${nothing.reason})`
    }
    console.log(line)
    if (!ex.verify) {
      const exp = await expectedOutput(ex)
      if (exp) {
        if (exp.rows.length === 0) bad(`${ex.id}: expected result is EMPTY`)
        if (ex.ordered || verbose) {
          const ob = ex.solution.match(/ORDER BY[\s\S]*$/i)?.[0] ?? ''
          console.log(`    ${exp.columns.join(' | ')}   ${ob}`)
          console.log(fmt(exp.rows, ex.ordered ? 30 : 8))
        }
      }
    }
  }
}

async function checkLessons() {
  console.log('\n=== lesson blocks ===')
  for (const m of MODULES) {
    if (!m.title.ur || !m.summary.ur) bad(`module ${m.id}: missing Roman Urdu title/summary`)
    for (const q of m.quiz) {
      if (q.answer < 0 || q.answer >= q.options.length) bad(`module ${m.id} quiz: answer index out of range: ${q.q.en}`)
      if (!q.q.ur || !q.why.ur || q.options.some((o) => !o.ur)) bad(`module ${m.id} quiz: missing Roman Urdu: ${q.q.en}`)
    }
    for (const l of m.lessons) {
      if (!l.title.ur) bad(`${l.id}: title missing Roman Urdu`)
      for (const bl of l.blocks) {
        if ((bl.t === 'text' || bl.t === 'note') && !bl.v.ur) bad(`${l.id}: ${bl.t} without Roman Urdu`)
        if (bl.t === 'check' && (bl.q.answer < 0 || bl.q.answer >= bl.q.options.length)) bad(`${l.id}: check answer out of range`)
        if (bl.t === 'example') {
          const ds = bl.dataset ?? m.dataset
          const r = await runOn(ds, bl.sql)
          const errs = r.results.filter((x) => !x.ok)
          console.log(`• ${l.id} example "${bl.title.en}" [${ds}]`)
          for (const x of r.results) {
            if (!x.ok) console.log(`    ERROR ${x.error?.code}: ${x.error?.message}`)
            else if (x.fields.length) {
              console.log(`    ${x.fields.map((f) => f.name).join(' | ')}`)
              console.log(fmt(x.rows, 12))
            } else console.log(`    ${x.command} ${x.affectedRows ?? ''}`)
          }
          console.log(`    WHY: ${bl.why.en}`)
          if (errs.length && !/ERROR|fail/i.test(bl.why.en)) bad(`${l.id} example "${bl.title.en}" errors but its explanation does not mention it`)
        }
        if (bl.t === 'mistake') {
          const ds = m.dataset
          const w = await runOn(ds, bl.wrong)
          const rr = await runOn(ds, bl.right)
          const wErr = w.results.find((x) => !x.ok)
          const rErr = rr.results.find((x) => !x.ok)
          console.log(`• ${l.id} mistake: wrong → ${wErr ? 'ERROR ' + wErr.error?.code + ' ' + wErr.error?.message : 'runs OK'}; right → ${rErr ? 'ERROR ' + rErr.error?.message : 'runs OK'}`)
          if (rErr) bad(`${l.id}: the corrected query of a mistake block fails: ${rErr.error?.message}`)
        }
      }
    }
  }
}

async function checkReference() {
  console.log('\n=== reference ===')
  for (const r of REFERENCE) {
    if (r.sql.includes('...') || r.sql.includes('…')) continue
    const res = await runOn('university', r.sql)
    const e = res.results.find((x) => !x.ok)
    if (e) console.log(`• ${r.title}: ERROR ${e.error?.code} ${e.error?.message}`)
  }
}

async function checkQuestionTables() {
  // Every question must show at least one real table, and those tables must cover every existing table its
  // model answer (or the query shown) uses, so the schema panel never hides a table the student needs.
  console.log('\n=== tables shown with each question ===')
  const all = [...EXAM_ONLY, ...ALL_EXERCISES]
  const names: Record<string, string[]> = {}
  for (const ds of new Set(all.map((e) => e.dataset))) {
    const db = await freshDb(ds)
    names[ds] = (await introspect(db)).map((t) => t.name)
    await db.close()
  }
  let n = 0
  for (const ex of all) {
    const existing = names[ex.dataset]
    for (const t of ex.tables ?? []) if (!existing.includes(t)) bad(`${ex.id}: lists table "${t}" that is not in ${ex.dataset}`)
    const shown = relevantTables(ex, existing)
    if (!shown.length && !createdObjects(ex).length) bad(`${ex.id}: no table shown`)
    const text = `${ex.starter ?? ''}\n${ex.solution}`.toLowerCase()
    for (const t of existing) if (new RegExp(`\\b${t}\\b`).test(text) && !shown.includes(t)) bad(`${ex.id}: uses ${t} but does not show it`)
    if (createdObjects(ex).some((c) => existing.includes(c.name))) bad(`${ex.id}: "will create" names an existing table`)
    n++
  }
  console.log(`  checked ${n} questions`)
}

await checkExercises()
await checkQuestionTables()
await checkLessons()
await checkReference()
console.log(`\n${problems} problem(s) found`)
process.exit(problems ? 1 : 0)

// Acceptance test for the exam "Database schema" panel.
// Start `npx vite preview --port 4173` (or set BASE_URL), then: npx tsx scripts/exam-schema-test.mts [screenshotDir]
//  1. A random mock exam: every question shows the panel, with one table card per listed table.
//  2. A fixed exam (SELECT, GROUP BY, JOINs, subquery, table creation, multiple choice): the tables, columns,
//     keys and relationships on screen must equal the ones read from the real exam database.
//  3. Roman Urdu labels, a phone-sized screen, and no SQL from the answer inside the panel.
import { createRequire } from 'node:module'
import { ALL_EXERCISES, EXAM_ONLY } from '../src/data/modules'
import { freshDb, introspect, type TableInfo } from '../src/lib/db'
import { relevantTables, relationships, createdObjects } from '../src/lib/questionTables'
import type { Exercise } from '../src/data/types'

const { chromium } = createRequire(import.meta.url)('playwright')
const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const shots = process.argv[2]
const POOL: Exercise[] = [...EXAM_ONLY, ...ALL_EXERCISES]
const byId = (id: string) => POOL.find((e) => e.id === id)!
const FIXED = ['x1-1', 'x4-1', 'x6-1', 'x6-2', 'm6-e10', 'x7-1', 'm8-e1', 'm8-e2', 'x8-1', 'm6-e8']

const schemas: Record<string, TableInfo[]> = {}
for (const ds of ['university', 'store', 'company', 'bank']) {
  const db = await freshDb(ds as Exercise['dataset'])
  schemas[ds] = await introspect(db)
  await db.close()
}

const fails: string[] = []
const check = (ok: unknown, msg: string) => {
  if (!ok) fails.push(msg)
}
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } })
const page = await ctx.newPage()
const errors: string[] = []
page.on('pageerror', (e: Error) => errors.push(e.message))
page.on('console', (m: { type(): string; text(): string }) => m.type() === 'error' && errors.push(m.text()))

const panel = () => page.locator('[data-schema-panel]')
async function waitPanel() {
  await panel().waitFor({ timeout: 30000 })
  await page.locator('[data-scope]').first().waitFor({ timeout: 60000 })
}
async function goto(i: number) {
  await page.getByRole('button', { name: `Question ${i + 1}`, exact: true }).click()
}

// ---------- 1. random exam ----------
await page.goto(BASE + '/exam')
await page.evaluate(() => localStorage.removeItem('dblab.exam.current'))
await page.reload()
await page.getByRole('button', { name: /Start/ }).first().click()
await waitPanel()
const n = await page.locator('nav[aria-label="Questions"] button').count()
let seen = 0
for (let i = 0; i < n; i++) {
  await goto(i)
  await waitPanel()
  const chips = await panel().locator('button[aria-expanded] code').allInnerTexts()
  const cards = await panel().locator('[data-table-card]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.tableCard))
  const created = await panel().locator('[data-created]').count()
  check(chips.length > 0 || created > 0, `random exam Q${i + 1}: no tables shown`)
  check(JSON.stringify(chips) === JSON.stringify(cards), `random exam Q${i + 1}: chips ${chips} vs cards ${cards}`)
  seen++
}
console.log(`random exam: ${seen}/${n} questions show the schema panel`)
if (shots) await page.screenshot({ path: `${shots}/schema-random.png` })

// ---------- 2. fixed exam ----------
await page.evaluate((ids) => {
  localStorage.setItem('dblab.exam.current', JSON.stringify({ ids, answers: {}, mcq: {}, marked: {}, endsAt: Date.now() + 3600000, minutes: 60 }))
}, FIXED)
await page.reload()
await waitPanel()
for (let i = 0; i < FIXED.length; i++) {
  const ex = byId(FIXED[i])
  const schema = schemas[ex.dataset]
  const want = relevantTables(ex, schema.map((t) => t.name))
  await goto(i)
  await waitPanel()
  const chips = await panel().locator('button[aria-expanded] code').allInnerTexts()
  check(JSON.stringify(chips) === JSON.stringify(want), `${ex.id}: tables shown ${chips} expected ${want}`)
  for (const name of want) {
    const t = schema.find((x) => x.name === name)!
    const card = panel().locator(`[data-table-card="${name}"]`)
    const rows = await card.locator('tbody tr').evaluateAll((trs) => trs.map((tr) => Array.from(tr.querySelectorAll('td')).map((td) => (td as HTMLElement).innerText.trim())))
    check(rows.length === t.columns.length, `${ex.id}/${name}: ${rows.length} columns shown, database has ${t.columns.length}`)
    t.columns.forEach((c, k) => {
      const r = rows[k] ?? []
      check(r[0] === c.name, `${ex.id}/${name}: column ${k} shown ${r[0]} expected ${c.name}`)
      check(!!r[1], `${ex.id}/${name}.${c.name}: no type`)
      check(c.pk === /PK/.test(r[2] ?? ''), `${ex.id}/${name}.${c.name}: PK mark wrong`)
      if (c.fk) check((r[2] ?? '').includes(`${c.fk.table}.${c.fk.column}`), `${ex.id}/${name}.${c.name}: FK target missing`)
    })
  }
  if (want.length > 1) {
    const rel = await panel().locator('[data-relationships]').innerText()
    for (const r of relationships(schema, want).filter((r) => want.includes(r.to))) check(rel.includes(`${r.from}.${r.fromCol}`) && rel.includes(`${r.to}.${r.toCol}`), `${ex.id}: relationship ${r.from}.${r.fromCol} → ${r.to}.${r.toCol} not shown`)
  }
  for (const c of createdObjects(ex)) check((await panel().locator('[data-created]').innerText()).includes(c.name), `${ex.id}: "will create ${c.name}" missing`)
  const text = await panel().innerText()
  check(!/\b(SELECT|GROUP BY|HAVING|INSERT INTO|UPDATE \w+ SET)\b/.test(text), `${ex.id}: panel contains SQL from an answer`)
  console.log(`${ex.id.padEnd(7)} ${ex.type.padEnd(8)} ${want.join(', ') || '(none)'}${createdObjects(ex).length ? ' + creates ' + createdObjects(ex).map((c) => c.name).join(', ') : ''}`)
  if (shots && ['x6-2', 'm8-e2'].includes(ex.id)) await page.screenshot({ path: `${shots}/schema-${ex.id}.png`, fullPage: true })
}

// collapse / expand
await goto(0)
await panel().locator('button[aria-expanded]').first().click()
check((await panel().locator('[data-table-card]').count()) === 0, 'panel does not collapse')
await panel().locator('button[aria-expanded]').first().click()
check((await panel().locator('[data-table-card]').count()) > 0, 'panel does not expand again')

// ---------- 3. Roman Urdu + phone ----------
await goto(3)
await page.getByRole('button', { name: 'Roman Urdu' }).first().click()
await waitPanel()
check((await panel().innerText()).includes('Is sawal ke liye istemal karein'), 'Roman Urdu scope line missing')
check((await panel().innerText()).toLowerCase().includes('rishtay (foreign keys)'), 'Roman Urdu relationships heading missing')
if (shots) await page.screenshot({ path: `${shots}/schema-urdu.png` })
await page.getByRole('button', { name: 'English' }).first().click()

const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
const m = await phone.newPage()
await m.goto(BASE + '/exam')
await m.evaluate((ids) => localStorage.setItem('dblab.exam.current', JSON.stringify({ ids, answers: {}, mcq: {}, marked: {}, endsAt: Date.now() + 3600000, minutes: 60 })), FIXED)
await m.reload()
await m.getByRole('button', { name: 'Question 4', exact: true }).click()
await m.locator('[data-table-card="order_items"]').waitFor({ timeout: 60000 })
const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
check(overflow <= 1, `phone: page scrolls sideways by ${overflow}px`)
check(await m.locator('[data-table-card="order_items"]').isVisible(), 'phone: table card not visible')
if (shots) await m.screenshot({ path: `${shots}/schema-phone.png`, fullPage: true })
await m.evaluate(() => localStorage.removeItem('dblab.exam.current'))
await page.evaluate(() => localStorage.removeItem('dblab.exam.current'))

await browser.close()
check(errors.length === 0, 'console errors: ' + errors.join(' | '))
console.log(fails.length ? '\nFAILED:\n- ' + fails.join('\n- ') : '\nall schema checks passed')
process.exit(fails.length ? 1 : 0)

// Browser smoke test for the built site. Start `npx vite preview --port 4173` first, then:
//   node scripts/ui-test.mjs [screenshotDir]
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const BASE = process.env.BASE_URL ?? 'http://localhost:4173'
const shots = process.argv[2]
const results = []
const consoleErrors = []

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } })
const page = await ctx.newPage()
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message))

async function step(name, fn) {
  const t = Date.now()
  try {
    await fn()
    results.push(['PASS', name, Date.now() - t])
  } catch (e) {
    results.push(['FAIL', name, Date.now() - t, String(e.message).split('\n')[0]])
    if (shots) await (globalThis.activePage ?? page).screenshot({ path: `${shots}/FAIL-${name.replace(/\W+/g, '_')}.png` }).catch(() => {})
  }
}
const shot = async (n) => shots && page.screenshot({ path: `${shots}/${n}.png`, fullPage: false })
const editor = () => page.locator('.cm-content').first()
async function typeSql(sql) {
  await editor().click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('Delete')
  await page.keyboard.insertText(sql)
}

await step('dashboard loads', async () => {
  await page.goto(BASE + '/')
  await page.getByText('Syllabus progress').first().waitFor({ timeout: 15000 })
  await page.getByText('Exam countdown').first().waitFor()
  await shot('01-dashboard')
})

await step('learn lists 10 modules', async () => {
  await page.goto(BASE + '/learn')
  for (const t of ['SELECT', 'JOINS', 'Subqueries', 'Views', 'Indexes and Transactions']) await page.getByText(t, { exact: false }).first().waitFor()
  await shot('02-learn')
})

await step('lesson example runs on real PostgreSQL', async () => {
  await page.goto(BASE + '/learn/joins/m6-l2')
  await page.getByRole('button', { name: /Run this example/ }).first().click()
  await page.getByText('Actual result from PostgreSQL').first().waitFor({ timeout: 30000 })
  await page.getByText('Physics').first().waitFor()
  await shot('03-lesson-example')
})

await step('lesson check question completes lesson', async () => {
  await page.goto(BASE + '/learn/select-basics/m1-l1')
  const before = await page.getByText('Lesson complete').count()
  // answer every check question, retrying wrong options
  const blocks = page.locator('[data-mcq]')
  const n = await blocks.count()
  if (!n) throw new Error('no check questions found')
  for (let i = 0; i < n; i++) {
    const blk = blocks.nth(i)
    const k = await blk.locator('input[type=radio]').count()
    for (let j = 0; j < k; j++) {
      await blk.locator('input[type=radio]').nth(j).check()
      await blk.getByRole('button', { name: /Check/ }).click()
      if (await blk.locator('[data-result="correct"]').count()) break
      await blk.getByRole('button', { name: /Try again/ }).click()
    }
  }
  await page.getByText('Lesson complete').first().waitFor({ timeout: 5000 })
  if (before) throw new Error('lesson was already complete before answering')
})

await step('lab: run query, see rows', async () => {
  await page.goto(BASE + '/lab?ds=university')
  await page.getByText('Schema').first().waitFor()
  await typeSql('SELECT city, COUNT(*) AS total FROM students GROUP BY city ORDER BY total DESC;')
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.getByText('Karachi').first().waitFor({ timeout: 30000 })
  await page.getByText(/6 rows/).first().waitFor()
  await shot('04-lab-result')
})

await step('lab: real error is explained', async () => {
  await typeSql('SELECT city, first_name, COUNT(*) FROM students GROUP BY city;')
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.getByText('42803').first().waitFor({ timeout: 15000 })
  await page.getByText('Why it happened').first().waitFor()
  await page.getByText('How to fix it').first().waitFor()
  await shot('05-lab-error')
})

await step('lab: DML persists in session, reset restores', async () => {
  await typeSql('DELETE FROM marks;')
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.getByText(/39/).first().waitFor({ timeout: 15000 })
  await typeSql('SELECT COUNT(*) AS n FROM marks;')
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.locator('td', { hasText: /^0$/ }).first().waitFor({ timeout: 15000 })
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: /Reset/ }).first().click()
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.locator('td', { hasText: /^39$/ }).first().waitFor({ timeout: 15000 })
})

await step('lab: open transaction banner', async () => {
  await typeSql("BEGIN;\nUPDATE students SET city = 'Multan' WHERE student_id = 101;")
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.getByText(/Transaction open/).first().waitFor({ timeout: 15000 })
  await typeSql('ROLLBACK;')
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.waitForTimeout(800)
})

await step('lab: switch dataset to store', async () => {
  await page.goto(BASE + '/lab?ds=store')
  await page.getByText('sales_log').first().waitFor({ timeout: 30000 })
  await typeSql('SELECT COUNT(*) FROM sales_log;')
  await page.getByRole('button', { name: /^Run$/ }).first().click()
  await page.locator('td', { hasText: '20000' }).first().waitFor({ timeout: 15000 })
})

await step('playground ER diagram', async () => {
  await page.goto(BASE + '/playground?ds=company')
  await page.locator('svg').first().waitFor()
  await page.getByText('employees').first().waitFor({ timeout: 30000 })
  await shot('06-playground')
})

await step('practice: correct submission passes', async () => {
  await page.goto(BASE + '/practice/m6-e3')
  await typeSql('SELECT s.student_id, s.first_name FROM students s WHERE NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.student_id);')
  await page.getByRole('button', { name: /Submit/ }).first().click()
  await page.getByText(/Correct!/).first().waitFor({ timeout: 30000 })
  await shot('07-practice-correct')
})

await step('practice: wrong submission fails with reason', async () => {
  await page.goto(BASE + '/practice/m6-e6')
  await page.getByRole('button', { name: /Submit/ }).first().click()
  await page.getByText(/row\(s\)/).first().waitFor({ timeout: 30000 })
})

await step('practice: build exercise graded by state', async () => {
  await page.goto(BASE + '/practice/m8-e1')
  await typeSql('CREATE TABLE clubs (club_id INT PRIMARY KEY, name VARCHAR(50) NOT NULL UNIQUE, founded DATE, budget NUMERIC(10,2) DEFAULT 0 CHECK (budget >= 0));')
  await page.getByRole('button', { name: /Submit/ }).first().click()
  await page.getByText(/Correct!/).first().waitFor({ timeout: 30000 })
  await typeSql('CREATE TABLE clubs (club_id INT PRIMARY KEY, name VARCHAR(50), founded DATE, budget NUMERIC(10,2));')
  await page.getByRole('button', { name: /Submit/ }).first().click()
  await page.getByText(/final state|aakhri halat|different state/).first().waitFor({ timeout: 30000 })
})

await step('roman urdu switch changes content', async () => {
  await page.goto(BASE + '/learn/joins/m6-l1')
  await page.getByRole('button', { name: 'Roman Urdu' }).first().click()
  await page.getByText(/Achi tarah design/).first().waitFor({ timeout: 5000 })
  await page.getByText('Seekhein').first().waitFor()
  await shot('08-urdu')
  await page.getByRole('button', { name: 'English' }).first().click()
  await page.getByText(/A well-designed database/).first().waitFor({ timeout: 5000 })
})

await step('theme toggle', async () => {
  const before = await page.evaluate(() => document.documentElement.classList.contains('dark'))
  await page.getByRole('button', { name: /^(Dark|Light)$/ }).first().click()
  const after = await page.evaluate(() => document.documentElement.classList.contains('dark'))
  if (before === after) throw new Error('dark class did not change')
  await shot('09-theme')
})

await step('reference search', async () => {
  await page.goto(BASE + '/reference')
  await page.getByPlaceholder(/Search/).first().fill('savepoint')
  await page.getByText(/SAVEPOINT/).first().waitFor()
})

await step('exam: start, answer, submit, see results', async () => {
  await page.goto(BASE + '/exam')
  await page.getByRole('button', { name: /Start/ }).first().click()
  await page.getByText(/Question 1|1 \//).first().waitFor({ timeout: 15000 })
  await shot('10-exam')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: /Submit exam|Submit/ }).last().click()
  await page.getByText(/Score|score/).first().waitFor({ timeout: 120000 })
  await shot('11-exam-results')
})

await step('progress persists after reload', async () => {
  await page.goto(BASE + '/')
  await page.reload()
  const txt = await page.locator('body').innerText()
  if (!/Recent mistakes/.test(txt)) throw new Error('dashboard missing mistakes section')
  const stored = await page.evaluate(() => localStorage.getItem('dblab.progress.v1'))
  if (!stored || !stored.includes('m6-e3')) throw new Error('progress not stored')
})

await step('mobile viewport usable', async () => {
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const p = await m.newPage()
  globalThis.activePage = p
  await p.goto(BASE + '/lab')
  await p.getByRole('button', { name: /menu/i }).first().click()
  await p.locator('a:visible', { hasText: 'Practice Arena' }).first().waitFor({ timeout: 10000 })
  if (shots) await p.screenshot({ path: `${shots}/12-mobile.png` })
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (overflow > 2) throw new Error('horizontal overflow ' + overflow + 'px')
  await p.goto(BASE + '/learn/joins/m6-l2')
  await p.getByText(/Outer joins keep rows/).first().waitFor()
  const overflow2 = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (shots) await p.screenshot({ path: `${shots}/13-mobile-lesson.png` })
  if (overflow2 > 2) throw new Error('lesson page horizontal overflow ' + overflow2 + 'px')
  globalThis.activePage = undefined
  await m.close()
})

await browser.close()
for (const r of results) console.log(r.join('  '))
console.log('\nconsole errors:', consoleErrors.length ? consoleErrors.slice(0, 15).join('\n') : 'none')
const failed = results.filter((r) => r[0] === 'FAIL').length
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)

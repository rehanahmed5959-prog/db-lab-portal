import { useState } from 'react'
import { ArrowDown, ArrowRight } from 'lucide-react'
import { useLang } from '../lib/i18n'
import type { VisualKind } from '../data/types'

type L = { en: string; ur: string }

function Frame({ title, children }: { title: L; children: React.ReactNode }) {
  const { tr } = useLang()
  return (
    <figure className="my-4 rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-stone-700 dark:bg-stone-900/50">
      <figcaption className="label mb-3">{tr(title)}</figcaption>
      {children}
    </figure>
  )
}

function Mini({ cols, rows, hl, strike, className = '' }: { cols: string[]; rows: (string | number | null)[][]; hl?: (i: number) => string | undefined; strike?: (i: number) => boolean; className?: string }) {
  return (
    <table className={'light-table border-collapse overflow-hidden rounded-md bg-white text-left dark:bg-stone-900 ' + className}>
      <thead>
        <tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={(hl?.(i) ?? '') + (strike?.(i) ? ' line-through opacity-40' : '')}>
            {r.map((c, j) => <td key={j}>{c === null ? <span className="text-stone-400 italic">NULL</span> : c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ExecOrder() {
  const { tr } = useLang()
  const steps: [string, L][] = [
    ['FROM / JOIN', { en: 'pick the table(s) and combine rows', ur: 'table(s) chunein aur rows milayein' }],
    ['WHERE', { en: 'keep only rows that pass the condition', ur: 'sirf woh rows rakhein jo condition poori karein' }],
    ['GROUP BY', { en: 'put rows with equal values into groups', ur: 'barabar values wali rows ko groups mein dalein' }],
    ['HAVING', { en: 'keep only groups that pass', ur: 'sirf woh groups rakhein jo pass hon' }],
    ['SELECT', { en: 'compute columns, aliases, aggregates', ur: 'columns, aliases, aggregates banayein' }],
    ['DISTINCT', { en: 'remove duplicate result rows', ur: 'duplicate rows hatayein' }],
    ['ORDER BY', { en: 'sort (can use SELECT aliases)', ur: 'sort karein (SELECT aliases use ho sakte hain)' }],
    ['LIMIT', { en: 'return only the first n rows', ur: 'sirf pehli n rows dein' }],
  ]
  return (
    <Frame title={{ en: 'Logical execution order (how PostgreSQL thinks about your query)', ur: 'Logical execution order (PostgreSQL query ko kis tarteeb se dekhta hai)' }}>
      <ol className="grid gap-2 sm:grid-cols-4">
        {steps.map(([k, v], i) => (
          <li key={k} className="relative rounded-lg border border-stone-200 bg-white p-2.5 dark:border-stone-700 dark:bg-stone-900">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white">{i + 1}</span>
              <span className="font-mono text-[13px] font-semibold text-brand-800 dark:text-brand-300">{k}</span>
            </div>
            <div className="mt-1 text-xs text-stone-600 dark:text-stone-400">{tr(v)}</div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-stone-600 dark:text-stone-400">
        {tr({ en: 'You WRITE SELECT first, but it is evaluated after WHERE/GROUP BY/HAVING. That is why a SELECT alias cannot be used in WHERE, but can be used in ORDER BY.', ur: 'Aap SELECT pehle LIKHTE hain, lekin woh WHERE/GROUP BY/HAVING ke baad evaluate hota hai. Isi liye SELECT ka alias WHERE mein use nahi hota, lekin ORDER BY mein ho jata hai.' })}
      </p>
    </Frame>
  )
}

const STU = [
  ['Ali', 1],
  ['Sara', 3],
  ['Danish', null],
  ['Omar', 2],
] as const
const DEP = [
  [1, 'CS'],
  [2, 'EE'],
  [5, 'Physics'],
] as const

function Venn() {
  const { tr } = useLang()
  const [kind, setKind] = useState<'INNER' | 'LEFT' | 'RIGHT' | 'FULL'>('INNER')
  const fill = { left: kind === 'LEFT' || kind === 'FULL', right: kind === 'RIGHT' || kind === 'FULL' }
  const rows: (string | number | null)[][] = []
  const inDep = (d: number | null) => DEP.some((x) => x[0] === d)
  for (const s of STU) {
    const d = DEP.find((x) => x[0] === s[1])
    if (d) rows.push([s[0], s[1], d[0], d[1]])
    else if (kind === 'LEFT' || kind === 'FULL') rows.push([s[0], s[1], null, null])
  }
  if (kind === 'RIGHT' || kind === 'FULL') for (const d of DEP) if (!STU.some((s) => s[1] === d[0])) rows.push([null, null, d[0], d[1]])
  const desc: Record<string, L> = {
    INNER: { en: 'Only rows that have a match on BOTH sides survive. Danish (dept NULL) and Physics (no students) disappear. Sara (dept 3) disappears too because dept 3 is not in this small departments table.', ur: 'Sirf woh rows bachti hain jin ka DONO taraf match ho. Danish (dept NULL) aur Physics (koi student nahi) gaib. Sara (dept 3) bhi gaib kyun ke is chhote departments table mein dept 3 nahi.' },
    LEFT: { en: 'ALL rows of the LEFT table (students) survive. Where no department matches, the department columns are filled with NULL.', ur: 'LEFT table (students) ki SAARI rows bachti hain. Jahan department match na ho wahan department ke columns NULL ho jate hain.' },
    RIGHT: { en: 'ALL rows of the RIGHT table (departments) survive. Physics has no student, so the student columns are NULL.', ur: 'RIGHT table (departments) ki SAARI rows bachti hain. Physics ka koi student nahi, is liye student columns NULL hain.' },
    FULL: { en: 'Everything from both sides survives: matches are combined, unmatched rows from either side are padded with NULL.', ur: 'Dono taraf ki har cheez bachti hai: matches jur jate hain, dono taraf ki unmatched rows NULL ke saath aati hain.' },
  }
  return (
    <Frame title={{ en: 'Which rows survive each JOIN? (click a join type)', ur: 'Har JOIN mein kaunsi rows bachti hain? (join type par click karein)' }}>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist">
        {(['INNER', 'LEFT', 'RIGHT', 'FULL'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className={'btn !py-1 font-mono text-xs ' + (kind === k ? 'btn-primary' : '')}>
            {k} JOIN
          </button>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[180px_1fr]">
        <svg viewBox="0 0 180 120" className="w-44" aria-hidden>
          <defs>
            <clipPath id="clipA"><circle cx="65" cy="60" r="45" /></clipPath>
          </defs>
          <circle cx="65" cy="60" r="45" className={fill.left ? 'fill-brand-500/60' : 'fill-transparent'} />
          <circle cx="115" cy="60" r="45" className={fill.right ? 'fill-brand-500/60' : 'fill-transparent'} />
          <circle cx="115" cy="60" r="45" clipPath="url(#clipA)" className="fill-brand-600" />
          <circle cx="65" cy="60" r="45" className="fill-none stroke-stone-500" strokeWidth="1.5" />
          <circle cx="115" cy="60" r="45" className="fill-none stroke-stone-500" strokeWidth="1.5" />
          <text x="38" y="64" className="fill-stone-700 text-[11px] font-semibold dark:fill-stone-200">students</text>
          <text x="118" y="64" className="fill-stone-700 text-[10px] font-semibold dark:fill-stone-200">departments</text>
        </svg>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3 text-xs">
            <Mini cols={['name', 'dept_id']} rows={STU.map((s) => [...s])} hl={(i) => (inDep(STU[i][1]) ? 'bg-brand-50 dark:bg-brand-900/30' : undefined)} />
            <Mini cols={['dept_id', 'dept_name']} rows={DEP.map((d) => [...d])} hl={(i) => (STU.some((s) => s[1] === DEP[i][0]) ? 'bg-brand-50 dark:bg-brand-900/30' : undefined)} />
            <ArrowRight className="self-center text-stone-400" />
            <Mini cols={['s.name', 's.dept_id', 'd.dept_id', 'd.dept_name']} rows={rows} />
          </div>
          <pre className="sql-code !text-xs">{`SELECT s.name, s.dept_id, d.dept_id, d.dept_name\nFROM students s\n${kind} JOIN departments d ON s.dept_id = d.dept_id;`}</pre>
          <p className="text-sm text-stone-700 dark:text-stone-300">{tr(desc[kind])}</p>
        </div>
      </div>
    </Frame>
  )
}

function Grouping() {
  const { tr } = useLang()
  const data: [string, string, number][] = [
    ['Ali', 'Karachi', 3.45],
    ['Ahmed', 'Karachi', 2.95],
    ['Zainab', 'Karachi', 3.1],
    ['Fatima', 'Lahore', 3.8],
    ['Omar', 'Lahore', 3.25],
    ['Hamza', 'Hyderabad', 2.4],
  ]
  const color: Record<string, string> = { Karachi: 'bg-sky-50 dark:bg-sky-900/30', Lahore: 'bg-amber-50 dark:bg-amber-900/30', Hyderabad: 'bg-violet-50 dark:bg-violet-900/30' }
  const groups = ['Karachi', 'Lahore', 'Hyderabad'].map((c) => {
    const g = data.filter((d) => d[1] === c)
    return [c, g.length, (g.reduce((a, b) => a + b[2], 0) / g.length).toFixed(2)]
  })
  return (
    <Frame title={{ en: 'GROUP BY city: many rows collapse into one row per group', ur: 'GROUP BY city: bohat si rows har group ki ek row ban jati hain' }}>
      <div className="flex flex-col items-start gap-3 text-xs md:flex-row md:items-center">
        <Mini cols={['first_name', 'city', 'cgpa']} rows={data} hl={(i) => color[data[i][1]]} />
        <ArrowRight className="hidden text-stone-400 md:block" />
        <ArrowDown className="text-stone-400 md:hidden" />
        <Mini cols={['city', 'COUNT(*)', 'ROUND(AVG(cgpa),2)']} rows={groups} hl={(i) => color[groups[i][0] as string]} />
      </div>
      <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">
        {tr({ en: 'After grouping, each output row represents a whole group. You can show the grouped column (city) and aggregates (COUNT, AVG…). You cannot show first_name: the Karachi group has three different names — which one would PostgreSQL print? That is the golden rule.', ur: 'Grouping ke baad har output row poore group ki numaindagi karti hai. Aap grouped column (city) aur aggregates (COUNT, AVG…) dikha sakte hain. first_name nahi dikha sakte: Karachi group mein teen mukhtalif naam hain — PostgreSQL kaunsa print kare? Yahi golden rule hai.' })}
      </p>
    </Frame>
  )
}

function WhereVsHaving() {
  const { tr } = useLang()
  const rows: [string, string, number | null][] = [
    ['Ali', 'Karachi', 3.45],
    ['Ahmed', 'Karachi', 2.95],
    ['Danish', 'Karachi', null],
    ['Fatima', 'Lahore', 3.8],
    ['Hamza', 'Hyderabad', 2.4],
    ['Sara', 'Karachi', 3.6],
  ]
  return (
    <Frame title={{ en: 'WHERE filters ROWS before grouping — HAVING filters GROUPS after grouping', ur: 'WHERE grouping se pehle ROWS filter karta hai — HAVING grouping ke baad GROUPS filter karta hai' }}>
      <pre className="sql-code mb-3 !text-xs">{`SELECT city, COUNT(*) FROM students\nWHERE cgpa >= 3.0          -- step 1: row filter\nGROUP BY city              -- step 2: make groups\nHAVING COUNT(*) >= 2;      -- step 3: group filter`}</pre>
      <div className="flex flex-col gap-3 text-xs lg:flex-row lg:items-center">
        <div>
          <div className="mb-1 font-semibold">1. WHERE cgpa &gt;= 3.0</div>
          <Mini cols={['name', 'city', 'cgpa']} rows={rows} strike={(i) => rows[i][2] === null || (rows[i][2] as number) < 3} />
        </div>
        <ArrowRight className="hidden shrink-0 text-stone-400 lg:block" />
        <div>
          <div className="mb-1 font-semibold">2. GROUP BY city</div>
          <Mini cols={['city', 'COUNT(*)']} rows={[['Karachi', 2], ['Lahore', 1]]} />
        </div>
        <ArrowRight className="hidden shrink-0 text-stone-400 lg:block" />
        <div>
          <div className="mb-1 font-semibold">3. HAVING COUNT(*) &gt;= 2</div>
          <Mini cols={['city', 'COUNT(*)']} rows={[['Karachi', 2], ['Lahore', 1]]} strike={(i) => i === 1} />
        </div>
      </div>
      <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">
        {tr({ en: 'Danish is removed by WHERE because NULL >= 3.0 is UNKNOWN (not TRUE). Lahore survives WHERE but is removed by HAVING because its group has only 1 row.', ur: 'Danish WHERE se nikal gaya kyun ke NULL >= 3.0 UNKNOWN hai (TRUE nahi). Lahore WHERE se bach gaya lekin HAVING ne nikal diya kyun ke us ke group mein sirf 1 row hai.' })}
      </p>
    </Frame>
  )
}

function SubqueryFlow({ correlated }: { correlated?: boolean }) {
  const { tr } = useLang()
  if (correlated)
    return (
      <Frame title={{ en: 'Correlated subquery: the inner query re-runs for EVERY outer row', ur: 'Correlated subquery: andar wali query HAR bahar wali row ke liye dobara chalti hai' }}>
        <pre className="sql-code mb-3 !text-xs">{`SELECT s.first_name, s.cgpa, s.dept_id\nFROM students s\nWHERE s.cgpa > (SELECT AVG(x.cgpa) FROM students x\n                WHERE x.dept_id = s.dept_id);  -- uses outer s!`}</pre>
        <div className="grid gap-2 text-xs sm:grid-cols-3">
          {[
            ['Ali (dept 1, 3.45)', 'AVG of dept 1 = 3.12', '3.45 > 3.12 ✔ keep'],
            ['Ahmed (dept 2, 2.95)', 'AVG of dept 2 = 2.99', '2.95 > 2.99 ✘ drop'],
            ['Hamza (dept 3, 2.40)', 'AVG of dept 3 = 3.25', '2.40 > 3.25 ✘ drop'],
          ].map((r) => (
            <div key={r[0]} className="rounded-lg border border-stone-200 bg-white p-2 dark:border-stone-700 dark:bg-stone-900">
              <div className="font-semibold">{r[0]}</div>
              <div className="text-stone-500">↳ {r[1]}</div>
              <div className={r[2].includes('✔') ? 'text-emerald-600' : 'text-rose-500'}>{r[2]}</div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">{tr({ en: 'The inner query mentions s.dept_id from the outer query, so it cannot run on its own — it is evaluated once per outer row with that row\'s values.', ur: 'Andar wali query bahar wali query ka s.dept_id use karti hai, is liye woh akeli nahi chal sakti — har bahar wali row ke liye us row ki values ke saath chalti hai.' })}</p>
      </Frame>
    )
  return (
    <Frame title={{ en: 'Non-correlated subquery: inner query runs first, once', ur: 'Non-correlated subquery: andar wali query pehle, sirf ek dafa chalti hai' }}>
      <div className="flex flex-col items-stretch gap-2 text-xs md:flex-row md:items-center">
        <div className="rounded-lg border-2 border-dashed border-brand-500 bg-white p-3 dark:bg-stone-900">
          <div className="label mb-1">{tr({ en: 'Step 1 — inner query', ur: 'Qadam 1 — andar wali query' })}</div>
          <code className="font-mono">SELECT AVG(cgpa) FROM students</code>
        </div>
        <ArrowRight className="hidden shrink-0 text-stone-400 md:block" />
        <div className="rounded-lg bg-brand-700 px-3 py-2 text-center font-mono text-white">3.09</div>
        <ArrowRight className="hidden shrink-0 text-stone-400 md:block" />
        <div className="rounded-lg border border-stone-300 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
          <div className="label mb-1">{tr({ en: 'Step 2 — outer query uses the value', ur: 'Qadam 2 — bahar wali query value use karti hai' })}</div>
          <code className="font-mono">SELECT first_name FROM students WHERE cgpa &gt; 3.09</code>
        </div>
      </div>
      <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">{tr({ en: 'Read a subquery from the inside out: run the bracket in your head (or in the Lab!) first, replace it with its result, then read the outer query.', ur: 'Subquery ko andar se bahar ki taraf parhein: pehle bracket wali query zehan mein (ya Lab mein!) chalayein, us ki jagah result rakhein, phir bahar wali query parhein.' })}</p>
    </Frame>
  )
}

function FkDelete() {
  const { tr } = useLang()
  const [mode, setMode] = useState<'CASCADE' | 'SET NULL' | 'RESTRICT'>('CASCADE')
  const children: (string | number | null)[][] =
    mode === 'CASCADE' ? [['Omar', 2]] : mode === 'SET NULL' ? [['Ali', null], ['Fatima', null], ['Omar', 2]] : [['Ali', 1], ['Fatima', 1], ['Omar', 2]]
  const msg: Record<string, L> = {
    CASCADE: { en: 'Deleting department 1 also deletes every student that referenced it.', ur: 'Department 1 delete karne se us ko refer karne wale saare students bhi delete ho jate hain.' },
    'SET NULL': { en: 'The department is deleted; the students stay but their dept_id becomes NULL (column must allow NULL).', ur: 'Department delete ho jata hai; students rehte hain lekin un ka dept_id NULL ho jata hai (column NULL allow kare).' },
    RESTRICT: { en: 'PostgreSQL refuses: ERROR 23001 (restrict_violation) — students still reference department 1. Nothing is deleted. NO ACTION, the default, also refuses, with error 23503.', ur: 'PostgreSQL mana kar deta hai: ERROR 23001 (restrict_violation) — students abhi bhi department 1 ko refer karte hain. Kuch delete nahi hota. NO ACTION, jo default hai, bhi mana karta hai, error 23503 ke saath.' },
  }
  return (
    <Frame title={{ en: 'DELETE FROM departments WHERE dept_id = 1 — what happens to the children?', ur: 'DELETE FROM departments WHERE dept_id = 1 — children ka kya hoga?' }}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(['CASCADE', 'SET NULL', 'RESTRICT'] as const).map((k) => (
          <button key={k} onClick={() => setMode(k)} aria-pressed={mode === k} className={'btn !py-1 font-mono text-xs ' + (mode === k ? 'btn-primary' : '')}>
            ON DELETE {k}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <Mini cols={['dept_id', 'dept_name']} rows={[[1, 'CS'], [2, 'EE']]} strike={(i) => i === 0 && mode !== 'RESTRICT'} />
        <ArrowRight className="text-stone-400" />
        <Mini cols={['name', 'dept_id']} rows={children} hl={(i) => (mode === 'SET NULL' && i < 2 ? 'bg-amber-50 dark:bg-amber-900/30' : undefined)} />
      </div>
      <p className={'mt-3 text-sm ' + (mode === 'RESTRICT' ? 'text-rose-600 dark:text-rose-400' : 'text-stone-700 dark:text-stone-300')}>{tr(msg[mode])}</p>
    </Frame>
  )
}

function NullLogic() {
  const { tr } = useLang()
  return (
    <Frame title={{ en: 'NULL means "unknown" — three-valued logic', ur: 'NULL ka matlab "maloom nahi" — teen qadri (three-valued) logic' }}>
      <div className="flex flex-wrap gap-4 text-xs">
        <Mini cols={['expression', 'result']} rows={[['NULL = NULL', 'NULL (unknown)'], ['5 > NULL', 'NULL (unknown)'], ['NULL + 10', 'NULL'], ['NULL IS NULL', 'TRUE'], ["COALESCE(NULL, 0)", '0']]} />
        <Mini cols={['A', 'B', 'A AND B', 'A OR B']} rows={[['TRUE', 'NULL', 'NULL', 'TRUE'], ['FALSE', 'NULL', 'FALSE', 'NULL'], ['NULL', 'NULL', 'NULL', 'NULL']]} />
      </div>
      <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">{tr({ en: 'WHERE keeps a row only when the condition is TRUE. UNKNOWN is treated like FALSE — so rows with NULL silently disappear from conditions like cgpa < 3 and also from cgpa >= 3.', ur: 'WHERE row ko tabhi rakhta hai jab condition TRUE ho. UNKNOWN ko FALSE jaisa samjha jata hai — is liye NULL wali rows cgpa < 3 se bhi gaib hoti hain aur cgpa >= 3 se bhi.' })}</p>
    </Frame>
  )
}

function TxTimeline() {
  const { tr } = useLang()
  const steps: [string, string, string][] = [
    ['BEGIN;', 'Jack 1000 · Jill 1000', 'start'],
    ["UPDATE … balance - 200 WHERE holder='Jack';", 'Jack 800 · Jill 1000', 'tentative'],
    ['SAVEPOINT after_debit;', 'Jack 800 · Jill 1000', 'mark'],
    ["UPDATE … balance + 999 WHERE holder='Jill';  -- oops", 'Jack 800 · Jill 1999', 'tentative'],
    ['ROLLBACK TO SAVEPOINT after_debit;', 'Jack 800 · Jill 1000', 'undo'],
    ["UPDATE … balance + 200 WHERE holder='Jill';", 'Jack 800 · Jill 1200', 'tentative'],
    ['COMMIT;', 'Jack 800 · Jill 1200 (permanent)', 'done'],
  ]
  const color: Record<string, string> = { start: 'bg-stone-400', tentative: 'bg-amber-500', mark: 'bg-sky-500', undo: 'bg-rose-500', done: 'bg-emerald-600' }
  return (
    <Frame title={{ en: 'A transfer inside a transaction, with a savepoint', ur: 'Transaction ke andar transfer, savepoint ke saath' }}>
      <ol className="relative space-y-2 border-l-2 border-stone-300 pl-5 dark:border-stone-700">
        {steps.map((s, i) => (
          <li key={i} className="relative">
            <span className={'absolute top-1.5 -left-[27px] h-3 w-3 rounded-full ring-4 ring-stone-50 dark:ring-stone-900 ' + color[s[2]]} />
            <code className="font-mono text-[12.5px]">{s[0]}</code>
            <div className="text-xs text-stone-500">{s[1]}</div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">{tr({ en: 'Until COMMIT, changes are tentative and invisible to other sessions. ROLLBACK TO SAVEPOINT undoes only the work after the savepoint; plain ROLLBACK would undo everything since BEGIN.', ur: 'COMMIT tak changes aarzi hoti hain aur doosre sessions ko nazar nahi aatin. ROLLBACK TO SAVEPOINT sirf savepoint ke baad wala kaam undo karta hai; saada ROLLBACK BEGIN ke baad sab kuch undo kar deta.' })}</p>
    </Frame>
  )
}

function IndexBook() {
  const { tr } = useLang()
  return (
    <Frame title={{ en: 'Sequential scan vs index scan', ur: 'Sequential scan vs index scan' }}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
          <div className="font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">Seq Scan</div>
          <div className="mt-2 flex flex-wrap gap-0.5">
            {Array.from({ length: 48 }).map((_, i) => <span key={i} className={'h-3 w-3 rounded-sm ' + (i === 31 ? 'bg-emerald-500' : 'bg-rose-300 dark:bg-rose-800')} />)}
          </div>
          <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">{tr({ en: 'Read every page of the table and test each row — like reading a whole book to find one word.', ur: 'Table ka har page parho aur har row check karo — jaise ek lafz dhoondne ke liye poori kitaab parhna.' })}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
          <div className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">Index Scan</div>
          <div className="mt-2 flex items-center gap-2 font-mono text-[11px]">
            <div className="rounded border border-stone-300 p-1 dark:border-stone-600">
              <div>Ali → p.7</div>
              <div className="bg-emerald-100 dark:bg-emerald-900/50">Omar → p.31</div>
              <div>Sara → p.12</div>
            </div>
            <ArrowRight size={14} />
            <span className="h-3 w-3 rounded-sm bg-emerald-500" />
          </div>
          <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">{tr({ en: 'A sorted structure (B-tree) maps values to row locations — like the index at the back of a book. Great when you need a FEW rows; useless when you need most of them.', ur: 'Ek sorted structure (B-tree) values ko row ki jagah se jorta hai — jaise kitaab ke aakhir mein index. Jab THORI rows chahiye to behtareen; jab zyada tar rows chahiye to bekaar.' })}</p>
        </div>
      </div>
    </Frame>
  )
}

function ViewLayer() {
  const { tr } = useLang()
  return (
    <Frame title={{ en: 'A view is a saved SELECT that looks like a table', ur: 'View ek saved SELECT hai jo table jaisa dikhta hai' }}>
      <div className="flex flex-col items-center gap-2 text-xs">
        <div className="rounded-lg border-2 border-violet-400 bg-violet-50 px-4 py-2 text-center dark:bg-violet-900/30">
          <div className="font-mono font-semibold">VIEW cs_students</div>
          <div className="font-mono text-[11px] text-stone-500">= SELECT … FROM students WHERE dept_id = 1</div>
        </div>
        <div className="flex items-center gap-1 text-stone-500">
          <ArrowDown size={14} /> {tr({ en: 'every time you query the view, this SELECT runs on the live table', ur: 'jab bhi view query karein, yeh SELECT live table par chalta hai' })}
        </div>
        <div className="rounded-lg border border-stone-300 bg-white px-4 py-2 font-mono dark:border-stone-600 dark:bg-stone-900">TABLE students (stores the data)</div>
      </div>
      <p className="mt-3 text-sm text-stone-700 dark:text-stone-300">{tr({ en: 'The view stores no rows of its own. Change the table and the view shows the change immediately. WITH CHECK OPTION adds a gate: rows inserted/updated THROUGH the view must still satisfy its WHERE.', ur: 'View apni koi row store nahi karta. Table badlein to view foran tabdeeli dikhata hai. WITH CHECK OPTION ek darwaza laga deta hai: view ke ZARIYE insert/update hone wali rows ko us ki WHERE poori karni hogi.' })}</p>
    </Frame>
  )
}

function Relationship() {
  const { tr } = useLang()
  return (
    <Frame title={{ en: 'Primary key ↔ foreign key: how tables are connected', ur: 'Primary key ↔ foreign key: tables aapas mein kaise jurte hain' }}>
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div>
          <div className="mb-1 font-mono font-semibold">departments</div>
          <Mini cols={['dept_id 🔑', 'dept_name']} rows={[[1, 'Computer Science'], [2, 'Electrical Eng.'], [5, 'Physics']]} />
        </div>
        <div className="text-center text-stone-500">
          <div>1</div>
          <div className="font-mono">⟵────</div>
          <div>many</div>
        </div>
        <div>
          <div className="mb-1 font-mono font-semibold">students</div>
          <Mini cols={['student_id 🔑', 'first_name', 'dept_id ↗']} rows={[[101, 'Ali', 1], [102, 'Fatima', 1], [103, 'Ahmed', 2], [113, 'Danish', null]]} />
        </div>
      </div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-700 dark:text-stone-300">
        <li>{tr({ en: 'Primary key (🔑): uniquely identifies each row; never NULL, never repeated.', ur: 'Primary key (🔑): har row ki munfarid pehchan; kabhi NULL nahi, kabhi dohrai nahi.' })}</li>
        <li>{tr({ en: 'Foreign key (↗): a column whose values must exist in another table\'s primary key (or be NULL). students.dept_id → departments.dept_id.', ur: 'Foreign key (↗): aisa column jis ki values doosre table ki primary key mein honi chahiye (ya NULL). students.dept_id → departments.dept_id.' })}</li>
        <li>{tr({ en: 'One department has many students (1-to-many). Physics has no students; Danish has no department — these "non-matching rows" are what LEFT/RIGHT/FULL JOIN are about.', ur: 'Ek department ke kai students (1-to-many). Physics ka koi student nahi; Danish ka koi department nahi — yahi "non-matching rows" LEFT/RIGHT/FULL JOIN ka mauzoo hain.' })}</li>
      </ul>
    </Frame>
  )
}

export default function Visual({ kind, props }: { kind: VisualKind; props?: Record<string, unknown> }) {
  switch (kind) {
    case 'exec-order':
      return <ExecOrder />
    case 'venn':
    case 'join-rows':
      return <Venn />
    case 'grouping':
      return <Grouping />
    case 'where-vs-having':
      return <WhereVsHaving />
    case 'subquery-flow':
      return <SubqueryFlow correlated={!!props?.correlated} />
    case 'fk-delete':
      return <FkDelete />
    case 'null-logic':
      return <NullLogic />
    case 'tx-timeline':
      return <TxTimeline />
    case 'index-book':
      return <IndexBook />
    case 'view-layer':
      return <ViewLayer />
    case 'relationship':
      return <Relationship />
  }
}

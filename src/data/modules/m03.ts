import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, table, text } from './h'

const lessons: Module['lessons'] = [
  {
    id: 'm3-l1',
    title: b('What aggregate functions do', 'Aggregate functions kya karte hain'),
    blocks: [
      text(
        `So far every query returned one output row per table row. An **aggregate function** does the opposite: it takes **many rows** and returns **one value** that summarises them — "how many students?", "what is the total budget?", "what is the highest salary?".

The five you must know:
- \`COUNT\` — how many
- \`SUM\` — total (numbers only)
- \`AVG\` — average (numbers only)
- \`MIN\` — smallest
- \`MAX\` — largest (MIN/MAX also work on text and dates)

Used without GROUP BY, an aggregate treats the **whole table (after WHERE)** as one group and the result has exactly **one row**.`,
        `Ab tak har query table ki har row ke liye ek output row deti thi. **Aggregate function** iska ulta karta hai: woh **bohat si rows** le kar un ka khulasa **ek value** mein deta hai — "kitne students?", "kul budget kitna?", "sab se zyada salary kya hai?".

Paanch jo zaroor aane chahiye:
- \`COUNT\` — kitne
- \`SUM\` — kul jor (sirf numbers)
- \`AVG\` — ausat (sirf numbers)
- \`MIN\` — sab se chhota
- \`MAX\` — sab se bara (MIN/MAX text aur dates par bhi chalte hain)

GROUP BY ke baghair aggregate **poore table (WHERE ke baad)** ko ek group samajhta hai aur result mein bilkul **ek row** hoti hai.`,
      ),
      syntax('SELECT COUNT(*), SUM(col), AVG(col), MIN(col), MAX(col)\nFROM table\n[WHERE condition];', [
        ['COUNT(*)', 'number of rows', 'rows ki tadaad'],
        ['SUM(col) / AVG(col)', 'total / average of a numeric column', 'numeric column ka jor / ausat'],
        ['MIN(col) / MAX(col)', 'smallest / largest value', 'sab se chhoti / bari value'],
        ['WHERE', 'filters rows BEFORE they are aggregated', 'aggregate hone se PEHLE rows filter karta hai'],
      ]),
      example({
        title: b('Instructor salary summary', 'Instructor salary ka khulasa'),
        problem: b('How many instructors are there, what is the total and average salary, and what are the lowest and highest salaries?', 'Kitne instructors hain, kul aur ausat salary kya hai, aur sab se kam aur zyada salary kya hai?'),
        sql: 'SELECT COUNT(*)    AS instructors,\n       SUM(salary) AS total_salary,\n       AVG(salary) AS avg_salary,\n       MIN(salary) AS lowest,\n       MAX(salary) AS highest\nFROM instructors;',
        lines: [
          ['COUNT(*)', 'counts the 8 rows', '8 rows ginta hai'],
          ['SUM(salary)', '250000 + 210000 + … = 1,535,000', '250000 + 210000 + … = 1,535,000'],
          ['AVG(salary)', 'SUM / number of non-NULL salaries = 1,535,000 / 8', 'SUM / non-NULL salaries ki tadaad = 1,535,000 / 8'],
          ['MIN / MAX', '120,000 (Faisal Qureshi) and 250,000 (Ayesha Khan)', '120,000 (Faisal Qureshi) aur 250,000 (Ayesha Khan)'],
        ],
        why: b('Eight rows went in, ONE row came out. AVG shows 191875.000000000000 — many decimals; the next lesson shows ROUND.', 'Aath rows andar gayin, EK row bahar aayi. AVG 191875.000000000000 dikhata hai — bohat decimals; agla lesson ROUND sikhata hai.'),
      }),
      example({
        title: b('Aggregate after WHERE', 'WHERE ke baad aggregate'),
        problem: b('How many students are from Karachi, and what is their highest CGPA?', 'Karachi ke kitne students hain aur un ka sab se zyada CGPA kya hai?'),
        sql: "SELECT COUNT(*) AS karachi_students,\n       MAX(cgpa) AS best_cgpa\nFROM students\nWHERE city = 'Karachi';",
        lines: [["WHERE city = 'Karachi'", 'first keep only the 7 Karachi rows', 'pehle sirf 7 Karachi rows rakho'],
          ['COUNT(*), MAX(cgpa)', 'then summarise those 7 rows', 'phir un 7 rows ka khulasa']],
        why: b('7 students, best CGPA 3.60 (Sara). WHERE always runs before aggregation.', '7 students, sab se acha CGPA 3.60 (Sara). WHERE hamesha aggregation se pehle chalta hai.'),
      }),
      mistake('SELECT first_name, MAX(cgpa)\nFROM students;', 'SELECT MAX(cgpa)\nFROM students;', 'An aggregate returns ONE row, but first_name has 20 different values — PostgreSQL refuses (error 42803). To find WHO has the max, you need a subquery (Module 07) or ORDER BY … LIMIT 1.', 'Aggregate EK row deta hai, lekin first_name ki 20 mukhtalif values hain — PostgreSQL mana karta hai (error 42803). Max KIS ka hai yeh jaanne ke liye subquery (Module 07) ya ORDER BY … LIMIT 1 chahiye.'),
      check(b('A table has 50 rows. How many rows does `SELECT SUM(x), AVG(x) FROM t;` return?', 'Table mein 50 rows hain. `SELECT SUM(x), AVG(x) FROM t;` kitni rows dega?'), [b('50', '50'), b('2', '2'), b('1', '1'), b('0', '0')], 2, b('Without GROUP BY, aggregates collapse the whole table into one row.', 'GROUP BY ke baghair aggregates poore table ko ek row bana dete hain.')),
    ],
  },
  {
    id: 'm3-l2',
    title: b('COUNT(*) vs COUNT(column) — and how NULL affects aggregates', 'COUNT(*) vs COUNT(column) — aur NULL ka aggregates par asar'),
    blocks: [
      text(
        `**Rule: every aggregate ignores NULL values — except COUNT(*).**

- \`COUNT(*)\` counts **rows**, whatever they contain.
- \`COUNT(column)\` counts rows where that column is **not NULL**.
- \`COUNT(DISTINCT column)\` counts **different** non-NULL values.
- \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\` simply skip NULLs. \`AVG(cgpa)\` = sum of known CGPAs ÷ **number of known CGPAs** (not ÷ all rows).
- If every value is NULL (or there are no rows), SUM/AVG/MIN/MAX return NULL while COUNT returns 0.`,
        `**Qanoon: har aggregate NULL values ko ignore karta hai — siwaye COUNT(*) ke.**

- \`COUNT(*)\` **rows** ginta hai, un mein jo bhi ho.
- \`COUNT(column)\` woh rows ginta hai jahan woh column **NULL nahi**.
- \`COUNT(DISTINCT column)\` **mukhtalif** non-NULL values ginta hai.
- \`SUM\`, \`AVG\`, \`MIN\`, \`MAX\` NULL ko chhor dete hain. \`AVG(cgpa)\` = maloom CGPAs ka jor ÷ **maloom CGPAs ki tadaad** (saari rows se nahi).
- Agar har value NULL ho (ya koi row hi na ho) to SUM/AVG/MIN/MAX NULL dete hain jabke COUNT 0 deta hai.`,
      ),
      example({
        title: b('Three different counts', 'Teen mukhtalif counts'),
        problem: b('Compare COUNT(*), COUNT(cgpa), COUNT(email), COUNT(dept_id) and COUNT(DISTINCT city) on students.', 'students par COUNT(*), COUNT(cgpa), COUNT(email), COUNT(dept_id) aur COUNT(DISTINCT city) ka muqabla.'),
        sql: 'SELECT COUNT(*)             AS all_rows,\n       COUNT(cgpa)          AS with_cgpa,\n       COUNT(email)         AS with_email,\n       COUNT(dept_id)       AS with_dept,\n       COUNT(DISTINCT city) AS cities\nFROM students;',
        lines: [
          ['COUNT(*)', '20 rows', '20 rows'],
          ['COUNT(cgpa)', '17 — Maryam, Danish and Iqra have NULL', '17 — Maryam, Danish aur Iqra ka NULL hai'],
          ['COUNT(email)', '17 — three emails missing', '17 — teen email ghaib'],
          ['COUNT(dept_id)', '18 — Danish and Nida are undeclared', '18 — Danish aur Nida ka department nahi'],
          ['COUNT(DISTINCT city)', '6 different cities', '6 mukhtalif shehar'],
        ],
        why: b('Same table, different answers — because each COUNT(column) silently skips NULLs. In an exam, read carefully whether the question asks for "rows" or "rows that have a value".', 'Ek hi table, mukhtalif jawab — kyun ke har COUNT(column) chupke se NULL chhor deta hai. Exam mein dhyan se parhein ke sawal "rows" maang raha hai ya "jin rows mein value ho".'),
      }),
      table(b('How NULL changes AVG (final_exam in marks)', 'NULL AVG ko kaise badalta hai (marks mein final_exam)'), ['expression', 'value', 'meaning'], [
        ['COUNT(*)', 39, 'marks rows'],
        ['COUNT(final_exam)', 31, 'students who have a final score'],
        ['AVG(final_exam)', '34.52', 'average of the 31 known scores'],
        ['AVG(COALESCE(final_exam, 0))', '27.44', 'missing finals counted as 0'],
      ]),
      note('exam', 'Typical question: "average CGPA, treating missing CGPA as 0" → `AVG(COALESCE(cgpa, 0))` (2.62). Plain `AVG(cgpa)` (3.09) ignores the missing ones. Decide which one the question wants.', 'Aam sawal: "ausat CGPA, ghaib CGPA ko 0 maan kar" → `AVG(COALESCE(cgpa, 0))` (2.62). Saada `AVG(cgpa)` (3.09) ghaib walon ko ignore karta hai. Faisla karein ke sawal kaunsa maang raha hai.'),
      check(b('A column has values 4, NULL, 2. What is AVG(column)?', 'Ek column ki values 4, NULL, 2 hain. AVG(column) kya hai?'), [b('2', '2'), b('3', '3'), b('NULL', 'NULL'), b('6', '6')], 1, b('NULL is skipped: (4 + 2) / 2 = 3.', 'NULL chhor diya: (4 + 2) / 2 = 3.')),
    ],
  },
  {
    id: 'm3-l3',
    title: b('ROUND and COALESCE: tidy numbers and missing values', 'ROUND aur COALESCE: saaf numbers aur ghaib values'),
    blocks: [
      text(
        `**ROUND(value, n)** rounds to n decimal places: \`ROUND(3.08647, 2)\` = 3.09. \`ROUND(x)\` rounds to a whole number. In PostgreSQL the two-argument form needs a NUMERIC value — AVG of a numeric column is numeric, so \`ROUND(AVG(cgpa), 2)\` works. For a double precision value cast first: \`ROUND(x::numeric, 2)\`.

**COALESCE(a, b, c, …)** returns the **first argument that is not NULL**. It is how you replace missing values:
- \`COALESCE(final_exam, 0)\` → treat a missing final as 0
- \`COALESCE(email, 'not provided')\` → a readable placeholder
- \`COALESCE(a, b)\` inside calculations prevents NULL from "poisoning" the result (because \`25 + NULL\` = NULL).`,
        `**ROUND(value, n)** n decimal places tak gol karta hai: \`ROUND(3.08647, 2)\` = 3.09. \`ROUND(x)\` poore number tak. PostgreSQL mein do-argument wali form ko NUMERIC value chahiye — numeric column ka AVG numeric hota hai, is liye \`ROUND(AVG(cgpa), 2)\` chalta hai. Double precision value ho to pehle cast: \`ROUND(x::numeric, 2)\`.

**COALESCE(a, b, c, …)** **pehla aisa argument deta hai jo NULL na ho**. Ghaib values badalne ka yahi tareeqa hai:
- \`COALESCE(final_exam, 0)\` → ghaib final ko 0 samjho
- \`COALESCE(email, 'not provided')\` → parhne layak placeholder
- Calculations mein \`COALESCE(a, b)\` NULL ko result "kharab" karne se rokta hai (kyun ke \`25 + NULL\` = NULL).`,
      ),
      example({
        title: b('Rounded averages, with and without missing values', 'Gol ausat, ghaib values ke saath aur baghair'),
        problem: b('Show the average CGPA rounded to 2 decimals, and the average if missing CGPAs count as 0.', 'Ausat CGPA 2 decimals tak, aur ausat agar ghaib CGPA ko 0 gina jaye.'),
        sql: 'SELECT ROUND(AVG(cgpa), 2)              AS avg_known,\n       ROUND(AVG(COALESCE(cgpa, 0)), 2) AS avg_missing_as_zero\nFROM students;',
        lines: [
          ['AVG(cgpa)', '52.47 / 17 = 3.0865 → rounded 3.09', '52.47 / 17 = 3.0865 → gol 3.09'],
          ['COALESCE(cgpa, 0)', 'turns the 3 NULLs into 0 BEFORE averaging', 'average se PEHLE 3 NULL ko 0 bana deta hai'],
          ['AVG(COALESCE(cgpa, 0))', '52.47 / 20 = 2.62', '52.47 / 20 = 2.62'],
        ],
        why: b('Same data, two honest answers to two different questions. The divisor is what changed: 17 vs 20.', 'Ek hi data, do mukhtalif sawalon ke do sahi jawab. Taqseem karne wala number badla: 17 vs 20.'),
      }),
      example({
        title: b('Totals that do not break on NULL', 'Aise totals jo NULL se na tootein'),
        problem: b('Show each enrolment\'s marks and a total = mid_term + final_exam + sessional, treating a missing final as 0.', 'Har enrolment ke marks aur total = mid_term + final_exam + sessional dikhayein, ghaib final ko 0 maan kar.'),
        sql: 'SELECT enrollment_id, mid_term, final_exam, sessional,\n       mid_term + final_exam + sessional              AS raw_total,\n       mid_term + COALESCE(final_exam, 0) + sessional AS safe_total\nFROM marks\nORDER BY enrollment_id\nLIMIT 6;',
        lines: [
          ['mid_term + final_exam + sessional', 'NULL if final_exam is NULL', 'final_exam NULL ho to NULL'],
          ['COALESCE(final_exam, 0)', 'replaces NULL by 0 for the calculation only', 'sirf calculation ke liye NULL ko 0 se badalta hai'],
        ],
        why: b('Enrolment 3 has no final yet: raw_total is NULL, safe_total is 43.0 (25 + 0 + 18). The stored value stays NULL — COALESCE changes only the output.', 'Enrolment 3 ka final abhi nahi: raw_total NULL hai, safe_total 43.0 (25 + 0 + 18). Stored value NULL hi rehti hai — COALESCE sirf output badalta hai.'),
      }),
      mistake('SELECT ROUND(AVG(cgpa)::float, 2)\nFROM students;', 'SELECT ROUND(AVG(cgpa), 2)\nFROM students;', 'ROUND(double precision, integer) does not exist in PostgreSQL — you get "function round(double precision, integer) does not exist". Keep numeric values numeric (or cast with ::numeric).', 'PostgreSQL mein ROUND(double precision, integer) mojood nahi — "function round(double precision, integer) does not exist" aata hai. Numeric values ko numeric rehne dein (ya ::numeric se cast karein).'),
      note('supp', 'Oracle\'s NVL(x, 0) does not exist in PostgreSQL. COALESCE is the SQL-standard equivalent and accepts more than two arguments.', 'Oracle ka NVL(x, 0) PostgreSQL mein nahi. COALESCE iska SQL-standard mutabadil hai aur do se zyada arguments leta hai.'),
      check(b("What is `COALESCE(NULL, NULL, 'x', 'y')`?", "`COALESCE(NULL, NULL, 'x', 'y')` kya hai?"), [b('NULL', 'NULL'), b("'x'", "'x'"), b("'y'", "'y'"), b("'xy'", "'xy'")], 1, b('The first non-NULL argument.', 'Pehla non-NULL argument.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({ id: 'm3-e1', module: 3, level: 1, type: 'write', dataset: 'university', tables: ['courses'], title: b('How many courses?', 'Kitne courses?'), prompt: b('Return the **number of courses**.', 'Courses ki **tadaad** dikhayein.'), hint: b('COUNT(*)', 'COUNT(*)'), solution: 'SELECT COUNT(*) FROM courses;', explanation: b('11 courses.', '11 courses.') }),
  ex({ id: 'm3-e2', module: 3, level: 1, type: 'write', dataset: 'university', tables: ['departments'], title: b('Total budget', 'Kul budget'), prompt: b('Return the **total budget** of all departments.', 'Saare departments ka **kul budget**.'), hint: b('SUM(budget)', 'SUM(budget)'), solution: 'SELECT SUM(budget) FROM departments;', explanation: b('15,500,000.', '15,500,000.') }),
  ex({ id: 'm3-e3', module: 3, level: 2, type: 'write', dataset: 'university', tables: ['instructors'], title: b('Earliest and latest hire', 'Sab se pehli aur aakhri bharti'), prompt: b('Return the **earliest** and the **latest** instructor hire dates (two columns, in that order).', 'Instructors ki **sab se pehli** aur **sab se aakhri** hire date (do columns, isi tarteeb mein).'), hint: b('MIN and MAX work on dates.', 'MIN aur MAX dates par chalte hain.'), solution: 'SELECT MIN(hire_date), MAX(hire_date) FROM instructors;', explanation: b('2012-09-01 and 2023-01-05.', '2012-09-01 aur 2023-01-05.') }),
  ex({ id: 'm3-e4', module: 3, level: 2, type: 'write', dataset: 'university', names: true, tables: ['students'], title: b('Average CGPA, rounded', 'Ausat CGPA, gol'), prompt: b('Return the average CGPA of all students, **rounded to 2 decimals**, with the alias **avg_cgpa**.', 'Saare students ka ausat CGPA **2 decimals tak gol**, alias **avg_cgpa** ke saath.'), hint: b('ROUND(AVG(cgpa), 2) AS avg_cgpa', 'ROUND(AVG(cgpa), 2) AS avg_cgpa'), solution: 'SELECT ROUND(AVG(cgpa), 2) AS avg_cgpa FROM students;', explanation: b('3.09 — NULL CGPAs are ignored by AVG.', '3.09 — AVG NULL CGPA ko ignore karta hai.') }),
  ex({ id: 'm3-e5', module: 3, level: 3, type: 'write', dataset: 'university', tables: ['students'], title: b('Three counts', 'Teen counts'), prompt: b('In one query return: number of students, number of students **with** an email, number of students **without** an email (three columns).', 'Ek query mein: students ki tadaad, email **wale** students, aur **bina** email wale students (teen columns).'), hint: b('COUNT(*) - COUNT(email) gives the missing ones.', 'COUNT(*) - COUNT(email) ghaib wale deta hai.'), solution: 'SELECT COUNT(*), COUNT(email), COUNT(*) - COUNT(email) FROM students;', explanation: b('20, 17, 3. COUNT(email) skips NULLs.', '20, 17, 3. COUNT(email) NULL chhor deta hai.') }),
  ex({ id: 'm3-e6', module: 3, level: 3, type: 'write', dataset: 'university', tables: ['marks'], title: b('Final exam averages', 'Final exam ka ausat'), prompt: b('Return two values rounded to 2 decimals: the average final_exam of students who sat it, and the average when a missing final counts as 0.', 'Do values 2 decimals tak gol: jinhon ne final diya un ka ausat final_exam, aur ausat jab ghaib final ko 0 gina jaye.'), hint: b('ROUND(AVG(final_exam),2), ROUND(AVG(COALESCE(final_exam,0)),2)', 'ROUND(AVG(final_exam),2), ROUND(AVG(COALESCE(final_exam,0)),2)'), solution: 'SELECT ROUND(AVG(final_exam), 2), ROUND(AVG(COALESCE(final_exam, 0)), 2) FROM marks;', explanation: b('34.52 vs 27.44 — the divisor is 31 vs 39.', '34.52 vs 27.44 — taqseem 31 vs 39 se.') }),
  ex({ id: 'm3-e7', module: 3, level: 3, type: 'write', dataset: 'university', tables: ['students'], title: b('Karachi summary', 'Karachi ka khulasa'), prompt: b("For students from **Karachi** only, return: how many there are, how many have a CGPA, and their lowest CGPA.", "Sirf **Karachi** ke students ke liye: kitne hain, kitno ka CGPA hai, aur un ka sab se kam CGPA."), hint: b('WHERE first, then COUNT(*), COUNT(cgpa), MIN(cgpa).', 'Pehle WHERE, phir COUNT(*), COUNT(cgpa), MIN(cgpa).'), solution: "SELECT COUNT(*), COUNT(cgpa), MIN(cgpa) FROM students WHERE city = 'Karachi';", explanation: b('7 students, 6 with CGPA (Danish has none), lowest 2.60.', '7 students, 6 ka CGPA (Danish ka nahi), sab se kam 2.60.') }),
  ex({ id: 'm3-e8', module: 3, level: 4, type: 'write', dataset: 'store', tables: ['order_items'], names: true, title: b('Revenue and items sold', 'Aamdani aur bechi gayi cheezein'), prompt: b('From `order_items`, return **total_revenue** (sum of quantity × unit_price), **units_sold** (sum of quantity) and **avg_line_value** (average of quantity × unit_price, rounded to 2 decimals).', '`order_items` se **total_revenue** (quantity × unit_price ka jor), **units_sold** (quantity ka jor) aur **avg_line_value** (quantity × unit_price ka ausat, 2 decimals tak gol).'), hint: b('Aggregates accept expressions: SUM(quantity * unit_price).', 'Aggregates expressions le sakte hain: SUM(quantity * unit_price).'), solution: 'SELECT SUM(quantity * unit_price) AS total_revenue, SUM(quantity) AS units_sold, ROUND(AVG(quantity * unit_price), 2) AS avg_line_value FROM order_items;', explanation: b('The expression is computed per row, then aggregated.', 'Expression har row ke liye calculate hota hai, phir aggregate.') }),
  ex({ id: 'm3-e9', module: 3, level: 3, type: 'fix', dataset: 'university', tables: ['instructors'], title: b('Fix: who earns the most?', 'Theek karein: sab se zyada kaun kamata hai?'), prompt: b('The goal is the **name and salary** of the highest-paid instructor. The query fails. Rewrite it so it works (without a subquery).', 'Maqsad sab se zyada tankhwah wale instructor ka **name aur salary** hai. Query fail hoti hai. Isay chalne wala banayein (subquery ke baghair).'), starter: 'SELECT name, MAX(salary)\nFROM instructors;', hint: b('Sort by salary and keep one row.', 'Salary se sort karke ek row rakhein.'), solution: 'SELECT name, salary FROM instructors ORDER BY salary DESC LIMIT 1;', explanation: b('An aggregate cannot be mixed with an ungrouped column. ORDER BY … DESC LIMIT 1 returns the whole top row.', 'Aggregate ko be-group column ke saath nahi mila sakte. ORDER BY … DESC LIMIT 1 poori top row deta hai.') }),
  ex({ id: 'm3-e10', module: 3, level: 2, type: 'predict', dataset: 'university', title: b('Predict: COUNT(column)', 'Andaza: COUNT(column)'), prompt: b('2 of the 20 students have dept_id NULL. What does this return?', '20 mein se 2 students ka dept_id NULL hai. Yeh kya dega?'), starter: 'SELECT COUNT(dept_id) FROM students;', options: [b('20', '20'), b('18', '18'), b('2', '2'), b('5', '5')], answer: 1, hint: b('COUNT(column) skips NULLs.', 'COUNT(column) NULL chhor deta hai.'), solution: 'SELECT COUNT(dept_id) FROM students;', explanation: b('18 non-NULL values. (COUNT(DISTINCT dept_id) would be 4.)', '18 non-NULL values. (COUNT(DISTINCT dept_id) 4 hota.)') }),
  ex({ id: 'm3-e11', module: 3, level: 4, type: 'predict', dataset: 'university', title: b('Predict: aggregate of nothing', 'Andaza: khali ka aggregate'), prompt: b('No student lives in Multan. What does this return?', 'Koi student Multan mein nahi rehta. Yeh kya dega?'), starter: "SELECT COUNT(*), SUM(cgpa) FROM students WHERE city = 'Multan';", options: [b('No rows', 'Koi row nahi'), b('One row: 0 and 0', 'Ek row: 0 aur 0'), b('One row: 0 and NULL', 'Ek row: 0 aur NULL'), b('An error', 'Error')], answer: 2, hint: b('Aggregates without GROUP BY always return exactly one row.', 'GROUP BY ke baghair aggregates hamesha bilkul ek row dete hain.'), solution: "SELECT COUNT(*), SUM(cgpa) FROM students WHERE city = 'Multan';", explanation: b('COUNT of nothing is 0; SUM of nothing is NULL.', 'Kuch nahi ka COUNT 0; kuch nahi ka SUM NULL.') }),
  ex({ id: 'm3-e12', module: 3, level: 4, type: 'write', dataset: 'university', tables: ['students'], names: true, title: b('Email coverage %', 'Email coverage %'), prompt: b('Return **email_pct**: the percentage of students who have an email, rounded to 1 decimal (e.g. 85.0).', '**email_pct** dikhayein: jin students ka email hai un ka percentage, 1 decimal tak gol (jaise 85.0).'), hint: b('100.0 * COUNT(email) / COUNT(*) — the 100.0 avoids integer division.', '100.0 * COUNT(email) / COUNT(*) — 100.0 integer division se bachata hai.'), solution: 'SELECT ROUND(100.0 * COUNT(email) / COUNT(*), 1) AS email_pct FROM students;', explanation: b('17/20 = 85.0%. Without 100.0 you would get integer division: 100 * 17 / 20 = 85 works here, but 17 / 20 * 100 = 0!', '17/20 = 85.0%. 100.0 ke baghair integer division: 100 * 17 / 20 = 85 yahan theek hai, lekin 17 / 20 * 100 = 0!') }),
]

const quiz = [
  q(b('Which aggregate does NOT ignore NULL?', 'Kaunsa aggregate NULL ignore NAHI karta?'), [b('SUM(x)', 'SUM(x)'), b('COUNT(*)', 'COUNT(*)'), b('AVG(x)', 'AVG(x)'), b('MAX(x)', 'MAX(x)')], 1, b('COUNT(*) counts rows, regardless of NULLs.', 'COUNT(*) rows ginta hai, NULL ho ya na ho.')),
  q(b('Values: 10, 20, NULL. What is AVG?', 'Values: 10, 20, NULL. AVG kya hai?'), [b('10', '10'), b('15', '15'), b('NULL', 'NULL'), b('30', '30')], 1, b('(10 + 20) / 2.', '(10 + 20) / 2.')),
  q(b('Same values: 10, 20, NULL. What is AVG(COALESCE(x, 0))?', 'Wohi values: 10, 20, NULL. AVG(COALESCE(x, 0)) kya hai?'), [b('10', '10'), b('15', '15'), b('NULL', 'NULL'), b('30', '30')], 0, b('(10 + 20 + 0) / 3 = 10.', '(10 + 20 + 0) / 3 = 10.')),
  q(b('Why does this fail?', 'Yeh kyun fail hota hai?'), [b('MAX needs GROUP BY', 'MAX ko GROUP BY chahiye'), b('city is not aggregated or grouped', 'city na aggregate hai na group'), b('MAX does not work on numbers', 'MAX numbers par nahi chalta'), b('It does not fail', 'Yeh fail nahi hota')], 1, b('Mixing a plain column with an aggregate requires GROUP BY (Module 04).', 'Saada column aur aggregate milane ke liye GROUP BY chahiye (Module 04).'), 'SELECT city, MAX(cgpa) FROM students;'),
  q(b('`COUNT(DISTINCT city)` counts…', '`COUNT(DISTINCT city)` kya ginta hai…'), [b('all rows', 'saari rows'), b('different non-NULL cities', 'mukhtalif non-NULL shehar'), b('cities including NULL', 'NULL samait shehar'), b('rows with duplicate cities', 'duplicate shehar wali rows')], 1, b('Distinct, non-NULL values.', 'Mukhtalif, non-NULL values.')),
  q(b('What is `ROUND(2.675, 1)`?', '`ROUND(2.675, 1)` kya hai?'), [b('2.6', '2.6'), b('2.7', '2.7'), b('3', '3'), b('2.68', '2.68')], 1, b('One decimal place: 2.675 → 2.7.', 'Ek decimal: 2.675 → 2.7.')),
]

export const examOnly: Exercise[] = [
  ex({ id: 'x3-1', module: 3, level: 3, type: 'write', dataset: 'store', tables: ['products'], names: true, title: b('Inventory value', 'Inventory ki qeemat'), prompt: b('Return **total_stock_value** = sum of (cost × stock) over all products, and **avg_margin** = average of (price − cost), rounded to 2 decimals.', '**total_stock_value** = saare products ka (cost × stock) ka jor, aur **avg_margin** = (price − cost) ka ausat, 2 decimals tak gol.'), hint: b('SUM(cost * stock), ROUND(AVG(price - cost), 2)', 'SUM(cost * stock), ROUND(AVG(price - cost), 2)'), solution: 'SELECT SUM(cost * stock) AS total_stock_value, ROUND(AVG(price - cost), 2) AS avg_margin FROM products;', explanation: b('Aggregates over row-level expressions.', 'Row-level expressions par aggregates.') }),
  ex({ id: 'x3-2', module: 3, level: 4, type: 'write', dataset: 'store', tables: ['customers'], title: b('Contact completeness', 'Rabta maloomat'), prompt: b('Return three numbers: total customers, customers with a phone, and the number of **different cities** customers come from.', 'Teen numbers: kul customers, phone wale customers, aur customers kitne **mukhtalif shehron** se hain.'), hint: b('COUNT(*), COUNT(phone), COUNT(DISTINCT city)', 'COUNT(*), COUNT(phone), COUNT(DISTINCT city)'), solution: 'SELECT COUNT(*), COUNT(phone), COUNT(DISTINCT city) FROM customers;', explanation: b('7, 5, 4.', '7, 5, 4.') }),
]

export const m03: Module = {
  id: 3,
  slug: 'aggregate-functions',
  title: b('Aggregate Functions', 'Aggregate Functions'),
  summary: b('Summarise many rows into one value: COUNT, SUM, AVG, MIN, MAX, ROUND and COALESCE — and exactly how NULL changes each result.', 'Bohat si rows ko ek value mein samaitna: COUNT, SUM, AVG, MIN, MAX, ROUND aur COALESCE — aur NULL har result ko kaise badalta hai.'),
  prerequisites: b('Modules 01–02. Remember: NULL means unknown, and WHERE runs before anything is summarised.', 'Modules 01–02. Yaad rahe: NULL ka matlab maloom nahi, aur WHERE khulase se pehle chalta hai.'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

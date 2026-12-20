import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, table, text, visual } from './h'

const lessons: Module['lessons'] = [
  {
    id: 'm7-l1',
    title: b('Scalar subqueries: one value', 'Scalar subqueries: ek value'),
    blocks: [
      text(
        `A **subquery** is a SELECT written inside another SQL statement, in brackets. PostgreSQL runs it to get a value (or a list, or a table) and then uses that in the outer query.

Typical question: "Which students have a CGPA **above the average**?" You cannot write \`WHERE cgpa > AVG(cgpa)\` (aggregates are not allowed in WHERE). Instead, compute the average in a subquery:

\`WHERE cgpa > (SELECT AVG(cgpa) FROM students)\`

A subquery that returns **exactly one row and one column** is a **scalar subquery**. You can use it anywhere a single value fits: with =, <, >, in SELECT, etc.`,
        `**Subquery** ek SELECT hai jo kisi doosre SQL statement ke andar brackets mein likha jata hai. PostgreSQL pehle use chala kar ek value (ya list, ya table) leta hai aur phir bahar wali query mein use karta hai.

Aam sawal: "Kin students ka CGPA **ausat se zyada** hai?" Aap \`WHERE cgpa > AVG(cgpa)\` nahi likh sakte (WHERE mein aggregates mana hain). Is ke bajaye ausat subquery mein nikalein:

\`WHERE cgpa > (SELECT AVG(cgpa) FROM students)\`

Jo subquery **bilkul ek row aur ek column** de woh **scalar subquery** hai. Jahan bhi ek value fit hoti ho wahan use ho sakti hai: =, <, > ke saath, SELECT mein, waghera.`,
      ),
      visual('subquery-flow'),
      example({
        title: b('Above-average students', 'Ausat se behtar students'),
        problem: b('Show students whose CGPA is above the overall average.', 'Woh students jin ka CGPA kul ausat se zyada ho.'),
        sql: 'SELECT first_name, cgpa\nFROM students\nWHERE cgpa > (SELECT AVG(cgpa) FROM students)\nORDER BY cgpa DESC;',
        lines: [
          ['(SELECT AVG(cgpa) FROM students)', 'runs once → 3.0865 (shown as 3.09)', 'ek dafa chalti hai → 3.0865 (3.09 dikhta hai)'],
          ['WHERE cgpa > …', 'outer query compares every row with that one number', 'bahar wali query har row ko us ek number se compare karti hai'],
        ],
        why: b('9 students: Ayesha 3.92, Fatima 3.80, Amna 3.75, Sara 3.60, Hira 3.55, Ali 3.45, Omar 3.25, Nida 3.15, Zainab 3.10. Rizwan (3.00) is below 3.09.', '9 students: Ayesha 3.92, Fatima 3.80, Amna 3.75, Sara 3.60, Hira 3.55, Ali 3.45, Omar 3.25, Nida 3.15, Zainab 3.10. Rizwan (3.00) 3.09 se kam hai.'),
      }),
      example({
        title: b('Who earns the maximum?', 'Sab se zyada kaun kamata hai?'),
        problem: b('Show the instructor(s) with the highest salary.', 'Sab se zyada salary wale instructor(s).'),
        sql: 'SELECT name, salary\nFROM instructors\nWHERE salary = (SELECT MAX(salary) FROM instructors);',
        lines: [['= (SELECT MAX(salary) …)', 'scalar subquery used with =', 'scalar subquery = ke saath'],],
        why: b('Dr. Ayesha Khan, 250000. If two people shared the maximum, both would appear — unlike ORDER BY … LIMIT 1.', 'Dr. Ayesha Khan, 250000. Agar do log barabar zyada hote to dono aate — ORDER BY … LIMIT 1 ke baraks.'),
      }),
      mistake("SELECT first_name FROM students\nWHERE city = (SELECT city FROM students WHERE dept_id = 1);", "SELECT first_name FROM students\nWHERE city IN (SELECT city FROM students WHERE dept_id = 1);", 'ERROR 21000: more than one row returned by a subquery used as an expression. "=" needs one value; dept 1 has 7 students. Use IN for a list.', 'ERROR 21000: more than one row returned by a subquery used as an expression. "=" ko ek value chahiye; dept 1 ke 7 students hain. List ke liye IN use karein.'),
      note('tip', 'If a scalar subquery returns zero rows, its value is NULL — so `cgpa > (empty subquery)` is never true and the outer query returns nothing, without an error.', 'Agar scalar subquery zero rows de to us ki value NULL hoti hai — to `cgpa > (khaali subquery)` kabhi sach nahi hota aur bahar wali query bina error ke kuch nahi deti.'),
      check(b('What must a subquery used with `>` return?', '`>` ke saath use hone wali subquery kya de?'), [b('Any number of rows', 'Kitni bhi rows'), b('At most one row with one column', 'Zyada se zyada ek row aur ek column'), b('A whole table', 'Poora table'), b('Exactly two columns', 'Bilkul do columns')], 1, b('Otherwise error 21000 (more rows) or 42601 (more columns).', 'Warna error 21000 (zyada rows) ya 42601 (zyada columns).')),
    ],
  },
  {
    id: 'm7-l2',
    title: b('IN, NOT IN and the NULL trap', 'IN, NOT IN aur NULL ka jaal'),
    blocks: [
      text(
        `When the subquery returns a **list** (one column, many rows), use **IN** or **NOT IN**.

\`WHERE dept_id IN (SELECT dept_id FROM departments WHERE building = 'Block C')\` → students of Mathematics and Physics (both in Block C): Hamza, Sara, Amna.

**The NOT IN + NULL trap.** \`x NOT IN (1, 2, NULL)\` means \`x <> 1 AND x <> 2 AND x <> NULL\`. The last part is **unknown**, so the whole condition is never true. **If the subquery returns even one NULL, NOT IN returns no rows at all.**`,
        `Jab subquery ek **list** de (ek column, kai rows), to **IN** ya **NOT IN** use karein.

\`WHERE dept_id IN (SELECT dept_id FROM departments WHERE building = 'Block C')\` → Mathematics aur Physics (dono Block C mein) ke students: Hamza, Sara, Amna.

**NOT IN + NULL ka jaal.** \`x NOT IN (1, 2, NULL)\` ka matlab hai \`x <> 1 AND x <> 2 AND x <> NULL\`. Aakhri hissa **unknown** hai, to poori condition kabhi sach nahi hoti. **Agar subquery ek bhi NULL de, to NOT IN koi row nahi deta.**`,
      ),
      visual('null-logic'),
      example({
        title: b('NOT IN returns nothing — and it is not an error', 'NOT IN kuch nahi deta — aur yeh error nahi'),
        problem: b('Find departments that have no students.', 'Woh departments jin ka koi student nahi.'),
        sql: 'SELECT dept_name\nFROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM students);',
        lines: [['(SELECT dept_id FROM students)', 'contains NULL (Danish and Nida have no department)', 'is mein NULL hai (Danish aur Nida ka department nahi)']],
        why: b('0 rows, although Physics clearly has no students. Every comparison with the NULL is unknown, so no department passes.', '0 rows, halankeh Physics ka saaf tor par koi student nahi. NULL ke saath har muqabla unknown hai, to koi department pass nahi hota.'),
      }),
      example({
        title: b('Two correct fixes', 'Do sahi ilaaj'),
        problem: b('Same question, done safely.', 'Wahi sawal, mehfooz tareeqe se.'),
        sql: "-- Fix 1: remove NULLs inside the subquery\nSELECT dept_name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM students WHERE dept_id IS NOT NULL);\n\n-- Fix 2: NOT EXISTS (NULL-safe by design)\nSELECT d.dept_name FROM departments d\nWHERE NOT EXISTS (SELECT 1 FROM students s WHERE s.dept_id = d.dept_id);",
        lines: [
          ['WHERE dept_id IS NOT NULL', 'the list no longer contains NULL', 'list mein ab NULL nahi'],
          ['NOT EXISTS (…)', 'asks "is there any matching row?" — NULLs simply never match', 'poochta hai "koi milti row hai?" — NULLs bas kabhi match nahi karte'],
        ],
        why: b('Both return Physics. The lab shows results for each statement separately.', 'Dono Physics dete hain. Lab har statement ka result alag dikhata hai.'),
      }),
      note('exam', 'Same trap in another table: `instructors WHERE instructor_id NOT IN (SELECT instructor_id FROM courses)` returns 0 rows because BA201 has a NULL instructor_id — even though Dr. Zara Hussain teaches nothing.', 'Doosre table mein bhi yahi jaal: `instructors WHERE instructor_id NOT IN (SELECT instructor_id FROM courses)` 0 rows deta hai kyunke BA201 ka instructor_id NULL hai — halankeh Dr. Zara Hussain kuch nahi parhatin.'),
      mistake("SELECT first_name FROM students\nWHERE dept_id IN (SELECT dept_id, dept_name FROM departments);", "SELECT first_name FROM students\nWHERE dept_id IN (SELECT dept_id FROM departments);", 'ERROR 42601: subquery has too many columns. IN compares one value with a one-column list.', 'ERROR 42601: subquery has too many columns. IN ek value ko ek column wali list se compare karta hai.'),
      check(b('A NOT IN subquery returns the values 3, 7 and NULL. How many rows can the outer query return?', 'NOT IN subquery 3, 7 aur NULL deti hai. Bahar wali query kitni rows de sakti hai?'), [b('All rows except 3 and 7', '3 aur 7 ke ilawa saari'), b('None', 'Koi nahi'), b('Only NULL rows', 'Sirf NULL rows'), b('An error', 'Error')], 1, b('x <> NULL is unknown for every x.', 'Har x ke liye x <> NULL unknown hai.')),
    ],
  },
  {
    id: 'm7-l3',
    title: b('EXISTS, NOT EXISTS and correlated subqueries', 'EXISTS, NOT EXISTS aur correlated subqueries'),
    blocks: [
      text(
        `A **non-correlated** subquery is independent: it can run on its own and runs once (e.g. \`SELECT AVG(cgpa) FROM students\`).

A **correlated** subquery refers to a column of the **outer** query, so it is re-evaluated for **each outer row**:

\`\`\`
SELECT s.first_name, s.dept_id, s.cgpa
FROM students s
WHERE s.cgpa > (SELECT AVG(x.cgpa) FROM students x WHERE x.dept_id = s.dept_id);
\`\`\`
For each student \`s\`, the inner query computes the average **of that student’s department**. Copy the subquery alone into the Lab and it fails ("missing FROM-clause entry for table s") — that is how you recognise a correlated subquery.`,
        `**Non-correlated** subquery azaad hoti hai: akeli chal sakti hai aur ek dafa chalti hai (jaise \`SELECT AVG(cgpa) FROM students\`).

**Correlated** subquery **bahar wali** query ke kisi column ka hawala deti hai, is liye **har bahar wali row** ke liye dobara chalti hai:

\`\`\`
SELECT s.first_name, s.dept_id, s.cgpa
FROM students s
WHERE s.cgpa > (SELECT AVG(x.cgpa) FROM students x WHERE x.dept_id = s.dept_id);
\`\`\`
Har student \`s\` ke liye andar wali query **usi student ke department** ka ausat nikalti hai. Subquery ko akela Lab mein chalayein to fail hoti hai ("missing FROM-clause entry for table s") — isi se correlated subquery pehchani jati hai.`,
      ),
      visual('subquery-flow', { correlated: true }),
      example({
        title: b('Above their own department’s average', 'Apne department ke ausat se behtar'),
        problem: b('Students whose CGPA beats the average of their own department.', 'Woh students jin ka CGPA apne department ke ausat se zyada ho.'),
        sql: 'SELECT s.first_name, s.dept_id, s.cgpa\nFROM students s\nWHERE s.cgpa > (SELECT AVG(x.cgpa)\n                FROM students x\n                WHERE x.dept_id = s.dept_id)\nORDER BY s.dept_id, s.first_name;',
        lines: [
          ['WHERE x.dept_id = s.dept_id', 'the link to the outer row makes it correlated', 'bahar wali row se yeh rabta ise correlated banata hai'],
        ],
        why: b('9 rows: dept 1 Ali, Ayesha, Fatima (avg 3.12); dept 2 Hira, Omar (2.99); dept 3 Amna, Sara (3.25); dept 4 Mehwish, Zainab (2.97). Nida (no department) is missing: x.dept_id = NULL never matches, so her average is NULL.', '9 rows: dept 1 Ali, Ayesha, Fatima (avg 3.12); dept 2 Hira, Omar (2.99); dept 3 Amna, Sara (3.25); dept 4 Mehwish, Zainab (2.97). Nida (bina department) nahi: x.dept_id = NULL kabhi match nahi hota, to us ka ausat NULL hai.'),
      }),
      syntax('WHERE EXISTS (SELECT 1 FROM t WHERE t.fk = outer.pk)', [
        ['EXISTS (…)', 'true if the subquery returns at least one row; the selected columns do not matter', 'sach agar subquery kam az kam ek row de; select kiye columns se farq nahi parta'],
        ['SELECT 1', 'a convention: we only care whether a row exists', 'riwayat: hamein sirf yeh dekhna hai ke row hai ya nahi'],
        ['NOT EXISTS', 'true if the subquery returns no rows — the NULL-safe way to find "missing" records', 'sach agar subquery koi row na de — "ghaib" records dhoondne ka NULL-safe tareeqa'],
      ]),
      example({
        title: b('EXISTS: students taking Database Systems', 'EXISTS: Database Systems lene wale students'),
        problem: b('Which students are enrolled in CS301?', 'Kaunse students CS301 mein enrolled hain?'),
        sql: "SELECT s.first_name\nFROM students s\nWHERE EXISTS (SELECT 1 FROM enrollments e\n              WHERE e.student_id = s.student_id\n                AND e.course_id = 'CS301')\nORDER BY s.first_name;",
        lines: [['e.student_id = s.student_id', 'correlated link', 'correlated rabta']],
        why: b('Ali, Ayesha, Fatima, Rizwan, Saad and Usman — the 6 CS301 enrollments. Each student appears once even if they had several matching rows.', 'Ali, Ayesha, Fatima, Rizwan, Saad aur Usman — CS301 ki 6 enrollments. Har student ek dafa aata hai chahe kai rows milti hon.'),
      }),
      table(b('Choosing between the forms', 'Kaunsi shakal kab'), ['Need', 'Use'], [
        ['compare with one computed value', 'scalar subquery with = < >'],
        ['value is in a list', 'IN (subquery)'],
        ['value is not in a list', 'NOT EXISTS, or NOT IN with IS NOT NULL inside'],
        ['"has at least one related row"', 'EXISTS'],
        ['per-row comparison (own group)', 'correlated subquery'],
      ]),
      check(b('Which subquery is correlated?', 'Kaunsi subquery correlated hai?'), [b('(SELECT MAX(salary) FROM instructors)', '(SELECT MAX(salary) FROM instructors)'), b('(SELECT COUNT(*) FROM courses c WHERE c.instructor_id = i.instructor_id)', '(SELECT COUNT(*) FROM courses c WHERE c.instructor_id = i.instructor_id)'), b("(SELECT dept_id FROM departments WHERE building = 'Block A')", "(SELECT dept_id FROM departments WHERE building = 'Block A')"), b('(SELECT AVG(cgpa) FROM students)', '(SELECT AVG(cgpa) FROM students)')], 1, b('It uses i.instructor_id from the outer query.', 'Yeh bahar wali query ka i.instructor_id use karti hai.')),
    ],
  },
  {
    id: 'm7-l4',
    title: b('Subqueries in FROM and in SELECT', 'FROM aur SELECT mein subqueries'),
    blocks: [
      text(
        `**In FROM (derived table):** the subquery produces a temporary table that the outer query reads. It **must have an alias** in PostgreSQL versions before 16; giving one is always good practice. Use it to aggregate an aggregate, e.g. "average number of courses per student":

\`\`\`
SELECT ROUND(AVG(n), 2)
FROM (SELECT student_id, COUNT(*) AS n
      FROM enrollments GROUP BY student_id) AS per_student;
\`\`\`
→ 2.33 (42 enrollments / 18 students). Writing \`AVG(COUNT(*))\` directly fails: "aggregate function calls cannot be nested".

**In SELECT:** a scalar subquery per row, often correlated: \`(SELECT COUNT(*) FROM students s WHERE s.dept_id = d.dept_id) AS n\`. It must return one value per row.`,
        `**FROM mein (derived table):** subquery ek aarzi table banati hai jise bahar wali query parhti hai. PostgreSQL 16 se pehle ke versions mein is ka **alias zaroori** tha; dena hamesha achi aadat hai. Aggregate ka aggregate nikalne ke liye use karein, jaise "har student ke courses ka ausat":

\`\`\`
SELECT ROUND(AVG(n), 2)
FROM (SELECT student_id, COUNT(*) AS n
      FROM enrollments GROUP BY student_id) AS per_student;
\`\`\`
→ 2.33 (42 enrollments / 18 students). Seedha \`AVG(COUNT(*))\` likhna fail hota hai: "aggregate function calls cannot be nested".

**SELECT mein:** har row ke liye ek scalar subquery, aksar correlated: \`(SELECT COUNT(*) FROM students s WHERE s.dept_id = d.dept_id) AS n\`. Har row ke liye ek value deni chahiye.`,
      ),
      example({
        title: b('Subquery in SELECT', 'SELECT mein subquery'),
        problem: b('Each department with its number of students, without GROUP BY.', 'Har department aur us ke students ki tadaad, GROUP BY ke baghair.'),
        sql: 'SELECT d.dept_name,\n       (SELECT COUNT(*) FROM students s WHERE s.dept_id = d.dept_id) AS students\nFROM departments d\nORDER BY d.dept_id;',
        lines: [['(SELECT COUNT(*) … WHERE s.dept_id = d.dept_id)', 'runs once per department row', 'har department row ke liye ek dafa chalti hai']],
        why: b('CS 7, EE 4, Maths 3, BA 4, Physics 0. COUNT over zero rows is 0, so Physics is handled naturally.', 'CS 7, EE 4, Maths 3, BA 4, Physics 0. Zero rows par COUNT 0 hota hai, to Physics khud ba khud theek aata hai.'),
      }),
      example({
        title: b('Derived table + filter on an aggregate', 'Derived table + aggregate par filter'),
        problem: b('Students taking 4 or more courses (IN + GROUP BY inside).', '4 ya zyada courses lene wale students (andar IN + GROUP BY).'),
        sql: 'SELECT first_name, last_name\nFROM students\nWHERE student_id IN (SELECT student_id\n                     FROM enrollments\n                     GROUP BY student_id\n                     HAVING COUNT(*) >= 4)\nORDER BY first_name;',
        lines: [['HAVING COUNT(*) >= 4', 'the inner query returns a list of student ids', 'andar wali query student ids ki list deti hai']],
        why: b('Ali Hassan, Ayesha Siddiqui, Fatima Noor (4 each).', 'Ali Hassan, Ayesha Siddiqui, Fatima Noor (4-4).'),
      }),
      text(
        `**Common subquery errors**
- *more than one row returned by a subquery used as an expression* (21000) → use IN, or make it return one value (MAX, LIMIT 1 with ORDER BY, a tighter WHERE).
- *subquery has too many columns* (42601) → select one column.
- *subquery in FROM must have an alias* → older PostgreSQL; add \`AS t\`.
- *missing FROM-clause entry for table "s"* → you ran a correlated subquery alone, or misspelled the outer alias.
- NOT IN returning nothing → NULL in the list.`,
        `**Subqueries ke aam errors**
- *more than one row returned by a subquery used as an expression* (21000) → IN use karein, ya ek value lautayein (MAX, ORDER BY ke saath LIMIT 1, zyada sakht WHERE).
- *subquery has too many columns* (42601) → ek column select karein.
- *subquery in FROM must have an alias* → purana PostgreSQL; \`AS t\` lagayein.
- *missing FROM-clause entry for table "s"* → correlated subquery akeli chalayi, ya bahar wala alias ghalat likha.
- NOT IN kuch na de → list mein NULL hai.`,
      ),
      check(b('Why use a subquery in FROM for "average number of courses per student"?', '"Har student ke courses ka ausat" ke liye FROM mein subquery kyun?'), [b('Because AVG(COUNT(*)) is not allowed — aggregates cannot be nested', 'Kyunke AVG(COUNT(*)) mana hai — aggregates nest nahi hote'), b('Because it is faster', 'Kyunke tez hai'), b('Because GROUP BY is not allowed in subqueries', 'Kyunke subqueries mein GROUP BY mana hai'), b('It is not needed', 'Zaroorat nahi')], 0, b('First count per student, then average those counts.', 'Pehle har student ka count, phir un counts ka ausat.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({ id: 'm7-e1', module: 7, level: 1, type: 'write', dataset: 'store', tables: ['products'], title: b('Above-average price', 'Ausat se mehngi'), prompt: b('Show `name` and `price` of products priced **above the average price**.', 'Jin products ki qeemat **ausat qeemat se zyada** hai un ka `name` aur `price`.'), hint: b('WHERE price > (SELECT AVG(price) FROM products)', 'WHERE price > (SELECT AVG(price) FROM products)'), solution: 'SELECT name, price FROM products WHERE price > (SELECT AVG(price) FROM products);', explanation: b('Average 216.25 → 5 products (Tapal, Surf Excel, Harpic, Colgate Imported, Dettol).', 'Ausat 216.25 → 5 products (Tapal, Surf Excel, Harpic, Colgate Imported, Dettol).') }),
  ex({ id: 'm7-e2', module: 7, level: 2, type: 'write', dataset: 'university', tables: ['students'], title: b('Top student', 'Sab se acha student'), prompt: b('Show `first_name` and `cgpa` of the student(s) with the **highest CGPA**, using a subquery.', 'Sab se **zyada CGPA** wale student(s) ka `first_name` aur `cgpa`, subquery ke saath.'), hint: b('= (SELECT MAX(cgpa) FROM students)', '= (SELECT MAX(cgpa) FROM students)'), solution: 'SELECT first_name, cgpa FROM students WHERE cgpa = (SELECT MAX(cgpa) FROM students);', explanation: b('Ayesha, 3.92.', 'Ayesha, 3.92.') }),
  ex({ id: 'm7-e3', module: 7, level: 2, type: 'write', dataset: 'university', tables: ['students', 'departments'], title: b('Students in Block C', 'Block C ke students'), prompt: b("Using **IN** with a subquery, show `first_name` of students whose department is in building **'Block C'**.", "Subquery ke saath **IN** use kar ke un students ka `first_name` jin ka department **'Block C'** building mein ho."), hint: b("dept_id IN (SELECT dept_id FROM departments WHERE building = 'Block C')", "dept_id IN (SELECT dept_id FROM departments WHERE building = 'Block C')"), solution: "SELECT first_name FROM students WHERE dept_id IN (SELECT dept_id FROM departments WHERE building = 'Block C');", explanation: b('Hamza, Sara, Amna (Mathematics). Physics is also in Block C but has no students.', 'Hamza, Sara, Amna (Mathematics). Physics bhi Block C mein hai lekin us ke students nahi.') }),
  ex({ id: 'm7-e4', module: 7, level: 3, type: 'fix', dataset: 'university', tables: ['instructors', 'courses'], title: b('Fix: NOT IN finds nobody', 'Theek karein: NOT IN kisi ko nahi dhoondta'), prompt: b('Should list instructors who teach **no course** (answer: Dr. Zara Hussain), but returns 0 rows. Fix it.', 'Jo instructors **koi course nahi** parhate (jawab: Dr. Zara Hussain) dikhane chahiyein, lekin 0 rows aati hain. Theek karein.'), starter: 'SELECT name\nFROM instructors\nWHERE instructor_id NOT IN (SELECT instructor_id FROM courses);', hint: b('BA201 has a NULL instructor_id.', 'BA201 ka instructor_id NULL hai.'), solution: 'SELECT name FROM instructors WHERE instructor_id NOT IN (SELECT instructor_id FROM courses WHERE instructor_id IS NOT NULL);', explanation: b('Filter NULLs in the subquery, or rewrite with NOT EXISTS. Both are accepted because the result is compared.', 'Subquery mein NULLs hatayein, ya NOT EXISTS se dobara likhein. Dono qabool hain kyunke result compare hota hai.') }),
  ex({ id: 'm7-e5', module: 7, level: 3, type: 'write', dataset: 'store', tables: ['customers', 'orders'], title: b('Customers who never ordered', 'Kabhi order na dene wale'), prompt: b('Using **NOT EXISTS**, show `name` of customers with no orders.', '**NOT EXISTS** se un customers ka `name` jin ke koi orders nahi.'), hint: b('NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)', 'NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id)'), solution: 'SELECT c.name FROM customers c WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);', explanation: b('Noor Fatima and Asad Umar.', 'Noor Fatima aur Asad Umar.') }),
  ex({ id: 'm7-e6', module: 7, level: 4, type: 'write', dataset: 'company', tables: ['employees'], title: b('Above department average', 'Department ausat se zyada'), prompt: b('Correlated subquery: show `name`, `department` and `salary` of employees earning **more than the average salary of their own department**.', 'Correlated subquery: woh employees jo **apne department ki ausat salary se zyada** kamate hain — `name`, `department`, `salary`.'), hint: b('salary > (SELECT AVG(x.salary) FROM employees x WHERE x.department = e.department)', 'salary > (SELECT AVG(x.salary) FROM employees x WHERE x.department = e.department)'), solution: 'SELECT e.name, e.department, e.salary FROM employees e WHERE e.salary > (SELECT AVG(x.salary) FROM employees x WHERE x.department = e.department);', explanation: b('Misbah Ul Haq, Babar Azam (Technology), Wasim Akram (Finance), Nida Dar (HR). The CEO equals his own average, so he is not "greater".', 'Misbah Ul Haq, Babar Azam (Technology), Wasim Akram (Finance), Nida Dar (HR). CEO apne ausat ke barabar hai, "zyada" nahi.') }),
  ex({ id: 'm7-e7', module: 7, level: 3, type: 'write', dataset: 'university', tables: ['enrollments'], names: true, title: b('Average load', 'Ausat bojh'), prompt: b('Using a subquery in FROM, show **avg_courses** = average number of enrollments per student (only students who have enrollments), rounded to 2 decimals.', 'FROM mein subquery se **avg_courses** = har student ki enrollments ka ausat (sirf enrolled students), 2 decimals tak gol.'), hint: b('SELECT ROUND(AVG(n), 2) AS avg_courses FROM (SELECT student_id, COUNT(*) AS n FROM enrollments GROUP BY student_id) t', 'SELECT ROUND(AVG(n), 2) AS avg_courses FROM (SELECT student_id, COUNT(*) AS n FROM enrollments GROUP BY student_id) t'), solution: 'SELECT ROUND(AVG(n), 2) AS avg_courses FROM (SELECT student_id, COUNT(*) AS n FROM enrollments GROUP BY student_id) AS t;', explanation: b('2.33.', '2.33.') }),
  ex({ id: 'm7-e8', module: 7, level: 3, type: 'write', dataset: 'university', tables: ['departments', 'instructors'], ordered: true, names: true, title: b('Count in SELECT', 'SELECT mein ginti'), prompt: b('Show every `dept_name` and **instructors** = number of instructors in it, using a **subquery in SELECT**. Order by dept_name.', 'Har `dept_name` aur **instructors** = us mein instructors ki tadaad, **SELECT mein subquery** se. dept_name ki tarteeb.'), hint: b('(SELECT COUNT(*) FROM instructors i WHERE i.dept_id = d.dept_id) AS instructors', '(SELECT COUNT(*) FROM instructors i WHERE i.dept_id = d.dept_id) AS instructors'), solution: 'SELECT d.dept_name, (SELECT COUNT(*) FROM instructors i WHERE i.dept_id = d.dept_id) AS instructors FROM departments d ORDER BY d.dept_name;', explanation: b('A correlated scalar subquery per department.', 'Har department ke liye correlated scalar subquery.') }),
  ex({ id: 'm7-e9', module: 7, level: 3, type: 'fix', dataset: 'university', tables: ['students'], title: b('Fix: more than one row', 'Theek karein: ek se zyada row'), prompt: b('Should show students who live in the **same city as any student of department 1**. Fix the error.', 'Woh students jo department 1 ke **kisi bhi student ke shehar** mein rehte hain. Error theek karein.'), starter: 'SELECT first_name, city\nFROM students\nWHERE city = (SELECT city FROM students WHERE dept_id = 1);', hint: b('The subquery returns 7 cities.', 'Subquery 7 shehar deti hai.'), solution: 'SELECT first_name, city FROM students WHERE city IN (SELECT city FROM students WHERE dept_id = 1);', explanation: b('Use IN for a multi-row subquery.', 'Kai rows wali subquery ke liye IN.') }),
  ex({ id: 'm7-e10', module: 7, level: 2, type: 'predict', dataset: 'university', title: b('Predict: NOT IN with NULL', 'Andaza: NULL ke saath NOT IN'), prompt: b('students.dept_id contains NULL for two students. How many rows?', 'students.dept_id mein do students ke liye NULL hai. Kitni rows?'), starter: 'SELECT dept_name FROM departments\nWHERE dept_id NOT IN (SELECT dept_id FROM students);', options: [b('0', '0'), b('1 (Physics)', '1 (Physics)'), b('5', '5'), b('Error', 'Error')], answer: 0, hint: b('x <> NULL is unknown.', 'x <> NULL unknown hai.'), solution: 'SELECT dept_name FROM departments WHERE dept_id NOT IN (SELECT dept_id FROM students);', explanation: b('0 rows — the NULL poisons NOT IN.', '0 rows — NULL, NOT IN ko kharab kar deta hai.') }),
  ex({ id: 'm7-e11', module: 7, level: 4, type: 'write', dataset: 'store', tables: ['products'], ordered: true, title: b('Most expensive in each category', 'Har category ki sab se mehngi'), prompt: b('Correlated subquery: show `name`, `category_id`, `price` of the most expensive product **in each category**. Order by category_id.', 'Correlated subquery: **har category** ki sab se mehngi product ka `name`, `category_id`, `price`. category_id ki tarteeb.'), hint: b('price = (SELECT MAX(x.price) FROM products x WHERE x.category_id = p.category_id)', 'price = (SELECT MAX(x.price) FROM products x WHERE x.category_id = p.category_id)'), solution: 'SELECT p.name, p.category_id, p.price FROM products p WHERE p.price = (SELECT MAX(x.price) FROM products x WHERE x.category_id = p.category_id) ORDER BY p.category_id;', explanation: b('Colgate Imported (1), Tapal (2), Lays (3), Surf Excel (4). The product with NULL category matches nothing.', 'Colgate Imported (1), Tapal (2), Lays (3), Surf Excel (4). NULL category wali product kisi se match nahi karti.') }),
  ex({ id: 'm7-e12', module: 7, level: 5, type: 'write', dataset: 'university', tables: ['students'], title: b('Departments above the university average', 'University ausat se behtar departments'), prompt: b('Show `dept_id` and average CGPA (rounded to 2) of departments whose average CGPA is **higher than the average CGPA of all students**. Ignore students with no department.', 'Woh departments jin ka ausat CGPA **tamam students ke ausat CGPA se zyada** ho: `dept_id` aur ausat CGPA (2 tak gol). Bina department wale students ko nazar andaz karein.'), hint: b('GROUP BY dept_id HAVING AVG(cgpa) > (SELECT AVG(cgpa) FROM students)', 'GROUP BY dept_id HAVING AVG(cgpa) > (SELECT AVG(cgpa) FROM students)'), solution: 'SELECT dept_id, ROUND(AVG(cgpa), 2) FROM students WHERE dept_id IS NOT NULL GROUP BY dept_id HAVING AVG(cgpa) > (SELECT AVG(cgpa) FROM students);', explanation: b('Departments 1 (3.12) and 3 (3.25). A scalar subquery can be used inside HAVING.', 'Departments 1 (3.12) aur 3 (3.25). Scalar subquery HAVING ke andar bhi use ho sakti hai.') }),
]

const quiz = [
  q(b('A scalar subquery returns…', 'Scalar subquery kya deti hai…'), [b('many rows', 'kai rows'), b('one row, one column', 'ek row, ek column'), b('a table with an alias', 'alias wala table'), b('a boolean only', 'sirf boolean')], 1, b('One single value.', 'Ek akeli value.')),
  q(b('Error 21000 "more than one row returned by a subquery used as an expression" is fixed by…', 'Error 21000 "more than one row returned by a subquery used as an expression" ka ilaaj…'), [b('adding DISTINCT to the outer query', 'bahar wali query mein DISTINCT'), b('using IN instead of =, or making the subquery return one value', '= ki jagah IN, ya subquery se ek value lautana'), b('adding an alias', 'alias lagana'), b('using HAVING', 'HAVING use karna')], 1, b('= needs one value.', '= ko ek value chahiye.')),
  q(b('Why is NOT EXISTS safer than NOT IN?', 'NOT EXISTS, NOT IN se zyada mehfooz kyun hai?'), [b('It is always faster', 'Hamesha tez hai'), b('NULLs in the subquery do not make it return nothing', 'Subquery ke NULLs ki wajah se yeh khaali nahi hota'), b('It allows several columns', 'Kai columns allow karta hai'), b('It sorts results', 'Results sort karta hai')], 1, b('NOT EXISTS only checks whether matching rows exist.', 'NOT EXISTS sirf dekhta hai ke milti rows hain ya nahi.')),
  q(b('A correlated subquery…', 'Correlated subquery…'), [b('runs once', 'ek dafa chalti hai'), b('refers to a column of the outer query and is evaluated per outer row', 'bahar wali query ka column use karti hai aur har bahar wali row ke liye chalti hai'), b('must be in FROM', 'FROM mein honi chahiye'), b('cannot use aggregates', 'aggregates use nahi kar sakti')], 1, b('Example: WHERE x.dept_id = s.dept_id.', 'Misaal: WHERE x.dept_id = s.dept_id.')),
  q(b('Which is valid?', 'Kaunsa sahi hai?'), [b('SELECT AVG(COUNT(*)) FROM enrollments GROUP BY student_id', 'SELECT AVG(COUNT(*)) FROM enrollments GROUP BY student_id'), b('SELECT AVG(n) FROM (SELECT COUNT(*) AS n FROM enrollments GROUP BY student_id) t', 'SELECT AVG(n) FROM (SELECT COUNT(*) AS n FROM enrollments GROUP BY student_id) t'), b('SELECT * FROM students WHERE cgpa > AVG(cgpa)', 'SELECT * FROM students WHERE cgpa > AVG(cgpa)'), b('SELECT * FROM students WHERE dept_id IN (SELECT dept_id, dept_name FROM departments)', 'SELECT * FROM students WHERE dept_id IN (SELECT dept_id, dept_name FROM departments)')], 1, b('Derived table, then aggregate.', 'Derived table, phir aggregate.')),
  q(b('`WHERE EXISTS (SELECT 1 FROM …)` — what does the 1 mean?', '`WHERE EXISTS (SELECT 1 FROM …)` — 1 ka matlab?'), [b('Return only one row', 'Sirf ek row'), b('Nothing special: EXISTS only checks if any row is returned', 'Kuch khaas nahi: EXISTS sirf dekhta hai ke koi row aati hai ya nahi'), b('Column number 1', 'Column number 1'), b('TRUE', 'TRUE')], 1, b('SELECT * or SELECT 1 behave the same inside EXISTS.', 'EXISTS ke andar SELECT * ya SELECT 1 ek jaisa hai.')),
]

export const examOnly: Exercise[] = [
  ex({ id: 'x7-1', module: 7, level: 4, type: 'write', dataset: 'university', tables: ['instructors'], ordered: true, title: b('Above-average salaries', 'Ausat se zyada tankhwah'), prompt: b('Show `name` and `salary` of instructors earning **more than the average instructor salary**, highest first.', 'Jo instructors **ausat instructor salary se zyada** kamate hain un ka `name` aur `salary`, zyada pehle.'), hint: b('Scalar subquery with AVG.', 'AVG ke saath scalar subquery.'), solution: 'SELECT name, salary FROM instructors WHERE salary > (SELECT AVG(salary) FROM instructors) ORDER BY salary DESC;', explanation: b('Average 191,875 → Ayesha Khan, Sana Mirza, Bilal Ahmed, Zara Hussain, Kamran Ali.', 'Ausat 191,875 → Ayesha Khan, Sana Mirza, Bilal Ahmed, Zara Hussain, Kamran Ali.') }),
  ex({ id: 'x7-2', module: 7, level: 4, type: 'write', dataset: 'store', tables: ['products', 'order_items'], title: b('Never sold', 'Kabhi nahi bikay'), prompt: b('Show `name` and `stock` of products that appear in **no order** (use a subquery).', 'Woh products jo **kisi order** mein nahi (subquery use karein): `name` aur `stock`.'), hint: b('NOT EXISTS or NOT IN (order_items.product_id has no NULLs here).', 'NOT EXISTS ya NOT IN (yahan order_items.product_id mein NULL nahi).'), solution: 'SELECT p.name, p.stock FROM products p WHERE NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.product_id);', explanation: b('Dettol Handwash (40) and Harpic 500ml (0).', 'Dettol Handwash (40) aur Harpic 500ml (0).') }),
]

export const m07: Module = {
  id: 7,
  slug: 'subqueries',
  title: b('Subqueries', 'Subqueries'),
  summary: b('Queries inside queries: scalar, IN / NOT IN (and the NULL trap), EXISTS / NOT EXISTS, correlated vs non-correlated, and subqueries in FROM and SELECT.', 'Query ke andar query: scalar, IN / NOT IN (aur NULL ka jaal), EXISTS / NOT EXISTS, correlated vs non-correlated, aur FROM aur SELECT mein subqueries.'),
  prerequisites: b('Modules 02–06.', 'Modules 02–06.'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

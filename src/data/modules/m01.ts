import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, table, text, visual } from './h'

const lessons: Module['lessons'] = [
  {
    id: 'm1-l1',
    title: b('Databases, tables and your first SELECT', 'Database, tables aur aap ka pehla SELECT'),
    blocks: [
      text(
        `**What is a database?** A database is an organised collection of data that a program called a **DBMS** (Database Management System) stores and protects for you. PostgreSQL is a DBMS. Instead of keeping student records in scattered Excel files, a university keeps them in one database so that many people can read and change them safely at the same time.

**What is a table?** Inside a relational database, data lives in **tables**. A table looks like a spreadsheet:
- a **column** (also called attribute or field) is one kind of information, e.g. \`city\`. Every column has a **data type** (number, text, date…).
- a **row** (also called record or tuple) is one item, e.g. one student.
- every table has a **name**, e.g. \`students\`.

**What is SQL?** SQL (Structured Query Language) is the language you use to talk to the DBMS. You do not tell PostgreSQL *how* to find the data — you describe *what* you want, and it figures out how. Reading data is done with the \`SELECT\` statement.`,
        `**Database kya hai?** Database data ka ek munazzam (organised) majmooa hai jise ek program — **DBMS** (Database Management System) — aap ke liye store aur mehfooz karta hai. PostgreSQL ek DBMS hai. Student records ko bikhri hui Excel files mein rakhne ke bajaye university unhein ek database mein rakhti hai taake bohat se log ek hi waqt mein mehfooz tareeqe se unhein parh aur badal sakein.

**Table kya hai?** Relational database ke andar data **tables** mein hota hai. Table spreadsheet jaisa dikhta hai:
- **column** (attribute ya field bhi kehte hain) ek qisam ki maloomat hai, jaise \`city\`. Har column ki ek **data type** hoti hai (number, text, date…).
- **row** (record ya tuple bhi kehte hain) ek cheez hai, jaise ek student.
- har table ka ek **naam** hota hai, jaise \`students\`.

**SQL kya hai?** SQL (Structured Query Language) woh zabaan hai jis se aap DBMS se baat karte hain. Aap PostgreSQL ko yeh nahi batate ke data *kaise* dhoonde — aap batate hain ke aap ko *kya* chahiye, aur woh khud tareeqa nikal leta hai. Data parhne ka kaam \`SELECT\` statement se hota hai.`,
      ),
      table(b('A few rows of the students table (university dataset)', 'students table ki kuch rows (university dataset)'), ['student_id', 'first_name', 'last_name', 'city', 'dept_id', 'cgpa'], [
        [101, 'Ali', 'Hassan', 'Karachi', 1, '3.45'],
        [102, 'Fatima', 'Noor', 'Lahore', 1, '3.80'],
        [108, 'Maryam', 'Iqbal', 'Peshawar', 1, null],
        [113, 'Danish', 'Ali', 'Karachi', null, null],
      ]),
      text(
        `Notice the empty cells marked **NULL**. NULL means "no value / unknown" — Maryam is new so she has no CGPA yet, Danish has not chosen a department. NULL is **not** zero and **not** an empty string. You will meet NULL in every module.`,
        `**NULL** wale khali khane dekhein. NULL ka matlab hai "koi value nahi / maloom nahi" — Maryam nayi hai is liye us ka CGPA abhi nahi, Danish ne department nahi chuna. NULL zero **nahi** aur khali text bhi **nahi**. NULL aap ko har module mein milega.`,
      ),
      syntax('SELECT column1, column2\nFROM table_name;', [
        ['SELECT', 'which columns you want to see (the "what")', 'kaunse columns dekhne hain (yani "kya")'],
        ['column1, column2', 'column names separated by commas; * means all columns', 'columns ke naam commas ke saath; * ka matlab saare columns'],
        ['FROM table_name', 'which table to read from', 'kis table se parhna hai'],
        [';', 'ends the statement (needed when you run several statements together)', 'statement khatam karta hai (kai statements ek saath chalane ke liye zaroori)'],
      ]),
      example({
        title: b('See everything in a table', 'Table ki har cheez dekhein'),
        problem: b('Show all departments with all of their columns.', 'Saare departments un ke saare columns ke saath dikhayein.'),
        sql: 'SELECT *\nFROM departments;',
        lines: [
          ['SELECT *', 'the star means "every column, in the order they were created"', 'star ka matlab "har column, usi tarteeb mein jis mein banaye gaye"'],
          ['FROM departments', 'read the departments table', 'departments table parhein'],
        ],
        why: b(
          'There are 5 departments, so you get 5 rows and all 4 columns (dept_id, dept_name, building, budget). No WHERE clause means no row is filtered out.',
          '5 departments hain is liye 5 rows aur saare 4 columns (dept_id, dept_name, building, budget) aate hain. WHERE nahi hai is liye koi row filter nahi hoti.',
        ),
      }),
      note('tip', 'SQL keywords are not case-sensitive: `select`, `SELECT` and `Select` all work. Writing keywords in CAPITALS is a convention that makes queries easier to read. Text values inside quotes ARE case-sensitive: \'Karachi\' ≠ \'karachi\'.', 'SQL keywords case-sensitive nahi: `select`, `SELECT` aur `Select` sab chalte hain. Keywords ko CAPITAL mein likhna sirf riwaj hai taake query parhna aasaan ho. Quotes ke andar text values case-sensitive HAIN: \'Karachi\' ≠ \'karachi\'.'),
      note('exam', 'In the exam, avoid SELECT * unless the question asks for "all columns". Listing exactly the requested columns shows you understood the question — and examiners check it.', 'Exam mein SELECT * se bachein jab tak sawal "all columns" na maange. Sirf maange gaye columns likhna dikhata hai ke aap sawal samjhe — aur examiner yeh check karte hain.'),
      check(
        b('A table has 6 columns and 40 rows. How many rows does `SELECT * FROM t;` return?', 'Ek table mein 6 columns aur 40 rows hain. `SELECT * FROM t;` kitni rows dega?'),
        [b('6', '6'), b('40', '40'), b('240', '240'), b('1', '1')],
        1,
        b('SELECT without WHERE returns every row (40). The * only decides which COLUMNS are shown (all 6).', 'WHERE ke baghair SELECT har row deta hai (40). * sirf yeh tay karta hai ke kaunse COLUMNS dikhein (saare 6).'),
      ),
    ],
  },
  {
    id: 'm1-l2',
    title: b('Choosing columns, column aliases and table aliases', 'Columns chunna, column aliases aur table aliases'),
    blocks: [
      text(
        `Usually you need only some columns. List them after SELECT, separated by commas, in the order you want them displayed. The result is a new, temporary table — the original table is never changed by a SELECT.

An **alias** is a temporary name.
- A **column alias** renames a column *in the result only*: \`cgpa AS grade_point\`. It is useful for calculated columns (which otherwise get names like \`?column?\`) and for making reports readable.
- A **table alias** gives a table a short nickname inside one query: \`FROM students AS s\` or simply \`FROM students s\`. You then write \`s.first_name\`. Table aliases become essential in JOINs (Module 06), where two tables may have columns with the same name.`,
        `Aksar sirf kuch columns chahiye hote hain. Unhein SELECT ke baad commas ke saath usi tarteeb mein likhein jis mein dikhana hai. Result ek naya, aarzi table hota hai — SELECT asal table ko kabhi nahi badalta.

**Alias** ek aarzi naam hai.
- **Column alias** sirf *result mein* column ka naam badalta hai: \`cgpa AS grade_point\`. Calculated columns (jin ka naam warna \`?column?\` jaisa aata hai) aur reports ko parhne layak banane ke liye kaam aata hai.
- **Table alias** ek query ke andar table ko chhota naam deta hai: \`FROM students AS s\` ya sirf \`FROM students s\`. Phir aap \`s.first_name\` likhte hain. JOINs (Module 06) mein table aliases zaroori ho jate hain, jahan do tables mein ek hi naam ke columns ho sakte hain.`,
      ),
      syntax('SELECT column AS alias_name, other_column AS "Alias With Spaces"\nFROM table_name AS t;', [
        ['column AS alias_name', 'rename a result column; AS is optional but recommended', 'result column ka naam badlein; AS optional hai lekin behtar hai'],
        ['"Alias With Spaces"', 'double quotes allow spaces/capital letters in an alias', 'double quotes se alias mein spaces/capital letters aa sakte hain'],
        ['FROM table_name AS t', 't becomes the nickname of the table for this query', 't is query ke liye table ka chhota naam ban jata hai'],
      ]),
      example({
        title: b('Readable column names', 'Parhne layak column names'),
        problem: b('Show every course title as "Course" and its credit hours as "Credits".', 'Har course ka title "Course" aur credit hours "Credits" ke naam se dikhayein.'),
        sql: 'SELECT title AS "Course", credit_hours AS "Credits"\nFROM courses;',
        lines: [
          ['title AS "Course"', 'the title column appears with the heading Course', 'title column "Course" heading ke saath aata hai'],
          ['credit_hours AS "Credits"', 'second column renamed to Credits', 'doosra column Credits ke naam se'],
          ['FROM courses', 'one result row per course (11 courses)', 'har course ki ek row (11 courses)'],
        ],
        why: b('Only the headings changed. The data and the courses table itself are untouched — aliases exist only in this result.', 'Sirf headings badlin. Data aur khud courses table waisa hi hai — aliases sirf is result mein hote hain.'),
      }),
      example({
        title: b('Using a table alias', 'Table alias ka istemal'),
        problem: b('Show student_id, first_name and city using the alias s for the students table.', 's alias ke saath students table se student_id, first_name aur city dikhayein.'),
        sql: 'SELECT s.student_id, s.first_name, s.city\nFROM students s;',
        lines: [
          ['FROM students s', 'students gets the nickname s (AS left out — allowed)', 'students ko chhota naam s mila (AS chhor diya — jaiz hai)'],
          ['s.student_id', '"the student_id column of s". With one table the prefix is optional, but this habit pays off in joins', '"s ka student_id column". Ek table ho to prefix zaroori nahi, lekin yeh aadat joins mein kaam aati hai'],
        ],
        why: b('20 rows, 3 columns. Once you alias a table you must use the alias (writing students.city would now be an error).', '20 rows, 3 columns. Table ko alias dene ke baad alias hi use karna hoga (ab students.city likhna error hoga).'),
      }),
      mistake('SELECT first_name last_name\nFROM students;', 'SELECT first_name, last_name\nFROM students;', 'A missing comma is NOT a syntax error here: PostgreSQL reads `first_name last_name` as "first_name with the alias last_name" — you get ONE column with the wrong heading. Always check your commas.', 'Comma bhool jana yahan syntax error NAHI deta: PostgreSQL `first_name last_name` ko "first_name jis ka alias last_name hai" samajhta hai — aap ko EK column ghalat heading ke saath milta hai. Commas hamesha check karein.'),
      check(
        b('What heading does the result column get?', 'Result column ki heading kya hogi?'),
        [b('city', 'city'), b('hometown', 'hometown'), b('students.city', 'students.city'), b('An error occurs', 'Error aayega')],
        1,
        b('The alias replaces the column heading in the result: hometown.', 'Alias result mein column ki heading ki jagah le leta hai: hometown.'),
        'SELECT city AS hometown FROM students;',
      ),
    ],
  },
  {
    id: 'm1-l3',
    title: b('Calculated columns and string concatenation (||)', 'Calculated columns aur string concatenation (||)'),
    blocks: [
      text(
        `A SELECT list can contain **expressions**, not just column names. PostgreSQL computes the expression **for every row** and shows it as a new column.

- Arithmetic: \`+  -  *  /  %\` (remainder). Example: \`salary * 12\`.
- Text joining (**concatenation**) uses two pipes \`||\`: \`first_name || ' ' || last_name\`.
- You can mix columns and fixed values (**literals**): numbers are written plainly (\`1.10\`), text in single quotes (\`' - '\`).

Always give calculated columns an alias, otherwise the heading is \`?column?\`.`,
        `SELECT list mein sirf column names nahi, **expressions** bhi ho sakte hain. PostgreSQL expression ko **har row ke liye** calculate karke naye column ki tarah dikhata hai.

- Hisaab: \`+  -  *  /  %\` (baqi). Misaal: \`salary * 12\`.
- Text jorna (**concatenation**) do pipes \`||\` se: \`first_name || ' ' || last_name\`.
- Columns aur fixed values (**literals**) mila sakte hain: numbers seedhe (\`1.10\`), text single quotes mein (\`' - '\`).

Calculated columns ko hamesha alias dein, warna heading \`?column?\` aati hai.`,
      ),
      example({
        title: b('Annual salary and a 10% raise', 'Saalana salary aur 10% izafa'),
        problem: b('For each instructor show name, monthly salary, annual salary, and salary after a 10% raise.', 'Har instructor ka naam, mahana salary, saalana salary aur 10% izafe ke baad salary dikhayein.'),
        sql: 'SELECT name,\n       salary,\n       salary * 12   AS annual_salary,\n       salary * 1.10 AS after_raise\nFROM instructors;',
        lines: [
          ['salary * 12', 'computed separately for each row: 250000 × 12 = 3000000 for Dr. Ayesha Khan', 'har row ke liye alag: Dr. Ayesha Khan ke liye 250000 × 12 = 3000000'],
          ['AS annual_salary', 'names the new column', 'naye column ka naam'],
          ['salary * 1.10', 'multiplying by 1.10 adds 10%', '1.10 se zarb dene se 10% barh jata hai'],
        ],
        why: b('Each row keeps its own values — 8 instructors, 8 rows. The table data is not changed; the calculation exists only in the output. (Changing stored data needs UPDATE — Module 08.)', 'Har row apni values rakhti hai — 8 instructors, 8 rows. Table ka data nahi badla; calculation sirf output mein hai. (Stored data badalne ke liye UPDATE — Module 08.)'),
      }),
      example({
        title: b('Building text with ||', '|| se text banana'),
        problem: b('Show each student\'s full name and a label like "Ali Hassan (Karachi)".', 'Har student ka poora naam aur "Ali Hassan (Karachi)" jaisa label dikhayein.'),
        sql: "SELECT first_name || ' ' || last_name AS full_name,\n       first_name || ' ' || last_name || ' (' || city || ')' AS label\nFROM students;",
        lines: [
          ["first_name || ' ' || last_name", "joins first name, a space literal, and last name", 'first name, ek space aur last name ko jorta hai'],
          ["' ('", 'text literals go in single quotes', 'text literals single quotes mein'],
          ['AS label', 'heading for the concatenated text', 'jore hue text ki heading'],
        ],
        why: b('Every student has a city, so every label is complete. Be careful: if any piece is NULL, the WHOLE || result becomes NULL (try it with email). CONCAT(a, b) treats NULL as empty instead.', 'Har student ki city hai is liye har label poora hai. Dhyan rahe: agar koi hissa NULL ho to POORA || result NULL ho jata hai (email ke saath try karein). CONCAT(a, b) NULL ko khali samajhta hai.'),
      }),
      note('warn', 'Integer division: `7 / 2` is `3` in PostgreSQL because both numbers are integers. Write `7 / 2.0` or `7::numeric / 2` to get 3.5. Columns of type NUMERIC (like salary here) divide normally.', 'Integer division: PostgreSQL mein `7 / 2` ka jawab `3` hai kyun ke dono integers hain. 3.5 ke liye `7 / 2.0` ya `7::numeric / 2` likhein. NUMERIC columns (jaise yahan salary) normal taqseem hote hain.'),
      mistake("SELECT first_name + ' ' + last_name\nFROM students;", "SELECT first_name || ' ' || last_name AS full_name\nFROM students;", '`+` is for numbers. Using it on text gives `operator does not exist: character varying + unknown`. In PostgreSQL (and standard SQL) text is joined with `||`.', '`+` numbers ke liye hai. Text par lagane se `operator does not exist: character varying + unknown` aata hai. PostgreSQL (aur standard SQL) mein text `||` se jurta hai.'),
      check(
        b("What does `SELECT 'DB' || NULL || 'Lab';` return?", "`SELECT 'DB' || NULL || 'Lab';` kya dega?"),
        [b("'DBLab'", "'DBLab'"), b("'DB Lab'", "'DB Lab'"), b('NULL', 'NULL'), b('An error', 'Error')],
        2,
        b('Any || with NULL gives NULL, because "DB + unknown + Lab" is unknown.', 'NULL ke saath har || NULL deta hai, kyun ke "DB + maloom nahi + Lab" maloom nahi hai.'),
      ),
    ],
  },
  {
    id: 'm1-l4',
    title: b('Removing duplicates with DISTINCT', 'DISTINCT se duplicates hatana'),
    blocks: [
      text(
        `\`SELECT city FROM students\` returns 20 rows — Karachi appears 7 times. When you want each **different** value only once, write \`SELECT DISTINCT\`.

DISTINCT works on the **whole result row**: \`SELECT DISTINCT city, gender\` returns each different *combination* of city and gender once. NULL counts as one value for DISTINCT (all NULLs collapse into one row).`,
        `\`SELECT city FROM students\` 20 rows deta hai — Karachi 7 dafa aata hai. Jab har **mukhtalif** value sirf ek dafa chahiye to \`SELECT DISTINCT\` likhein.

DISTINCT **poori result row** par kaam karta hai: \`SELECT DISTINCT city, gender\` city aur gender ka har mukhtalif *combination* ek dafa deta hai. DISTINCT ke liye NULL ek value ginta hai (saare NULL ek row ban jate hain).`,
      ),
      example({
        title: b('Which cities do our students come from?', 'Hamare students kin shehron se hain?'),
        problem: b('List each city only once, alphabetically.', 'Har shehar sirf ek dafa, alphabetical tarteeb mein.'),
        sql: 'SELECT DISTINCT city\nFROM students\nORDER BY city;',
        lines: [
          ['SELECT DISTINCT city', 'keep one copy of each different city', 'har mukhtalif shehar ki ek copy rakho'],
          ['ORDER BY city', 'sort A→Z (next lesson)', 'A→Z sort (agla lesson)'],
        ],
        why: b('20 students but only 6 different cities: Hyderabad, Islamabad, Karachi, Lahore, Peshawar, Quetta.', '20 students lekin sirf 6 mukhtalif shehar: Hyderabad, Islamabad, Karachi, Lahore, Peshawar, Quetta.'),
      }),
      example({
        title: b('DISTINCT on two columns', 'Do columns par DISTINCT'),
        problem: b('Which department / admission-year combinations exist?', 'Kaunse department / admission-year combinations mojood hain?'),
        sql: 'SELECT DISTINCT dept_id, admission_year\nFROM students\nORDER BY dept_id, admission_year;',
        lines: [
          ['DISTINCT dept_id, admission_year', 'a row is a duplicate only if BOTH values repeat', 'row tabhi duplicate hai jab DONO values dohrayein'],
          ['ORDER BY dept_id, admission_year', 'sort by dept first, then year inside each dept', 'pehle dept, phir har dept ke andar year se sort'],
        ],
        why: b('Department 1 appears with 2023, 2024 and 2025, so it shows up three times — that is correct, because each combination is different. NULL department rows are grouped into their own combinations and sorted last.', 'Department 1 ke saath 2023, 2024 aur 2025 aate hain, is liye woh teen dafa dikhta hai — yeh sahi hai kyun ke har combination mukhtalif hai. NULL department wali rows apne combinations banati hain aur aakhir mein aati hain.'),
      }),
      mistake('SELECT DISTINCT(city), first_name\nFROM students;', 'SELECT DISTINCT city\nFROM students;', 'DISTINCT is not a function of one column. The brackets do nothing: this still returns distinct (city, first_name) pairs — practically every row. If you want unique cities, select only city.', 'DISTINCT kisi ek column ka function nahi. Brackets se kuch nahi hota: yeh ab bhi (city, first_name) ke mukhtalif jore deta hai — taqreeban har row. Unique shehar chahiye to sirf city select karein.'),
      check(
        b('`SELECT DISTINCT gender, city FROM students;` — what is a "duplicate" here?', '`SELECT DISTINCT gender, city FROM students;` — yahan "duplicate" kya hai?'),
        [b('Two rows with the same gender', 'Do rows jin ka gender ek ho'), b('Two rows with the same city', 'Do rows jin ki city ek ho'), b('Two rows with the same gender AND the same city', 'Do rows jin ka gender AUR city dono ek hon'), b('DISTINCT only looks at the first column', 'DISTINCT sirf pehla column dekhta hai')],
        2,
        b('DISTINCT compares entire result rows.', 'DISTINCT poori result rows compare karta hai.'),
      ),
    ],
  },
  {
    id: 'm1-l5',
    title: b('Sorting with ORDER BY and limiting with LIMIT', 'ORDER BY se sort aur LIMIT se had'),
    blocks: [
      text(
        `Without ORDER BY, PostgreSQL returns rows in **no guaranteed order** — it may look sorted today and different tomorrow. ORDER BY fixes the order.

- \`ASC\` = ascending (A→Z, small→large, old→new). It is the default.
- \`DESC\` = descending.
- Several sort keys: \`ORDER BY city ASC, cgpa DESC\` sorts by city, and inside each city by cgpa.
- You may sort by a column alias or even a column that is not displayed.
- **NULLs**: in PostgreSQL NULL is treated as larger than every value, so NULLs come **last in ASC** and **first in DESC**. Override with \`NULLS FIRST\` / \`NULLS LAST\`.

\`LIMIT n\` returns only the first n rows of the (sorted) result; \`OFFSET m\` skips m rows first. LIMIT is applied at the very end, after ORDER BY — that is how you write "top 3" queries.`,
        `ORDER BY ke baghair PostgreSQL rows **kisi yaqeeni tarteeb ke baghair** deta hai — aaj sorted lag sakti hain, kal mukhtalif. ORDER BY tarteeb pakki karta hai.

- \`ASC\` = barhti tarteeb (A→Z, chhota→bara, purana→naya). Yahi default hai.
- \`DESC\` = ghat'ti tarteeb.
- Kai sort keys: \`ORDER BY city ASC, cgpa DESC\` pehle city se, phir har city ke andar cgpa se sort karta hai.
- Column alias se bhi sort kar sakte hain, balke aise column se bhi jo dikhaya na gaya ho.
- **NULLs**: PostgreSQL mein NULL ko har value se bara samjha jata hai, is liye **ASC mein NULL aakhir mein** aur **DESC mein shuru mein** aate hain. \`NULLS FIRST\` / \`NULLS LAST\` se badal sakte hain.

\`LIMIT n\` (sorted) result ki sirf pehli n rows deta hai; \`OFFSET m\` pehle m rows chhor deta hai. LIMIT bilkul aakhir mein, ORDER BY ke baad lagta hai — "top 3" queries isi tarah likhi jati hain.`,
      ),
      visual('exec-order'),
      example({
        title: b('Top 3 students by CGPA', 'CGPA ke hisaab se top 3 students'),
        problem: b('Show the three students with the highest CGPA. Students without a CGPA must not appear.', 'Sab se zyada CGPA wale teen students dikhayein. Jin ka CGPA nahi woh na aayein.'),
        sql: 'SELECT first_name, last_name, cgpa\nFROM students\nORDER BY cgpa DESC NULLS LAST\nLIMIT 3;',
        lines: [
          ['ORDER BY cgpa DESC', 'highest CGPA first', 'sab se zyada CGPA pehle'],
          ['NULLS LAST', 'without this, the 3 NULL CGPAs would come FIRST in DESC order and take all three places', 'is ke baghair 3 NULL CGPA DESC mein PEHLE aate aur teeno jagah le lete'],
          ['LIMIT 3', 'keep only the first three rows after sorting', 'sort ke baad sirf pehli teen rows'],
        ],
        why: b('Ayesha (3.92), Fatima (3.80), Amna (3.75). Remove NULLS LAST and run it again in the Lab: you will see Maryam, Danish and Iqra with NULL — a classic exam trap.', 'Ayesha (3.92), Fatima (3.80), Amna (3.75). Lab mein NULLS LAST hata kar dobara chalayein: Maryam, Danish aur Iqra NULL ke saath aayenge — exam ka mashhoor jaal.'),
      }),
      example({
        title: b('Sorting by two keys and by an alias', 'Do keys aur alias se sort'),
        problem: b('List instructors by department (ascending), and inside each department by annual salary (highest first).', 'Instructors ko department (barhti tarteeb) aur har department ke andar saalana salary (zyada pehle) se dikhayein.'),
        sql: 'SELECT dept_id, name, salary * 12 AS annual\nFROM instructors\nORDER BY dept_id, annual DESC;',
        lines: [
          ['ORDER BY dept_id', 'first sort key (ASC by default)', 'pehli sort key (default ASC)'],
          ['annual DESC', 'ORDER BY runs after SELECT, so it can use the alias', 'ORDER BY, SELECT ke baad chalta hai is liye alias use kar sakta hai'],
        ],
        why: b('Department 1 lists Dr. Ayesha Khan (3,000,000) before Dr. Bilal Ahmed (2,520,000). Mr. Faisal Qureshi has dept_id NULL, so he appears last.', 'Department 1 mein Dr. Ayesha Khan (3,000,000) Dr. Bilal Ahmed (2,520,000) se pehle. Mr. Faisal Qureshi ka dept_id NULL hai is liye woh aakhir mein.'),
      }),
      mistake('SELECT first_name, cgpa\nFROM students\nLIMIT 3\nORDER BY cgpa DESC;', 'SELECT first_name, cgpa\nFROM students\nORDER BY cgpa DESC NULLS LAST\nLIMIT 3;', 'Clause order is fixed: ORDER BY comes before LIMIT. The wrong version is a syntax error.', 'Clauses ki tarteeb fixed hai: ORDER BY, LIMIT se pehle aata hai. Ghalat version syntax error hai.'),
      check(
        b('In PostgreSQL, where do NULL values appear with `ORDER BY cgpa DESC`?', 'PostgreSQL mein `ORDER BY cgpa DESC` ke saath NULL values kahan aati hain?'),
        [b('At the end', 'Aakhir mein'), b('At the beginning', 'Shuru mein'), b('They are removed', 'Hata di jati hain'), b('Random position', 'Kahin bhi')],
        1,
        b('NULL sorts as the largest value, so DESC puts it first. Use NULLS LAST to move them to the end.', 'NULL sab se bari value ki tarah sort hota hai, is liye DESC use pehle rakhta hai. Aakhir mein bhejne ke liye NULLS LAST.'),
      ),
    ],
  },
]

const exercises: Exercise[] = [
  ex({ id: 'm1-e1', module: 1, level: 1, type: 'write', dataset: 'university', tables: ['departments'], title: b('All departments', 'Saare departments'), prompt: b('Show **all columns** of the `departments` table.', '`departments` table ke **saare columns** dikhayein.'), hint: b('Use the star.', 'Star use karein.'), solution: 'SELECT * FROM departments;', explanation: b('`*` selects every column; no WHERE means every row.', '`*` har column chunta hai; WHERE nahi to har row.') }),
  ex({ id: 'm1-e2', module: 1, level: 1, type: 'write', dataset: 'university', tables: ['students'], title: b('Names and cities', 'Naam aur shehar'), prompt: b('Show `first_name`, `last_name` and `city` of every student (in this column order).', 'Har student ka `first_name`, `last_name` aur `city` dikhayein (isi tarteeb mein).'), hint: b('List the three columns after SELECT, separated by commas.', 'SELECT ke baad teeno columns commas ke saath likhein.'), solution: 'SELECT first_name, last_name, city FROM students;', explanation: b('Columns appear in the order you list them.', 'Columns usi tarteeb mein aate hain jis mein likhe.') }),
  ex({ id: 'm1-e3', module: 1, level: 2, type: 'write', dataset: 'university', names: true, tables: ['courses'], title: b('Course catalogue with aliases', 'Aliases ke saath course catalogue'), prompt: b('Show each course\'s `course_id` as **code**, `title` as **course_name** and `credit_hours` as **credits**.', 'Har course ka `course_id` **code**, `title` **course_name** aur `credit_hours` **credits** ke naam se dikhayein.'), hint: b('column AS alias, three times. Column names are checked in this exercise.', 'column AS alias, teen dafa. Is exercise mein column names check hote hain.'), solution: 'SELECT course_id AS code, title AS course_name, credit_hours AS credits FROM courses;', explanation: b('AS renames each result column; the table is unchanged.', 'AS har result column ka naam badalta hai; table nahi badalta.') }),
  ex({ id: 'm1-e4', module: 1, level: 2, type: 'write', dataset: 'university', names: true, tables: ['students'], title: b('Full names', 'Poore naam'), prompt: b('Show one column **full_name** containing first name, a space, and last name (e.g. `Ali Hassan`), plus the `city` column.', 'Ek column **full_name** jis mein first name, ek space aur last name ho (jaise `Ali Hassan`), aur `city` column dikhayein.'), hint: b("first_name || ' ' || last_name", "first_name || ' ' || last_name"), solution: "SELECT first_name || ' ' || last_name AS full_name, city FROM students;", explanation: b('|| concatenates text; the space is a text literal in single quotes.', '|| text jorta hai; space single quotes mein text literal hai.') }),
  ex({ id: 'm1-e5', module: 1, level: 2, type: 'write', dataset: 'university', names: true, tables: ['instructors'], title: b('Annual payroll', 'Saalana payroll'), prompt: b('For every instructor show `name`, `salary` and **annual_salary** (salary × 12).', 'Har instructor ka `name`, `salary` aur **annual_salary** (salary × 12) dikhayein.'), hint: b('salary * 12 AS annual_salary', 'salary * 12 AS annual_salary'), solution: 'SELECT name, salary, salary * 12 AS annual_salary FROM instructors;', explanation: b('Expressions in SELECT are computed per row.', 'SELECT ke expressions har row ke liye calculate hote hain.') }),
  ex({ id: 'm1-e6', module: 1, level: 3, type: 'write', dataset: 'university', ordered: true, tables: ['students'], title: b('Distinct cities, sorted', 'Mukhtalif shehar, sorted'), prompt: b('List each city that students come from **once**, in alphabetical order.', 'Students jin shehron se hain unhein **ek ek dafa** alphabetical tarteeb mein dikhayein.'), hint: b('SELECT DISTINCT … ORDER BY …', 'SELECT DISTINCT … ORDER BY …'), solution: 'SELECT DISTINCT city FROM students ORDER BY city;', explanation: b('DISTINCT removes repeated cities; ORDER BY sorts A→Z.', 'DISTINCT dohraye hue shehar hatata hai; ORDER BY A→Z sort karta hai.') }),
  ex({ id: 'm1-e7', module: 1, level: 3, type: 'write', dataset: 'university', ordered: true, tables: ['students'], title: b('Top 3 CGPAs', 'Top 3 CGPA'), prompt: b('Show `first_name` and `cgpa` of the **3 students with the highest CGPA**, highest first. Students without a CGPA must not appear.', 'Sab se zyada CGPA wale **3 students** ka `first_name` aur `cgpa` dikhayein, zyada wala pehle. Jin ka CGPA nahi woh na aayein.'), hint: b('Remember where NULLs go in DESC order in PostgreSQL.', 'Yaad rakhein ke PostgreSQL mein DESC mein NULL kahan jate hain.'), solution: 'SELECT first_name, cgpa FROM students ORDER BY cgpa DESC NULLS LAST LIMIT 3;', explanation: b('Without NULLS LAST, the NULL CGPAs come first in DESC and fill the top 3.', 'NULLS LAST ke baghair NULL CGPA DESC mein pehle aa kar top 3 bhar dete hain.') }),
  ex({ id: 'm1-e8', module: 1, level: 3, type: 'fix', dataset: 'university', ordered: true, tables: ['instructors'], title: b('Fix: salary list', 'Theek karein: salary list'), prompt: b('This query should list each instructor\'s `name` and `salary`, highest salary first. It has two mistakes. Fix it.', 'Is query ko har instructor ka `name` aur `salary`, zyada salary pehle, dikhana chahiye. Is mein do ghaltiyan hain. Theek karein.'), starter: 'SELECT name salary,\nFROM instructors\nORDER salary DESC;', hint: b('Look at the commas, and at the keyword that must follow ORDER.', 'Commas dekhein, aur woh keyword jo ORDER ke baad aana chahiye.'), solution: 'SELECT name, salary FROM instructors ORDER BY salary DESC;', explanation: b('A comma is needed between columns (not before FROM) and the clause is ORDER BY.', 'Columns ke beech comma chahiye (FROM se pehle nahi) aur clause ORDER BY hai.') }),
  ex({ id: 'm1-e9', module: 1, level: 3, type: 'complete', dataset: 'university', ordered: true, tables: ['students'], title: b('Complete: unique combinations', 'Poora karein: unique combinations'), prompt: b('Replace the blank so that each different (city, gender) combination appears only once.', 'Khali jagah aisi bharein ke har mukhtalif (city, gender) combination sirf ek dafa aaye.'), starter: 'SELECT ___ city, gender\nFROM students\nORDER BY city, gender;', hint: b('One keyword removes duplicate rows.', 'Ek keyword duplicate rows hatata hai.'), solution: 'SELECT DISTINCT city, gender FROM students ORDER BY city, gender;', explanation: b('DISTINCT applies to the pair (city, gender).', 'DISTINCT (city, gender) ke jore par lagta hai.') }),
  ex({ id: 'm1-e10', module: 1, level: 2, type: 'predict', dataset: 'university', title: b('Predict: DISTINCT cities', 'Andaza: DISTINCT cities'), prompt: b('The students table has 20 rows. How many rows does this query return?', 'students table mein 20 rows hain. Yeh query kitni rows degi?'), starter: 'SELECT DISTINCT city FROM students;', options: [b('20', '20'), b('7', '7'), b('6', '6'), b('1', '1')], answer: 2, hint: b('Count the different cities: Karachi, Lahore, Islamabad, …', 'Mukhtalif shehar ginein: Karachi, Lahore, Islamabad, …'), solution: 'SELECT DISTINCT city FROM students;', explanation: b('There are 6 different cities; 7 is how many students live in Karachi.', '6 mukhtalif shehar hain; 7 Karachi ke students ki tadaad hai.') }),
  ex({ id: 'm1-e11', module: 1, level: 4, type: 'write', dataset: 'university', ordered: true, tables: ['instructors'], title: b('Most recent hires', 'Sab se naye instructors'), prompt: b('Show `name` and `hire_date` of the **3 most recently hired** instructors, newest first.', 'Sab se **haal hi mein rakhe gaye 3** instructors ka `name` aur `hire_date`, naya pehle, dikhayein.'), hint: b('Newest date = largest date → DESC.', 'Nayi date = bari date → DESC.'), solution: 'SELECT name, hire_date FROM instructors ORDER BY hire_date DESC LIMIT 3;', explanation: b('Dates sort chronologically; DESC puts the latest first; LIMIT 3 keeps three.', 'Dates waqt ke hisaab se sort hoti hain; DESC sab se nayi pehle rakhta hai; LIMIT 3 teen rakhta hai.') }),
  ex({ id: 'm1-e12', module: 1, level: 4, type: 'explain', dataset: 'university', title: b('Explain the query', 'Query samjhayein'), prompt: b('What does this query return?', 'Yeh query kya deti hai?'), starter: "SELECT DISTINCT admission_year\nFROM students\nORDER BY admission_year DESC\nLIMIT 1;", options: [b('The number of different admission years', 'Mukhtalif admission years ki tadaad'), b('The most recent admission year', 'Sab se haal ka admission year'), b('The oldest admission year', 'Sab se purana admission year'), b('The first student who was admitted', 'Pehla admit hone wala student')], answer: 1, hint: b('Sort the different years from largest to smallest, keep one.', 'Mukhtalif saal bare se chhote sort karein, ek rakhein.'), solution: 'SELECT DISTINCT admission_year FROM students ORDER BY admission_year DESC LIMIT 1;', explanation: b('DISTINCT years sorted DESC; LIMIT 1 keeps the largest = 2025.', 'Mukhtalif saal DESC sort; LIMIT 1 sab se bara rakhta hai = 2025.') }),
]

const quiz = [
  q(b('Which clause decides WHICH COLUMNS appear in the result?', 'Kaunsa clause tay karta hai ke result mein KAUNSE COLUMNS aayen?'), [b('FROM', 'FROM'), b('SELECT', 'SELECT'), b('ORDER BY', 'ORDER BY'), b('LIMIT', 'LIMIT')], 1, b('SELECT lists the columns/expressions; FROM names the table.', 'SELECT columns/expressions batata hai; FROM table ka naam.')),
  q(b('What is the heading of the second column?', 'Doosre column ki heading kya hai?'), [b('salary*12', 'salary*12'), b('yearly', 'yearly'), b('?column?', '?column?'), b('salary', 'salary')], 1, b('AS gives the alias "yearly".', 'AS "yearly" alias deta hai.'), 'SELECT name, salary * 12 AS yearly FROM instructors;'),
  q(b('How do you join first and last name into one text in PostgreSQL?', 'PostgreSQL mein first aur last name ko ek text mein kaise jorte hain?'), [b("first_name + ' ' + last_name", "first_name + ' ' + last_name"), b("first_name || ' ' || last_name", "first_name || ' ' || last_name"), b("first_name & ' ' & last_name", "first_name & ' ' & last_name"), b("JOIN(first_name, last_name)", "JOIN(first_name, last_name)")], 1, b('|| is the SQL concatenation operator.', '|| SQL ka concatenation operator hai.')),
  q(b('`SELECT DISTINCT city, gender` removes a row when…', '`SELECT DISTINCT city, gender` row kab hatata hai…'), [b('its city already appeared', 'jab us ki city pehle aa chuki ho'), b('its city AND gender already appeared together', 'jab us ki city AUR gender pehle ek saath aa chuke hon'), b('its gender already appeared', 'jab us ka gender pehle aa chuka ho'), b('it contains NULL', 'jab us mein NULL ho')], 1, b('DISTINCT compares whole rows.', 'DISTINCT poori rows compare karta hai.')),
  q(b('Without ORDER BY, the order of rows is…', 'ORDER BY ke baghair rows ki tarteeb…'), [b('always by primary key', 'hamesha primary key se'), b('alphabetical', 'alphabetical'), b('not guaranteed', 'yaqeeni nahi'), b('newest first', 'naya pehle')], 2, b('SQL tables are unordered sets; only ORDER BY guarantees an order.', 'SQL tables be-tarteeb sets hain; sirf ORDER BY tarteeb ki guarantee deta hai.')),
  q(b('Which query returns the 5 lowest-paid instructors?', 'Kaunsi query sab se kam tankhwah wale 5 instructors deti hai?'), [b('SELECT * FROM instructors LIMIT 5;', 'SELECT * FROM instructors LIMIT 5;'), b('SELECT * FROM instructors ORDER BY salary LIMIT 5;', 'SELECT * FROM instructors ORDER BY salary LIMIT 5;'), b('SELECT * FROM instructors ORDER BY salary DESC LIMIT 5;', 'SELECT * FROM instructors ORDER BY salary DESC LIMIT 5;'), b('SELECT * FROM instructors LIMIT 5 ORDER BY salary;', 'SELECT * FROM instructors LIMIT 5 ORDER BY salary;')], 1, b('Sort ascending (default) then LIMIT. LIMIT before ORDER BY is a syntax error.', 'Barhti tarteeb (default) mein sort phir LIMIT. ORDER BY se pehle LIMIT syntax error hai.')),
  q(b('What does `SELECT 7 / 2;` return in PostgreSQL?', 'PostgreSQL mein `SELECT 7 / 2;` kya deta hai?'), [b('3.5', '3.5'), b('3', '3'), b('4', '4'), b('Error', 'Error')], 1, b('Integer ÷ integer = integer (truncated). Use 7 / 2.0 for 3.5.', 'Integer ÷ integer = integer (kata hua). 3.5 ke liye 7 / 2.0.')),
]

export const examOnly: Exercise[] = [
  ex({ id: 'x1-1', module: 1, level: 3, type: 'write', dataset: 'store', tables: ['products'], title: b('Most profitable products', 'Sab se munafa bakhsh products'), prompt: b('Show `name`, `price`, `cost` and the per-unit profit (`price - cost`) as **profit** for the **5 products with the highest profit**.', 'Sab se zyada munafe wale **5 products** ka `name`, `price`, `cost` aur fi unit munafa (`price - cost`) **profit** ke naam se dikhayein.'), names: true, hint: b('Calculated column + ORDER BY alias DESC + LIMIT.', 'Calculated column + ORDER BY alias DESC + LIMIT.'), solution: 'SELECT name, price, cost, price - cost AS profit FROM products ORDER BY profit DESC LIMIT 5;', explanation: b('Compute profit per row, sort descending, keep 5. (Ties at 70 and 60 are both included.)', 'Har row ka munafa nikalein, ghat\'ti tarteeb mein sort, 5 rakhein. (70 aur 60 par barabar wale dono shamil.)') }),
  ex({ id: 'x1-2', module: 1, level: 3, type: 'write', dataset: 'university', ordered: true, names: true, tables: ['students'], title: b('Student labels', 'Student labels'), prompt: b("Produce ONE column named **student_info** with text like `Ali Hassan - Karachi` for every student, sorted alphabetically by student_info.", "Har student ke liye **student_info** naam ka EK column banayein jis mein `Ali Hassan - Karachi` jaisa text ho, student_info ke hisaab se alphabetical sort."), hint: b("first_name || ' ' || last_name || ' - ' || city", "first_name || ' ' || last_name || ' - ' || city"), solution: "SELECT first_name || ' ' || last_name || ' - ' || city AS student_info FROM students ORDER BY student_info;", explanation: b('Concatenate pieces with ||, alias the result and sort by the alias.', '|| se hisse jorein, result ko alias dein aur alias se sort karein.') }),
]

export const m01: Module = {
  id: 1,
  slug: 'select-basics',
  title: b('SELECT Basics', 'SELECT ki Bunyadi Baatein'),
  summary: b('Read data from a table: choose columns, rename them, calculate new values, join text, remove duplicates, sort and limit.', 'Table se data parhna: columns chunna, un ke naam badalna, nayi values calculate karna, text jorna, duplicates hatana, sort aur limit karna.'),
  prerequisites: b('None — this module starts from zero. You only need to know what a spreadsheet looks like.', 'Kuch nahi — yeh module zero se shuru hota hai. Bas itna pata ho ke spreadsheet kaisi dikhti hai.'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

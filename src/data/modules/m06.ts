import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, table, text, visual } from './h'

const lessons: Module['lessons'] = [
  {
    id: 'm6-l1',
    title: b('Keys, relationships and INNER JOIN', 'Keys, relationships aur INNER JOIN'),
    blocks: [
      text(
        `A well-designed database splits data into several tables so that nothing is stored twice. The students table does not repeat the department name for every student — it stores only \`dept_id\`, and the name lives once in \`departments\`.

- A **primary key (PK)** identifies each row uniquely (\`departments.dept_id\`).
- A **foreign key (FK)** is a column that points to a PK in another table (\`students.dept_id → departments.dept_id\`).

A **JOIN** puts the pieces back together: it pairs rows from two tables whenever the **join condition** in \`ON\` is true.`,
        `Achi tarah design kiya gaya database data ko kai tables mein baant deta hai taake kuch bhi do baar store na ho. Students table har student ke saath department ka naam nahi dohrata — sirf \`dept_id\` rakhta hai, aur naam ek dafa \`departments\` mein hota hai.

- **Primary key (PK)** har row ko munfarid tor par pehchanti hai (\`departments.dept_id\`).
- **Foreign key (FK)** aisa column hai jo doosre table ki PK ki taraf ishara karta hai (\`students.dept_id → departments.dept_id\`).

**JOIN** in tukron ko dobara jorta hai: jab bhi \`ON\` wali **join condition** sach ho, do tables ki rows ka joda bana deta hai.`,
      ),
      visual('relationship'),
      syntax('SELECT s.first_name, d.dept_name\nFROM students s\nINNER JOIN departments d\n  ON s.dept_id = d.dept_id;', [
        ['FROM students s', 'first table, with alias s', 'pehla table, alias s ke saath'],
        ['INNER JOIN departments d', 'second table, alias d (the word INNER is optional: JOIN = INNER JOIN)', 'doosra table, alias d (INNER lafz zaroori nahi: JOIN = INNER JOIN)'],
        ['ON s.dept_id = d.dept_id', 'FK = PK — the rule for pairing rows', 'FK = PK — rows ka joda banane ka qaida'],
      ]),
      text(
        `**INNER JOIN keeps only matching pairs.** A student whose \`dept_id\` is NULL matches nothing (NULL = 1 is not true), so that student disappears. A department with no students also disappears.

With our data: 20 students, but the inner join returns **18 rows** — Danish and Nida have no department, and Physics has no students.`,
        `**INNER JOIN sirf milte hue jode rakhta hai.** Jis student ka \`dept_id\` NULL hai woh kisi se match nahi karta (NULL = 1 sach nahi), to woh student gaib ho jata hai. Jis department ka koi student nahi, woh bhi gaib.

Hamare data mein: 20 students, lekin inner join **18 rows** deta hai — Danish aur Nida ka department nahi, aur Physics ka koi student nahi.`,
      ),
      example({
        title: b('Students with their department name', 'Students aur un ke department ka naam'),
        problem: b('Show each student’s first name and the name of their department.', 'Har student ka pehla naam aur us ke department ka naam dikhayein.'),
        sql: 'SELECT s.first_name, d.dept_name\nFROM students s\nJOIN departments d ON s.dept_id = d.dept_id\nORDER BY d.dept_name, s.first_name;',
        lines: [
          ['FROM students s JOIN departments d', 'combine the two tables', 'dono tables ko jorna'],
          ['ON s.dept_id = d.dept_id', 'pair each student with their department row', 'har student ko us ke department ki row se jorna'],
        ],
        why: b('18 rows. Danish (113) and Nida (118) are missing because their dept_id is NULL; Physics is missing because no student points to it.', '18 rows. Danish (113) aur Nida (118) gaib hain kyunke un ka dept_id NULL hai; Physics gaib hai kyunke koi student us ki taraf ishara nahi karta.'),
      }),
      text(
        `**Aliases and ambiguous columns.** Both tables have a column called \`dept_id\`. Writing just \`dept_id\` in SELECT gives **ERROR 42702: column reference "dept_id" is ambiguous** — PostgreSQL does not know which table you mean. Prefix it: \`s.dept_id\` or \`d.dept_id\`. Short table aliases (\`s\`, \`d\`) keep this readable. Once you give a table an alias, use the alias — \`students.first_name\` then fails with "invalid reference to FROM-clause entry".`,
        `**Aliases aur mubham (ambiguous) columns.** Dono tables mein \`dept_id\` naam ka column hai. SELECT mein sirf \`dept_id\` likhne se **ERROR 42702: column reference "dept_id" is ambiguous** aata hai — PostgreSQL ko pata nahi aap kaunsa table keh rahe hain. Aage table likhein: \`s.dept_id\` ya \`d.dept_id\`. Chhote aliases (\`s\`, \`d\`) isay parhne mein aasan rakhte hain. Jab table ko alias de diya to alias hi use karein — phir \`students.first_name\` "invalid reference to FROM-clause entry" deta hai.`,
      ),
      mistake('SELECT first_name, dept_id, dept_name\nFROM students s\nJOIN departments d ON s.dept_id = d.dept_id;', 'SELECT s.first_name, s.dept_id, d.dept_name\nFROM students s\nJOIN departments d ON s.dept_id = d.dept_id;', 'dept_id exists in both tables → "ambiguous". first_name and dept_name exist in only one table, so they work without a prefix, but prefixing everything is a good habit.', 'dept_id dono tables mein hai → "ambiguous". first_name aur dept_name sirf ek table mein hain, to bina prefix chal jate hain, lekin har column ke aage prefix lagana achi aadat hai.'),
      note('warn', 'A comma join with no condition (`FROM students, departments`) pairs EVERY student with EVERY department: 20 × 5 = 100 rows (a Cartesian product / CROSS JOIN). Always write the ON condition.', 'Bina condition ke comma join (`FROM students, departments`) HAR student ko HAR department se jor deta hai: 20 × 5 = 100 rows (Cartesian product / CROSS JOIN). ON condition hamesha likhein.'),
      check(b('Students has 20 rows; 2 have a NULL dept_id. How many rows does `students JOIN departments ON s.dept_id = d.dept_id` return?', 'Students mein 20 rows; 2 ka dept_id NULL hai. `students JOIN departments ON s.dept_id = d.dept_id` kitni rows dega?'), [b('20', '20'), b('18', '18'), b('100', '100'), b('5', '5')], 1, b('NULL never equals anything, so those 2 students have no partner.', 'NULL kisi ke barabar nahi hota, to un 2 students ka koi joda nahi.')),
    ],
  },
  {
    id: 'm6-l2',
    title: b('LEFT, RIGHT and FULL OUTER JOIN', 'LEFT, RIGHT aur FULL OUTER JOIN'),
    blocks: [
      text(
        `Outer joins keep rows that have **no match**, filling the other side with NULL.

- **LEFT JOIN**: every row of the **left** table survives. Unmatched ones get NULLs on the right.
- **RIGHT JOIN**: every row of the **right** table survives.
- **FULL JOIN**: every row of **both** tables survives.

"Left" and "right" simply mean the table written before / after the word JOIN. \`A RIGHT JOIN B\` is the same as \`B LEFT JOIN A\`, so most people only ever write LEFT JOIN.`,
        `Outer joins woh rows bhi rakhte hain jin ka **koi match nahi**, aur doosri taraf NULL bhar dete hain.

- **LEFT JOIN**: **baen (left)** table ki har row bachti hai. Jin ka match nahi un ki right side NULL.
- **RIGHT JOIN**: **daen (right)** table ki har row bachti hai.
- **FULL JOIN**: **dono** tables ki har row bachti hai.

"Left" aur "right" ka matlab bas yeh hai ke table JOIN lafz se pehle likha hai ya baad mein. \`A RIGHT JOIN B\` aur \`B LEFT JOIN A\` ek hi cheez hain, is liye zyada log sirf LEFT JOIN likhte hain.`,
      ),
      visual('venn'),
      table(b('Row counts for students ⟷ departments (verified on the practice DB)', 'students ⟷ departments ke row counts (practice DB par check kiye gaye)'), ['Join', 'Rows', 'Why'], [
        ['INNER', 18, '18 matched pairs'],
        ['LEFT (students first)', 20, '18 + Danish, Nida with NULL dept_name'],
        ['RIGHT (departments second)', 19, '18 + Physics with NULL student'],
        ['FULL', 21, '18 + 2 students + 1 department'],
      ]),
      example({
        title: b('Count students in every department, including empty ones', 'Har department ke students ginna, khaali wale bhi'),
        problem: b('List all 5 departments with their number of students.', 'Paanchon departments aur un ke students ki tadaad.'),
        sql: 'SELECT d.dept_name, COUNT(s.student_id) AS students\nFROM departments d\nLEFT JOIN students s ON s.dept_id = d.dept_id\nGROUP BY d.dept_name\nORDER BY students DESC, d.dept_name;',
        lines: [
          ['FROM departments d LEFT JOIN students s', 'departments on the left → all 5 survive', 'departments left par → paanchon bachte hain'],
          ['COUNT(s.student_id)', 'counts only non-NULL student ids, so Physics gets 0', 'sirf non-NULL student ids ginta hai, to Physics ko 0 milta hai'],
        ],
        why: b('Computer Science 7, Business Administration 4, Electrical Engineering 4, Mathematics 3, Physics 0. With COUNT(*) Physics would wrongly show 1, because its NULL-filled row is still a row.', 'Computer Science 7, Business Administration 4, Electrical Engineering 4, Mathematics 3, Physics 0. COUNT(*) se Physics ghalat tor par 1 dikhata, kyunke NULL wali row bhi row hai.'),
      }),
      text(
        `**Finding missing records** (a classic exam question): LEFT JOIN, then keep only the rows where the right side is NULL.

\`\`\`
SELECT s.student_id, s.first_name
FROM students s
LEFT JOIN enrollments e ON e.student_id = s.student_id
WHERE e.enrollment_id IS NULL;
\`\`\`
This returns Danish (113) and Iqra (120) — students who never enrolled. Test a column that can never be NULL in a real match (normally the right table's primary key).`,
        `**Ghaib records dhoondna** (exam ka mashhoor sawal): LEFT JOIN karein, phir sirf woh rows rakhein jin ki right side NULL ho.

\`\`\`
SELECT s.student_id, s.first_name
FROM students s
LEFT JOIN enrollments e ON e.student_id = s.student_id
WHERE e.enrollment_id IS NULL;
\`\`\`
Yeh Danish (113) aur Iqra (120) deta hai — woh students jinhon ne kabhi enroll nahi kiya. Aisa column test karein jo asal match mein kabhi NULL na ho (aam tor par right table ki primary key).`,
      ),
      example({
        title: b('Courses nobody took', 'Woh courses jo kisi ne nahi liye'),
        problem: b('Which courses have no enrollments at all?', 'Kin courses ki koi enrollment nahi?'),
        sql: 'SELECT c.course_id, c.title\nFROM courses c\nLEFT JOIN enrollments e ON e.course_id = c.course_id\nWHERE e.enrollment_id IS NULL;',
        lines: [
          ['LEFT JOIN enrollments e', 'every course survives', 'har course bachta hai'],
          ['WHERE e.enrollment_id IS NULL', 'keep only courses that found no partner', 'sirf woh courses jinhein koi joda nahi mila'],
        ],
        why: b('Only CS401 Artificial Intelligence. Every other course has at least one enrollment.', 'Sirf CS401 Artificial Intelligence. Baqi har course ki kam az kam ek enrollment hai.'),
      }),
      text(
        `**ON vs WHERE in a LEFT JOIN — the most common trap.** A condition on the *right* table placed in WHERE runs after the join and removes the NULL rows, silently turning your LEFT JOIN into an INNER JOIN.

- \`… LEFT JOIN enrollments e ON e.student_id = s.student_id AND e.semester = 'Fall 2026'\` → **22 rows**: every student, with their Fall 2026 enrolments or NULL.
- \`… LEFT JOIN enrollments e ON e.student_id = s.student_id WHERE e.semester = 'Fall 2026'\` → **10 rows**: students without a Fall 2026 enrolment are gone.`,
        `**LEFT JOIN mein ON vs WHERE — sab se aam jaal.** *Right* table par condition WHERE mein likhein to woh join ke baad chalti hai aur NULL rows hata deti hai, yani aap ka LEFT JOIN chupke se INNER JOIN ban jata hai.

- \`… LEFT JOIN enrollments e ON e.student_id = s.student_id AND e.semester = 'Fall 2026'\` → **22 rows**: har student, Fall 2026 enrolments ke saath ya NULL.
- \`… LEFT JOIN enrollments e ON e.student_id = s.student_id WHERE e.semester = 'Fall 2026'\` → **10 rows**: jin ki Fall 2026 enrolment nahi woh gaib.`,
      ),
      check(b('`departments d RIGHT JOIN students s ON …` keeps all rows of…', '`departments d RIGHT JOIN students s ON …` kis ki saari rows rakhta hai…'), [b('departments', 'departments'), b('students', 'students'), b('both', 'dono'), b('neither', 'kisi ki nahi')], 1, b('students is written after JOIN, so it is the right table.', 'students JOIN ke baad likha hai, to woh right table hai.')),
      check(b('To find departments with no instructors, which WHERE goes after `departments d LEFT JOIN instructors i ON i.dept_id = d.dept_id`?', 'Bina instructors wale departments dhoondne ke liye `departments d LEFT JOIN instructors i ON i.dept_id = d.dept_id` ke baad kaunsa WHERE?'), [b('WHERE d.dept_id IS NULL', 'WHERE d.dept_id IS NULL'), b('WHERE i.instructor_id IS NULL', 'WHERE i.instructor_id IS NULL'), b('WHERE i.instructor_id = NULL', 'WHERE i.instructor_id = NULL'), b('HAVING COUNT(*) = 0', 'HAVING COUNT(*) = 0')], 1, b('The right table’s PK is NULL only when no match was found. (= NULL never works.)', 'Right table ki PK tabhi NULL hoti hai jab match na mila ho. (= NULL kabhi kaam nahi karta.)')),
    ],
  },
  {
    id: 'm6-l3',
    title: b('Joining 3 and 4 tables, JOIN + GROUP BY, duplicate rows', '3 aur 4 tables jorna, JOIN + GROUP BY, dohri rows'),
    blocks: [
      text(
        `To join more tables, keep adding JOIN … ON. Each JOIN takes the result so far and attaches one more table. Follow the foreign keys like a path:

**students → enrollments → courses → instructors**, and **enrollments → marks**.

\`enrollments\` is a **bridge (junction) table**: it links many students to many courses (a many-to-many relationship), so you almost always pass through it.`,
        `Zyada tables jorne ke liye JOIN … ON lagate jayein. Har JOIN ab tak ke result ke saath ek aur table jor deta hai. Foreign keys ko raaste ki tarah follow karein:

**students → enrollments → courses → instructors**, aur **enrollments → marks**.

\`enrollments\` ek **bridge (junction) table** hai: yeh bohat se students ko bohat se courses se jorta hai (many-to-many relationship), is liye aksar is se guzarna parta hai.`,
      ),
      example({
        title: b('Three tables: a student’s timetable', 'Teen tables: ek student ka timetable'),
        problem: b('Show the course titles and semesters for student 101.', 'Student 101 ke courses ke titles aur semesters dikhayein.'),
        sql: "SELECT s.first_name, c.title, e.semester\nFROM students s\nJOIN enrollments e ON e.student_id = s.student_id\nJOIN courses c     ON c.course_id  = e.course_id\nWHERE s.student_id = 101\nORDER BY c.title;",
        lines: [
          ['JOIN enrollments e ON e.student_id = s.student_id', 'student → their enrollment rows', 'student → us ki enrollment rows'],
          ['JOIN courses c ON c.course_id = e.course_id', 'enrollment → course details', 'enrollment → course ki tafseel'],
        ],
        why: b('Ali has 4 enrollments: Data Structures (Spring 2026), Database Systems and Database Systems Lab (Fall 2026), Introduction to Programming (Fall 2025).', 'Ali ki 4 enrollments: Data Structures (Spring 2026), Database Systems aur Database Systems Lab (Fall 2026), Introduction to Programming (Fall 2025).'),
      }),
      example({
        title: b('Four tables: who got an A, in which course', 'Chaar tables: kis ne kis course mein A liya'),
        problem: b('List student first name, course id and final exam mark for every grade A.', 'Har grade A ke liye student ka pehla naam, course id aur final exam ke marks.'),
        sql: "SELECT s.first_name, c.course_id, m.final_exam\nFROM students s\nJOIN enrollments e ON e.student_id = s.student_id\nJOIN courses c     ON c.course_id = e.course_id\nJOIN marks m       ON m.enrollment_id = e.enrollment_id\nWHERE m.grade = 'A'\nORDER BY s.first_name, c.course_id;",
        lines: [['JOIN marks m ON m.enrollment_id = e.enrollment_id', 'marks hangs off enrollments, not students', 'marks, enrollments se jurta hai, students se nahi']],
        why: b('Ayesha (CS101 47, MT201 45) and Fatima (CS101 45, CS201 44).', 'Ayesha (CS101 47, MT201 45) aur Fatima (CS101 45, CS201 44).'),
      }),
      text(
        `**JOIN + GROUP BY.** Join first, then group the joined rows. Use LEFT JOIN when groups with zero matches must appear, and count a column from the right table.

**Duplicate rows (fan-out).** A join returns one row per matching *pair*. If a department has 7 students and 2 instructors, joining departments to **both** tables produces 7 × 2 = 14 rows for that department. Counting or summing over those rows over-counts. Fixes: join only the tables you need, use \`COUNT(DISTINCT …)\`, or aggregate in a subquery first.`,
        `**JOIN + GROUP BY.** Pehle join, phir jori hui rows ko group karein. Jab zero match wale groups bhi dikhane hon to LEFT JOIN use karein aur right table ka column ginein.

**Dohri rows (fan-out).** Join har milne wale *jode* ki ek row deta hai. Agar kisi department ke 7 students aur 2 instructors hain, to departments ko **dono** tables se jorne par us department ki 7 × 2 = 14 rows banti hain. Un rows par COUNT ya SUM zyada ginta hai. Ilaaj: sirf zaroori tables jorein, \`COUNT(DISTINCT …)\` use karein, ya pehle subquery mein aggregate karein.`,
      ),
      example({
        title: b('Seeing fan-out happen', 'Fan-out hote hue dekhna'),
        problem: b('Count students per department while instructors are also joined.', 'Instructors bhi jure hon to har department ke students ginna.'),
        sql: 'SELECT d.dept_name,\n       COUNT(*) AS rows_after_join,\n       COUNT(DISTINCT s.student_id) AS real_students\nFROM departments d\nJOIN students s    ON s.dept_id = d.dept_id\nJOIN instructors i ON i.dept_id = d.dept_id\nGROUP BY d.dept_name\nORDER BY d.dept_name;',
        lines: [
          ['JOIN instructors i …', 'each student row is repeated once per instructor of the department', 'har student row department ke har instructor ke liye dohrai jati hai'],
          ['COUNT(DISTINCT s.student_id)', 'counts each student once', 'har student ko ek baar ginta hai'],
        ],
        why: b('Computer Science: 14 rows but 7 students (2 instructors). Electrical Engineering: 8 rows but 4 students. Mathematics and Business Administration have one instructor each, so no inflation.', 'Computer Science: 14 rows lekin 7 students (2 instructors). Electrical Engineering: 8 rows lekin 4 students. Mathematics aur Business Administration ka ek ek instructor hai, to koi izafa nahi.'),
      }),
      check(b('Each CS student appears twice after joining instructors because…', 'Instructors jorne ke baad har CS student do baar kyun aata hai…'), [b('PostgreSQL bug', 'PostgreSQL ki ghalti'), b('CS has 2 instructors, and a join makes one row per matching pair', 'CS ke 2 instructors hain, aur join har milte jode ki ek row banata hai'), b('DISTINCT was missing in SELECT', 'SELECT mein DISTINCT nahi tha'), b('ON was wrong', 'ON ghalat tha')], 1, b('7 students × 2 instructors = 14 pairs.', '7 students × 2 instructors = 14 jode.')),
    ],
  },
  {
    id: 'm6-l4',
    title: b('SELF JOIN and the instructor’s outer-join example', 'SELF JOIN aur instructor ki outer-join misaal'),
    blocks: [
      text(
        `A **self join** joins a table to itself. You need it when a foreign key points to the **same** table: \`employees.manager_id → employees.emp_id\`.

Give the table two aliases and treat them as two copies: \`e\` = the employee, \`m\` = the manager.`,
        `**Self join** ek table ko khud se jorta hai. Yeh tab chahiye jab foreign key **usi** table ki taraf ishara kare: \`employees.manager_id → employees.emp_id\`.

Table ko do aliases dein aur unhein do copies samjhein: \`e\` = employee, \`m\` = manager.`,
      ),
      example({
        dataset: 'company',
        title: b('Every employee with their manager', 'Har employee aur us ka manager'),
        problem: b('Show each employee and their manager’s name; the CEO has none.', 'Har employee aur us ke manager ka naam; CEO ka koi manager nahi.'),
        sql: 'SELECT e.name AS employee, m.name AS manager\nFROM employees e\nLEFT JOIN employees m ON e.manager_id = m.emp_id\nORDER BY e.emp_id;',
        lines: [
          ['FROM employees e', 'copy 1: the employee', 'copy 1: employee'],
          ['LEFT JOIN employees m ON e.manager_id = m.emp_id', 'copy 2: the row whose emp_id equals my manager_id', 'copy 2: woh row jis ka emp_id mere manager_id ke barabar ho'],
        ],
        why: b('12 rows. Shahid Afridi (CEO) shows NULL as manager; with an INNER JOIN he would vanish and you would get 11 rows.', '12 rows. Shahid Afridi (CEO) ka manager NULL dikhta hai; INNER JOIN se woh gaib ho jate aur 11 rows aatin.'),
      }),
      example({
        dataset: 'company',
        title: b('Self join + GROUP BY: team sizes', 'Self join + GROUP BY: team ka size'),
        problem: b('How many direct reports does each manager have?', 'Har manager ke kitne direct reports hain?'),
        sql: 'SELECT m.name AS manager, COUNT(*) AS reports\nFROM employees e\nJOIN employees m ON e.manager_id = m.emp_id\nGROUP BY m.emp_id, m.name\nORDER BY reports DESC, m.name;',
        lines: [['GROUP BY m.emp_id, m.name', 'one group per manager', 'har manager ka ek group']],
        why: b('Babar Azam 3, Shahid Afridi 3, Wasim Akram 2, and Misbah Ul Haq, Nida Dar, Shaheen Shah 1 each.', 'Babar Azam 3, Shahid Afridi 3, Wasim Akram 2, aur Misbah Ul Haq, Nida Dar, Shaheen Shah 1-1.'),
      }),
      note('instructor', `From the course material (Super/Sub-type overlap example): the instructor joins EMPMAIN with its sub-types EMPMECHANIC and EMPPILOT using **Oracle’s old outer-join syntax**:
\`SELECT * FROM EMPMAIN EM, EMPMECHANIC EC, EMPPILOT EP WHERE (EM.EMPNO = EC.EMPNO(+) AND EM.EMPNO = EP.EMPNO(+))\`
The \`(+)\` marks the side that may be missing. **PostgreSQL does not support (+)** — it gives a syntax error. The PostgreSQL equivalent is two LEFT JOINs (see the example below; the tables exist in the Company dataset).`, `Course material se (Super/Sub-type overlap example): instructor EMPMAIN ko us ke sub-types EMPMECHANIC aur EMPPILOT se **Oracle ke purane outer-join syntax** se jorte hain:
\`SELECT * FROM EMPMAIN EM, EMPMECHANIC EC, EMPPILOT EP WHERE (EM.EMPNO = EC.EMPNO(+) AND EM.EMPNO = EP.EMPNO(+))\`
\`(+)\` us side ko mark karta hai jo ghaib ho sakti hai. **PostgreSQL (+) support nahi karta** — syntax error deta hai. PostgreSQL mein iska mutabadil do LEFT JOINs hain (neeche misaal dekhein; yeh tables Company dataset mein mojood hain).`),
      example({
        dataset: 'company',
        title: b('EMPMAIN with both sub-types (PostgreSQL version)', 'EMPMAIN dono sub-types ke saath (PostgreSQL version)'),
        problem: b('Show every main employee with mechanic and pilot details where they exist.', 'Har main employee, aur jahan mojood ho wahan mechanic aur pilot ki tafseel.'),
        sql: 'SELECT em.empno, em.ename, ec.qualification, ep.license\nFROM empmain em\nLEFT JOIN empmechanic ec ON em.empno = ec.empno\nLEFT JOIN emppilot ep    ON em.empno = ep.empno\nORDER BY em.empno;',
        lines: [
          ['LEFT JOIN empmechanic ec', 'EC.EMPNO(+): mechanic side may be missing', 'EC.EMPNO(+): mechanic wali side ghaib ho sakti hai'],
          ['LEFT JOIN emppilot ep', 'EP.EMPNO(+): pilot side may be missing', 'EP.EMPNO(+): pilot wali side ghaib ho sakti hai'],
        ],
        why: b('SALEEM and NAEEM are both mechanic and pilot (overlap), WASEEM is only a mechanic (license NULL), KALEEM is neither (both NULL). An INNER JOIN would keep only SALEEM and NAEEM.', 'SALEEM aur NAEEM mechanic bhi hain aur pilot bhi (overlap), WASEEM sirf mechanic hai (license NULL), KALEEM dono nahi (dono NULL). INNER JOIN sirf SALEEM aur NAEEM rakhta.'),
      }),
      check(b('Why does a self join need two different aliases?', 'Self join ko do mukhtalif aliases kyun chahiye?'), [b('For speed', 'Raftaar ke liye'), b('So each copy of the same table can be referred to separately', 'Taake ek hi table ki har copy ko alag se pukara ja sake'), b('Because PostgreSQL requires aliases on every join', 'Kyunke PostgreSQL har join par alias mangta hai'), b('To avoid NULLs', 'NULLs se bachne ke liye')], 1, b('Without aliases, employees.name would be ambiguous.', 'Aliases ke baghair employees.name mubham hota.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({ id: 'm6-e1', module: 6, level: 1, type: 'write', dataset: 'university', tables: ['instructors', 'departments'], title: b('Instructor and department', 'Instructor aur department'), prompt: b('Show each instructor’s **name** and their **dept_name**. Only instructors that have a department.', 'Har instructor ka **name** aur us ka **dept_name**. Sirf woh instructors jin ka department hai.'), hint: b('JOIN departments d ON i.dept_id = d.dept_id', 'JOIN departments d ON i.dept_id = d.dept_id'), solution: 'SELECT i.name, d.dept_name FROM instructors i JOIN departments d ON i.dept_id = d.dept_id;', explanation: b('7 rows; Faisal Qureshi (NULL dept) is dropped by the inner join.', '7 rows; Faisal Qureshi (NULL dept) inner join se hat jate hain.') }),
  ex({ id: 'm6-e2', module: 6, level: 2, type: 'write', dataset: 'university', tables: ['courses', 'instructors'], title: b('Every course and its teacher', 'Har course aur us ka ustad'), prompt: b('Show **every** course’s `course_id` and the instructor’s `name`. Courses with no instructor must still appear (with NULL).', '**Har** course ka `course_id` aur instructor ka `name`. Bina instructor wale courses bhi (NULL ke saath) aane chahiyein.'), hint: b('courses LEFT JOIN instructors', 'courses LEFT JOIN instructors'), solution: 'SELECT c.course_id, i.name FROM courses c LEFT JOIN instructors i ON c.instructor_id = i.instructor_id;', explanation: b('11 rows; BA201 has NULL.', '11 rows; BA201 ke saath NULL.') }),
  ex({ id: 'm6-e3', module: 6, level: 2, type: 'write', dataset: 'university', tables: ['students', 'enrollments'], title: b('Never enrolled', 'Kabhi enroll nahi hue'), prompt: b('Show `student_id` and `first_name` of students who have **no enrollments**.', 'Jin students ki **koi enrollment nahi** un ka `student_id` aur `first_name`.'), hint: b('LEFT JOIN … WHERE e.enrollment_id IS NULL', 'LEFT JOIN … WHERE e.enrollment_id IS NULL'), solution: 'SELECT s.student_id, s.first_name FROM students s LEFT JOIN enrollments e ON e.student_id = s.student_id WHERE e.enrollment_id IS NULL;', explanation: b('Danish (113) and Iqra (120).', 'Danish (113) aur Iqra (120).') }),
  ex({ id: 'm6-e4', module: 6, level: 3, type: 'write', dataset: 'university', tables: ['departments', 'instructors'], ordered: true, names: true, title: b('Salary bill per department', 'Har department ka salary bill'), prompt: b('For **every** department (including ones with no instructors), show `dept_name` and **total_salary** of its instructors (0 if none). Highest first.', '**Har** department (bina instructors wale bhi) ka `dept_name` aur us ke instructors ki **total_salary** (koi na ho to 0). Zyada pehle.'), hint: b('LEFT JOIN, COALESCE(SUM(i.salary), 0)', 'LEFT JOIN, COALESCE(SUM(i.salary), 0)'), solution: 'SELECT d.dept_name, COALESCE(SUM(i.salary), 0) AS total_salary FROM departments d LEFT JOIN instructors i ON i.dept_id = d.dept_id GROUP BY d.dept_name ORDER BY total_salary DESC;', explanation: b('CS 460000, EE 425000, Physics 205000, BA 175000, Maths 150000 — every department happens to have an instructor here, but the LEFT JOIN makes the query safe.', 'CS 460000, EE 425000, Physics 205000, BA 175000, Maths 150000 — yahan har department ka instructor hai, lekin LEFT JOIN query ko mehfooz banata hai.') }),
  ex({ id: 'm6-e5', module: 6, level: 3, type: 'write', dataset: 'university', tables: ['students', 'enrollments', 'courses'], title: b('Karachi students’ courses', 'Karachi ke students ke courses'), prompt: b("Show `first_name` and course `title` for every enrollment of students from **Karachi**.", "**Karachi** ke students ki har enrollment ke liye `first_name` aur course ka `title`."), hint: b('students → enrollments → courses, WHERE s.city = …', 'students → enrollments → courses, WHERE s.city = …'), solution: "SELECT s.first_name, c.title FROM students s JOIN enrollments e ON e.student_id = s.student_id JOIN courses c ON c.course_id = e.course_id WHERE s.city = 'Karachi';", explanation: b('Three-table join through the bridge table.', 'Bridge table ke zariye teen tables ka join.') }),
  ex({ id: 'm6-e6', module: 6, level: 3, type: 'fix', dataset: 'university', tables: ['departments', 'students'], title: b('Fix: Physics disappeared', 'Theek karein: Physics gaib ho gaya'), prompt: b('Should list **all 5** departments with their student count (Physics = 0). Fix it.', '**Paanchon** departments un ke students ki ginti ke saath (Physics = 0) aane chahiyein. Theek karein.'), starter: 'SELECT d.dept_name, COUNT(*)\nFROM departments d\nJOIN students s ON s.dept_id = d.dept_id\nGROUP BY d.dept_name;', hint: b('Two problems: the join type and what is counted.', 'Do masle: join ki qism aur kya gina ja raha hai.'), solution: 'SELECT d.dept_name, COUNT(s.student_id) FROM departments d LEFT JOIN students s ON s.dept_id = d.dept_id GROUP BY d.dept_name;', explanation: b('LEFT JOIN keeps Physics; COUNT(s.student_id) gives it 0 instead of 1.', 'LEFT JOIN Physics ko rakhta hai; COUNT(s.student_id) use 1 ki jagah 0 deta hai.') }),
  ex({ id: 'm6-e7', module: 6, level: 3, type: 'fix', dataset: 'university', tables: ['students', 'departments'], title: b('Fix: ambiguous column', 'Theek karein: mubham column'), prompt: b('Show student first name, their dept_id and dept_name. Fix the error.', 'Student ka first name, dept_id aur dept_name. Error theek karein.'), starter: 'SELECT first_name, dept_id, dept_name\nFROM students s\nJOIN departments d ON s.dept_id = d.dept_id;', hint: b('Which table’s dept_id?', 'Kis table ka dept_id?'), solution: 'SELECT s.first_name, s.dept_id, d.dept_name FROM students s JOIN departments d ON s.dept_id = d.dept_id;', explanation: b('Qualify dept_id with an alias.', 'dept_id ke aage alias lagayein.') }),
  ex({ id: 'm6-e8', module: 6, level: 2, type: 'predict', dataset: 'university', title: b('Predict: FULL JOIN rows', 'Andaza: FULL JOIN ki rows'), prompt: b('18 students match a department, 2 students have none, and 1 department (Physics) has no students. How many rows?', '18 students ka department milta hai, 2 ka nahi, aur 1 department (Physics) ka koi student nahi. Kitni rows?'), starter: 'SELECT s.first_name, d.dept_name\nFROM students s\nFULL JOIN departments d ON s.dept_id = d.dept_id;', options: [b('18', '18'), b('20', '20'), b('21', '21'), b('100', '100')], answer: 2, hint: b('Matched + unmatched left + unmatched right.', 'Matched + unmatched left + unmatched right.'), solution: 'SELECT s.first_name, d.dept_name FROM students s FULL JOIN departments d ON s.dept_id = d.dept_id;', explanation: b('18 + 2 + 1 = 21.', '18 + 2 + 1 = 21.') }),
  ex({ id: 'm6-e9', module: 6, level: 3, type: 'write', dataset: 'company', tables: ['employees'], ordered: true, names: true, title: b('Employee and manager', 'Employee aur manager'), prompt: b('Self join: show **employee** (name) and **manager** (manager’s name) for every employee **who has a manager**, ordered by employee name.', 'Self join: jin employees ka **manager hai** un ka **employee** (naam) aur **manager** (manager ka naam), employee naam ki tarteeb.'), hint: b('FROM employees e JOIN employees m ON e.manager_id = m.emp_id', 'FROM employees e JOIN employees m ON e.manager_id = m.emp_id'), solution: 'SELECT e.name AS employee, m.name AS manager FROM employees e JOIN employees m ON e.manager_id = m.emp_id ORDER BY e.name;', explanation: b('11 rows; the CEO is excluded by the inner join.', '11 rows; CEO inner join se nikal jata hai.') }),
  ex({ id: 'm6-e10', module: 6, level: 4, type: 'write', dataset: 'store', tables: ['categories', 'products', 'order_items'], ordered: true, names: true, title: b('Revenue per category', 'Har category ki aamdani'), prompt: b('Show category `name` and **revenue** = SUM(quantity × unit_price) from order_items, for categories that sold something. Highest first.', 'Category ka `name` aur **revenue** = order_items se SUM(quantity × unit_price), sirf jin categories ka kuch bika. Zyada pehle.'), hint: b('categories → products → order_items', 'categories → products → order_items'), solution: 'SELECT c.name, SUM(oi.quantity * oi.unit_price) AS revenue FROM categories c JOIN products p ON p.category_id = c.category_id JOIN order_items oi ON oi.product_id = p.product_id GROUP BY c.name ORDER BY revenue DESC;', explanation: b('Beverages 3850, Personal Care 1920, Snacks 1670, Household 900. Shan Biryani Masala (no category) is excluded by the inner join.', 'Beverages 3850, Personal Care 1920, Snacks 1670, Household 900. Shan Biryani Masala (bina category) inner join se nikal jata hai.') }),
  ex({ id: 'm6-e11', module: 6, level: 4, type: 'write', dataset: 'store', tables: ['customers', 'orders'], title: b('Orders per customer, including zero', 'Har customer ke orders, zero samait'), prompt: b('Show **every** customer’s `name` and their number of orders (0 for customers who never ordered).', '**Har** customer ka `name` aur un ke orders ki tadaad (jinhon ne kabhi order nahi diya un ke liye 0).'), hint: b('LEFT JOIN orders, COUNT(o.order_id)', 'LEFT JOIN orders, COUNT(o.order_id)'), solution: 'SELECT cu.name, COUNT(o.order_id) FROM customers cu LEFT JOIN orders o ON o.customer_id = cu.customer_id GROUP BY cu.customer_id, cu.name;', explanation: b('Noor Fatima and Asad Umar get 0.', 'Noor Fatima aur Asad Umar ko 0 milta hai.') }),
  ex({ id: 'm6-e12', module: 6, level: 5, type: 'write', dataset: 'university', tables: ['instructors', 'courses', 'enrollments'], ordered: true, names: true, title: b('Busiest instructors', 'Sab se masroof instructors'), prompt: b('For instructors who teach at least one enrolled course, show `name` and **enrolled** = total number of enrollments across their courses. Only instructors with **at least 5**. Highest first.', 'Jo instructors kam az kam ek enrolled course parhate hain: `name` aur **enrolled** = un ke tamam courses ki kul enrollments. Sirf jin ki **kam az kam 5**. Zyada pehle.'), hint: b('instructors → courses → enrollments, GROUP BY, HAVING COUNT(*) >= 5', 'instructors → courses → enrollments, GROUP BY, HAVING COUNT(*) >= 5'), solution: 'SELECT i.name, COUNT(*) AS enrolled FROM instructors i JOIN courses c ON c.instructor_id = i.instructor_id JOIN enrollments e ON e.course_id = c.course_id GROUP BY i.instructor_id, i.name HAVING COUNT(*) >= 5 ORDER BY enrolled DESC;', explanation: b('Dr. Ayesha Khan 14, Mr. Usman Tariq 9, Dr. Bilal Ahmed 6.', 'Dr. Ayesha Khan 14, Mr. Usman Tariq 9, Dr. Bilal Ahmed 6.') }),
  ex({ id: 'm6-e13', module: 6, level: 4, type: 'explain', dataset: 'university', title: b('ON vs WHERE in LEFT JOIN', 'LEFT JOIN mein ON vs WHERE'), prompt: b('Query A returns 22 rows; query B returns 10. Why?', 'Query A 22 rows deti hai; query B 10. Kyun?'), starter: "-- A\nSELECT s.first_name, e.course_id FROM students s\nLEFT JOIN enrollments e ON e.student_id = s.student_id AND e.semester = 'Fall 2026';\n\n-- B\nSELECT s.first_name, e.course_id FROM students s\nLEFT JOIN enrollments e ON e.student_id = s.student_id\nWHERE e.semester = 'Fall 2026';", options: [b('B uses an INNER JOIN internally by bug', 'B mein ghalti se INNER JOIN hota hai'), b('In B, WHERE runs after the join and removes rows where e.semester is NULL, so unmatched students vanish', 'B mein WHERE join ke baad chalta hai aur jin rows ka e.semester NULL hai unhein hata deta hai, to unmatched students gaib'), b('A counts duplicates', 'A duplicates ginti hai'), b('They should return the same', 'Dono ka result ek hona chahiye')], answer: 1, hint: b('What is e.semester for a student with no Fall 2026 enrollment?', 'Jis student ki Fall 2026 enrollment nahi us ka e.semester kya hai?'), solution: "SELECT s.first_name, e.course_id FROM students s LEFT JOIN enrollments e ON e.student_id = s.student_id AND e.semester = 'Fall 2026';", explanation: b('Right-table conditions belong in ON when you want to keep unmatched left rows.', 'Unmatched left rows rakhni hon to right table ki conditions ON mein jati hain.') }),
]

const quiz = [
  q(b('Which join returns only rows that have a match in both tables?', 'Kaunsa join sirf woh rows deta hai jin ka dono tables mein match ho?'), [b('LEFT JOIN', 'LEFT JOIN'), b('INNER JOIN', 'INNER JOIN'), b('FULL JOIN', 'FULL JOIN'), b('RIGHT JOIN', 'RIGHT JOIN')], 1, b('INNER keeps matched pairs only.', 'INNER sirf milte jode rakhta hai.')),
  q(b('A foreign key…', 'Foreign key…'), [b('must be unique', 'unique honi chahiye'), b('refers to a primary key (or unique column) in another table', 'doosre table ki primary key (ya unique column) ki taraf ishara karti hai'), b('can never be NULL', 'kabhi NULL nahi ho sakti'), b('is the same as an index', 'index jaisi hi hai')], 1, b('FKs can repeat and can be NULL unless NOT NULL is added.', 'FKs dohra sakti hain aur NULL ho sakti hain jab tak NOT NULL na lagaya ho.')),
  q(b('Best way to find customers who never placed an order?', 'Kabhi order na dene wale customers dhoondne ka behtareen tareeqa?'), [b('INNER JOIN orders WHERE order_id IS NULL', 'INNER JOIN orders WHERE order_id IS NULL'), b('LEFT JOIN orders WHERE o.order_id IS NULL', 'LEFT JOIN orders WHERE o.order_id IS NULL'), b('FULL JOIN without WHERE', 'WHERE ke baghair FULL JOIN'), b('CROSS JOIN', 'CROSS JOIN')], 1, b('Anti-join pattern.', 'Anti-join pattern.')),
  q(b('`FROM students, departments` with no WHERE produces…', 'Bina WHERE ke `FROM students, departments` kya deta hai…'), [b('18 rows', '18 rows'), b('a Cartesian product: 20 × 5 = 100 rows', 'Cartesian product: 20 × 5 = 100 rows'), b('an error', 'error'), b('25 rows', '25 rows')], 1, b('Every row paired with every row.', 'Har row har row ke saath.')),
  q(b('The error «column reference "dept_id" is ambiguous» means…', 'Error «column reference "dept_id" is ambiguous» ka matlab…'), [b('the column does not exist', 'column mojood nahi'), b('more than one joined table has that column; prefix it', 'ek se zyada jure tables mein yeh column hai; prefix lagayein'), b('the join is missing', 'join ghaib hai'), b('the value is NULL', 'value NULL hai')], 1, b('Use s.dept_id or d.dept_id.', 's.dept_id ya d.dept_id use karein.')),
  q(b('A department has 3 students and 4 instructors. Joining departments to both gives how many rows for it?', 'Ek department ke 3 students aur 4 instructors hain. Dono se jorne par us ki kitni rows?'), [b('3', '3'), b('7', '7'), b('12', '12'), b('4', '4')], 2, b('3 × 4 pairs — fan-out.', '3 × 4 jode — fan-out.')),
  q(b('The Oracle condition `EM.EMPNO = EC.EMPNO(+)` is written in PostgreSQL as…', 'Oracle condition `EM.EMPNO = EC.EMPNO(+)` PostgreSQL mein kaise likhi jati hai…'), [b('EMPMAIN EM INNER JOIN EMPMECHANIC EC …', 'EMPMAIN EM INNER JOIN EMPMECHANIC EC …'), b('EMPMAIN EM LEFT JOIN EMPMECHANIC EC ON EM.EMPNO = EC.EMPNO', 'EMPMAIN EM LEFT JOIN EMPMECHANIC EC ON EM.EMPNO = EC.EMPNO'), b('EMPMAIN EM RIGHT JOIN EMPMECHANIC EC …', 'EMPMAIN EM RIGHT JOIN EMPMECHANIC EC …'), b('The same — PostgreSQL supports (+)', 'Waisa hi — PostgreSQL (+) support karta hai')], 1, b('(+) marks the optional side; EMPMAIN keeps all rows.', '(+) optional side ko mark karta hai; EMPMAIN ki saari rows bachti hain.')),
]

export const examOnly: Exercise[] = [
  ex({ id: 'x6-1', module: 6, level: 4, type: 'write', dataset: 'company', tables: ['projects', 'works_on'], ordered: true, names: true, title: b('Project staffing', 'Project staffing'), prompt: b('For **every** project show `name`, **staff** (number of employees working on it) and **total_hours** (0 if none). Order by total_hours descending.', '**Har** project ka `name`, **staff** (us par kaam karne wale employees) aur **total_hours** (koi na ho to 0). total_hours ghatti tarteeb.'), hint: b('LEFT JOIN works_on, COUNT(w.emp_id), COALESCE(SUM(w.hours), 0)', 'LEFT JOIN works_on, COUNT(w.emp_id), COALESCE(SUM(w.hours), 0)'), solution: 'SELECT p.name, COUNT(w.emp_id) AS staff, COALESCE(SUM(w.hours), 0) AS total_hours FROM projects p LEFT JOIN works_on w ON w.project_id = p.project_id GROUP BY p.project_id, p.name ORDER BY total_hours DESC;', explanation: b('Student Portal 4/95, Payroll System 3/60, Mobile App 3/55, Data Warehouse 0/0.', 'Student Portal 4/95, Payroll System 3/60, Mobile App 3/55, Data Warehouse 0/0.') }),
  ex({ id: 'x6-2', module: 6, level: 4, type: 'write', dataset: 'store', tables: ['customers', 'orders', 'order_items'], ordered: true, names: true, title: b('Delivered spending', 'Delivered kharcha'), prompt: b("Show customer `name` and **spent** = SUM(quantity × unit_price) over their **Delivered** orders only. Highest first.", "Customer ka `name` aur **spent** = sirf **Delivered** orders par SUM(quantity × unit_price). Zyada pehle."), hint: b("customers → orders → order_items, WHERE o.status = 'Delivered'", "customers → orders → order_items, WHERE o.status = 'Delivered'"), solution: "SELECT cu.name, SUM(oi.quantity * oi.unit_price) AS spent FROM customers cu JOIN orders o ON o.customer_id = cu.customer_id JOIN order_items oi ON oi.order_id = o.order_id WHERE o.status = 'Delivered' GROUP BY cu.customer_id, cu.name ORDER BY spent DESC;", explanation: b('Imran Ali 1900, Tariq Jamil 1385, Junaid Akhtar 1130, Rabia Anwar 1110, Saba Qamar 660.', 'Imran Ali 1900, Tariq Jamil 1385, Junaid Akhtar 1130, Rabia Anwar 1110, Saba Qamar 660.') }),
]

export const m06: Module = {
  id: 6,
  slug: 'joins',
  title: b('JOINS', 'JOINS'),
  summary: b('Combine tables through primary and foreign keys: INNER, LEFT, RIGHT, FULL, multi-table joins, JOIN + GROUP BY, self joins, missing records and duplicate rows.', 'Primary aur foreign keys ke zariye tables jorna: INNER, LEFT, RIGHT, FULL, kai tables ke joins, JOIN + GROUP BY, self joins, ghaib records aur dohri rows.'),
  prerequisites: b('Modules 01–05.', 'Modules 01–05.'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, table, text, visual } from './h'

const viewCols = (v: string) =>
  `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${v}' ORDER BY ordinal_position;`
const CS_VIEW = 'CREATE VIEW v_cs_students AS\nSELECT student_id, first_name, last_name, dept_id, cgpa\nFROM students\nWHERE dept_id = 1;'

const lessons: Module['lessons'] = [
  {
    id: 'm9-l1',
    title: b('What a view is: CREATE, use, DROP', 'View kya hai: CREATE, istemal, DROP'),
    blocks: [
      text(
        `A **view** is a **saved SELECT query with a name**. It looks like a table — you can SELECT from it, join it, filter it — but it **stores no rows of its own**. Every time you query the view, PostgreSQL runs the saved query against the current base tables, so the view is always up to date.

Why use views?
- **Simplicity**: hide a complicated join behind a simple name.
- **Security**: give users access to some columns/rows only (e.g. no salaries).
- **Consistency**: everyone uses the same definition of "active students".`,
        `**View** ek **naam wali mehfooz SELECT query** hai. Yeh table jaisi lagti hai — is se SELECT, join, filter sab ho sakta hai — lekin yeh **apni koi rows store nahi karti**. Jab bhi view query ki jaye, PostgreSQL mehfooz query ko mojooda base tables par chalata hai, is liye view hamesha taaza rehti hai.

Views kyun?
- **Saadgi**: mushkil join ko ek aasan naam ke peeche chhupana.
- **Security**: users ko sirf kuch columns/rows tak rasai dena (jaise salaries nahi).
- **Yaksaniyat**: "active students" ki ek hi tareef sab use karein.`,
      ),
      visual('view-layer'),
      syntax('CREATE VIEW view_name AS\nSELECT …;\n\nSELECT * FROM view_name;\n\nDROP VIEW view_name;          -- removes only the definition\nDROP VIEW IF EXISTS view_name;', [
        ['CREATE VIEW name AS SELECT …', 'stores the query, not the result', 'query store hoti hai, result nahi'],
        ['SELECT * FROM name', 'runs the stored query now', 'mehfooz query abhi chalti hai'],
        ['DROP VIEW name', 'deletes the view; the base table data is untouched', 'view hat jati hai; base table ka data waisa hi'],
      ]),
      example({
        title: b('A view of Computer Science students', 'Computer Science students ki view'),
        problem: b('Create v_cs_students and query it like a table.', 'v_cs_students banayein aur table ki tarah query karein.'),
        sql: CS_VIEW + '\n\nSELECT first_name, cgpa\nFROM v_cs_students\nWHERE cgpa >= 3.0\nORDER BY cgpa DESC;',
        lines: [
          ['CREATE VIEW v_cs_students AS …', 'saved definition: dept 1 only, 5 columns', 'mehfooz tareef: sirf dept 1, 5 columns'],
          ['FROM v_cs_students WHERE cgpa >= 3.0', 'you can filter a view exactly like a table', 'view ko bilkul table ki tarah filter kar sakte hain'],
        ],
        why: b('Ayesha 3.92, Fatima 3.80, Ali 3.45, Rizwan 3.00. The view has 7 CS students; Maryam (NULL), Usman and Saad fail the filter.', 'Ayesha 3.92, Fatima 3.80, Ali 3.45, Rizwan 3.00. View mein 7 CS students hain; Maryam (NULL), Usman aur Saad filter se reh jate hain.'),
      }),
      example({
        title: b('A view hiding a join', 'Join ko chhupane wali view'),
        problem: b('Create a summary view per department and use it.', 'Har department ki summary view banayein aur use karein.'),
        sql: 'CREATE VIEW v_dept_summary AS\nSELECT d.dept_name,\n       COUNT(s.student_id)      AS students,\n       ROUND(AVG(s.cgpa), 2)    AS avg_cgpa\nFROM departments d\nLEFT JOIN students s ON s.dept_id = d.dept_id\nGROUP BY d.dept_name;\n\nSELECT * FROM v_dept_summary ORDER BY students DESC, dept_name;',
        lines: [['SELECT * FROM v_dept_summary', 'users no longer need to know the join', 'users ko ab join jaanne ki zaroorat nahi']],
        why: b('Computer Science 7 / 3.12, Business Administration 4 / 2.97, Electrical Engineering 4 / 2.99, Mathematics 3 / 3.25, Physics 0 / NULL.', 'Computer Science 7 / 3.12, Business Administration 4 / 2.97, Electrical Engineering 4 / 2.99, Mathematics 3 / 3.25, Physics 0 / NULL.'),
      }),
      note('tip', 'Views created in the SQL Lab stay in your lab session until you press Reset DB or reload the page. Examples in lessons run on a throw-away copy, so they never leave views behind.', 'SQL Lab mein banayi gayi views Reset DB dabane ya page reload karne tak lab session mein rehti hain. Lessons ki misalein aarzi copy par chalti hain, is liye peeche koi view nahi chhortin.'),
      check(b('A view stores…', 'View kya store karti hai…'), [b('a copy of the rows', 'rows ki copy'), b('the query definition only', 'sirf query ki tareef'), b('an index', 'index'), b('the result of the last run', 'pichli dafa ka result')], 1, b('It is re-run on every use, so it always reflects current data.', 'Har istemal par dobara chalti hai, to hamesha mojooda data dikhati hai.')),
    ],
  },
  {
    id: 'm9-l2',
    title: b('CREATE OR REPLACE and how views interact with tables', 'CREATE OR REPLACE aur views ka tables se taluq'),
    blocks: [
      text(
        `**CREATE OR REPLACE VIEW** changes a view’s query without dropping it. PostgreSQL only allows it if the new query keeps **the same columns, with the same names and types, in the same order** — you may only **add new columns at the end**. Otherwise:
- removing a column → *ERROR 42P16: cannot drop columns from view*
- renaming/re-typing a column → *cannot change name/data type of view column*

In those cases: \`DROP VIEW\` and \`CREATE VIEW\` again.

**Views and tables depend on each other.**
- Changing data in the table → the view shows it immediately.
- \`DROP TABLE students;\` while a view uses it → *ERROR 2BP01: cannot drop table students because other objects depend on it*. \`DROP … CASCADE\` would drop the dependent views too.
- A view can be built on another view.`,
        `**CREATE OR REPLACE VIEW** view ko drop kiye baghair us ki query badal deta hai. PostgreSQL yeh tabhi karne deta hai jab nayi query **wahi columns, wahi naam aur types, usi tarteeb** mein rakhe — aap sirf **aakhir mein naye columns jor** sakte hain. Warna:
- column hatana → *ERROR 42P16: cannot drop columns from view*
- column ka naam/type badalna → *cannot change name/data type of view column*

Aise mein: \`DROP VIEW\` aur dobara \`CREATE VIEW\`.

**Views aur tables ek doosre par munhasir hain.**
- Table ka data badle → view foran dikhati hai.
- View students use kar rahi ho aur \`DROP TABLE students;\` → *ERROR 2BP01: cannot drop table students because other objects depend on it*. \`DROP … CASCADE\` munhasir views ko bhi gira deta.
- View doosri view par bhi ban sakti hai.`,
      ),
      example({
        title: b('Adding a column with CREATE OR REPLACE', 'CREATE OR REPLACE se column jorna'),
        problem: b('Add city to v_cs_students.', 'v_cs_students mein city shamil karein.'),
        sql: CS_VIEW + '\n\nCREATE OR REPLACE VIEW v_cs_students AS\nSELECT student_id, first_name, last_name, dept_id, cgpa, city\nFROM students\nWHERE dept_id = 1;\n\nSELECT first_name, city FROM v_cs_students ORDER BY first_name;',
        lines: [['…, cgpa, city', 'the old 5 columns unchanged, new column at the end → allowed', 'purane 5 columns waise hi, naya column aakhir mein → ijazat hai']],
        why: b('7 rows with cities (Ali Karachi, Ayesha Islamabad, Fatima Lahore, …).', '7 rows shehron ke saath (Ali Karachi, Ayesha Islamabad, Fatima Lahore, …).'),
      }),
      mistake(CS_VIEW + '\nCREATE OR REPLACE VIEW v_cs_students AS\nSELECT student_id, first_name FROM students WHERE dept_id = 1;', CS_VIEW + '\nDROP VIEW v_cs_students;\nCREATE VIEW v_cs_students AS\nSELECT student_id, first_name FROM students WHERE dept_id = 1;', 'ERROR 42P16: cannot drop columns from view. Removing columns needs DROP VIEW + CREATE VIEW.', 'ERROR 42P16: cannot drop columns from view. Columns hatane ke liye DROP VIEW + CREATE VIEW chahiye.'),
      example({
        title: b('The view follows the table', 'View table ke peeche chalti hai'),
        problem: b('Change a student’s CGPA in the table, then read the view.', 'Table mein student ka CGPA badlein, phir view parhein.'),
        sql: CS_VIEW + "\n\nUPDATE students SET cgpa = 3.99 WHERE student_id = 111;\nSELECT first_name, cgpa FROM v_cs_students WHERE student_id = 111;",
        lines: [['UPDATE students …', 'the base table is changed', 'base table badla'],],
        why: b('Usman now shows 3.99 in the view — nothing was copied, the view simply re-ran its query.', 'Usman ab view mein 3.99 dikhata hai — kuch copy nahi hua tha, view ne bas query dobara chalayi.'),
      }),
      check(b('Which change is allowed with CREATE OR REPLACE VIEW?', 'CREATE OR REPLACE VIEW se kaunsi tabdeeli jaiz hai?'), [b('Removing a column', 'Column hatana'), b('Renaming a column', 'Column ka naam badalna'), b('Adding a new column at the end', 'Aakhir mein naya column jorna'), b('Changing a column from INT to TEXT', 'Column ko INT se TEXT karna')], 2, b('Existing columns must stay identical.', 'Mojooda columns bilkul waise hi rehne chahiyein.')),
    ],
  },
  {
    id: 'm9-l3',
    title: b('Updatable views and WITH CHECK OPTION (LOCAL / CASCADED)', 'Updatable views aur WITH CHECK OPTION (LOCAL / CASCADED)'),
    blocks: [
      text(
        `**Can you INSERT/UPDATE/DELETE through a view?** Yes, if it is a **simple view**: one table in FROM, no GROUP BY / HAVING / aggregates / DISTINCT / LIMIT / UNION, columns taken directly from the table. PostgreSQL then passes the change to the base table.

Views with joins, GROUP BY or aggregates are **not automatically updatable**: *ERROR 55000: cannot insert into view "v_dept_summary"* (its DETAIL explains why).

**The vanishing-row problem.** Through \`v_cs_students\` (dept 1 only) you can still insert a student with \`dept_id = 2\`. The row goes into students, but it **does not appear in the view** you inserted it through.`,
        `**Kya view ke zariye INSERT/UPDATE/DELETE ho sakta hai?** Haan, agar woh **simple view** ho: FROM mein ek table, GROUP BY / HAVING / aggregates / DISTINCT / LIMIT / UNION nahi, columns seedhe table se. Phir PostgreSQL tabdeeli base table tak pohancha deta hai.

Joins, GROUP BY ya aggregates wali views **khud ba khud updatable nahi**: *ERROR 55000: cannot insert into view "v_dept_summary"* (DETAIL wajah batata hai).

**Gaib hone wali row ka masla.** \`v_cs_students\` (sirf dept 1) ke zariye bhi aap \`dept_id = 2\` wala student daal sakte hain. Row students mein chali jati hai, lekin jis view se daali **us mein nazar nahi aati**.`,
      ),
      syntax('CREATE VIEW v AS SELECT … WHERE condition\nWITH [CASCADED | LOCAL] CHECK OPTION;', [
        ['WITH CHECK OPTION', 'INSERT/UPDATE through the view must produce rows that satisfy the view’s WHERE; otherwise ERROR 44000', 'view ke zariye INSERT/UPDATE aisi rows banaye jo view ke WHERE par poori utrein; warna ERROR 44000'],
        ['CASCADED (the default)', 'also checks the conditions of every view underneath', 'neeche wali har view ki conditions bhi check karta hai'],
        ['LOCAL', 'checks only this view’s condition (plus underlying views that have their own CHECK OPTION)', 'sirf is view ki condition check karta hai (aur neeche ki woh views jin ka apna CHECK OPTION ho)'],
      ]),
      example({
        title: b('WITH CHECK OPTION blocks the vanishing row', 'WITH CHECK OPTION gaib hone wali row ko rokta hai'),
        problem: b('Create a checked CS view and try to insert a non-CS student through it.', 'Check wali CS view banayein aur us ke zariye non-CS student daalne ki koshish karein.'),
        sql: "CREATE VIEW v_cs_checked AS\nSELECT student_id, first_name, last_name, dept_id, cgpa\nFROM students\nWHERE dept_id = 1\nWITH CHECK OPTION;\n\nINSERT INTO v_cs_checked VALUES (130, 'Rida', 'Shah', 1, 3.40);\nINSERT INTO v_cs_checked VALUES (131, 'Kamal', 'Butt', 2, 3.10);",
        lines: [
          ["(130, …, 1, 3.40)", 'dept 1 satisfies the view → inserted', 'dept 1 view par poora → insert'],
          ["(131, …, 2, 3.10)", 'dept 2 would vanish from the view → rejected', 'dept 2 view se gaib ho jata → rad'],
        ],
        why: b('The first INSERT succeeds; the second fails with ERROR 44000: new row violates check option for view "v_cs_checked".', 'Pehla INSERT kamyab; doosra ERROR 44000 deta hai: new row violates check option for view "v_cs_checked".'),
      }),
      text(
        `**LOCAL vs CASCADED — a view on a view.** Base view \`v_cs_students\` (dept_id = 1, **no** check option). On top of it:
- \`v_cs_top_local\` … WHERE cgpa >= 3.5 **WITH LOCAL CHECK OPTION**
- \`v_cs_top_casc\` … WHERE cgpa >= 3.5 **WITH CASCADED CHECK OPTION**

Insert a student with **dept 2, CGPA 3.8** through each (verified on PostgreSQL 17):`,
        `**LOCAL vs CASCADED — view ke upar view.** Base view \`v_cs_students\` (dept_id = 1, check option **nahi**). Us ke upar:
- \`v_cs_top_local\` … WHERE cgpa >= 3.5 **WITH LOCAL CHECK OPTION**
- \`v_cs_top_casc\` … WHERE cgpa >= 3.5 **WITH CASCADED CHECK OPTION**

Har ek ke zariye **dept 2, CGPA 3.8** wala student daalein (PostgreSQL 17 par check kiya gaya):`,
      ),
      table(b('Same INSERT, different outcome', 'Ek hi INSERT, mukhtalif nateeja'), ['Insert through', 'Row (dept, cgpa)', 'Result', 'Why'], [
        ['v_cs_top_local', '(2, 3.8)', 'INSERT 1 — accepted', 'only cgpa >= 3.5 is checked; dept_id = 1 is not'],
        ['v_cs_top_casc', '(2, 3.8)', 'ERROR 44000 … view "v_cs_students"', 'cascades down: dept_id = 1 is also checked'],
        ['v_cs_top_local', '(1, 3.0)', 'ERROR 44000 … view "v_cs_top_local"', 'its own condition fails'],
        ['v_cs_students', '(2, 3.0)', 'INSERT 1 — accepted', 'no check option at all (row vanishes)'],
      ]),
      example({
        title: b('Run the LOCAL vs CASCADED experiment', 'LOCAL vs CASCADED ka tajurba chalayein'),
        problem: b('Build both views and insert the same row.', 'Dono views banayein aur ek hi row daalein.'),
        sql: CS_VIEW + "\n\nCREATE VIEW v_cs_top_local AS\nSELECT * FROM v_cs_students WHERE cgpa >= 3.5\nWITH LOCAL CHECK OPTION;\n\nCREATE VIEW v_cs_top_casc AS\nSELECT * FROM v_cs_students WHERE cgpa >= 3.5\nWITH CASCADED CHECK OPTION;\n\nINSERT INTO v_cs_top_local VALUES (130, 'Local', 'Test', 2, 3.8);\nINSERT INTO v_cs_top_casc  VALUES (131, 'Cascaded', 'Test', 2, 3.8);",
        lines: [
          ['INSERT INTO v_cs_top_local …', 'accepted', 'qabool'],
          ['INSERT INTO v_cs_top_casc …', 'rejected because of the lower view’s condition', 'neeche wali view ki condition ki wajah se rad'],
        ],
        why: b('The first INSERT works (row 130 is now in students with dept 2 — and visible in neither view). The second stops with ERROR 44000 naming v_cs_students.', 'Pehla INSERT chalta hai (row 130 ab students mein dept 2 ke saath hai — aur kisi view mein nazar nahi aati). Doosra ERROR 44000 par rukta hai jo v_cs_students ka naam leta hai.'),
      }),
      note('exam', 'Remember: plain WITH CHECK OPTION = CASCADED. LOCAL ignores conditions of lower views that have no check option of their own.', 'Yaad rakhein: sirf WITH CHECK OPTION = CASCADED. LOCAL neeche ki un views ki conditions nazar andaz karta hai jin ka apna check option nahi.'),
      text(
        `**Limitations of views (summary)**
- Not every view can be updated (joins, GROUP BY, aggregates, DISTINCT).
- A view has no data of its own, so querying it is as expensive as its query.
- CREATE OR REPLACE cannot remove, rename or re-type columns.
- Base tables cannot be dropped while views depend on them (without CASCADE).
- ORDER BY inside a view is allowed but you should still ORDER BY when querying it.`,
        `**Views ki hudood (khulasa)**
- Har view update nahi ho sakti (joins, GROUP BY, aggregates, DISTINCT).
- View ka apna data nahi, to use query karna utna hi mehnga jitni us ki query.
- CREATE OR REPLACE columns hata, rename ya re-type nahi kar sakta.
- Jab tak views munhasir hon, base tables drop nahi ho sakte (CASCADE ke baghair).
- View ke andar ORDER BY jaiz hai lekin query karte waqt phir bhi ORDER BY lagayein.`,
      ),
      check(b('With LOCAL CHECK OPTION on the top view only, a row that fails the LOWER view’s condition…', 'Sirf upar wali view par LOCAL CHECK OPTION ho to jo row NEECHE wali view ki condition fail kare…'), [b('is rejected', 'rad hoti hai'), b('is accepted (if it passes the top view’s own condition)', 'qabool hoti hai (agar upar wali view ki apni condition poori kare)'), b('is converted', 'badal di jati hai'), b('causes a syntax error', 'syntax error deti hai')], 1, b('LOCAL does not cascade down to views without their own check option.', 'LOCAL un neeche wali views tak nahi jata jin ka apna check option nahi.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({
    id: 'm9-e1', module: 9, level: 1, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Karachi students view', 'Karachi students ki view'),
    prompt: b('Create a view **v_karachi_students** showing `student_id`, `first_name` and `cgpa` of students from Karachi.', 'View **v_karachi_students** banayein jo Karachi ke students ka `student_id`, `first_name` aur `cgpa` dikhaye.'),
    hint: b("CREATE VIEW v_karachi_students AS SELECT … WHERE city = 'Karachi';", "CREATE VIEW v_karachi_students AS SELECT … WHERE city = 'Karachi';"),
    solution: "CREATE VIEW v_karachi_students AS SELECT student_id, first_name, cgpa FROM students WHERE city = 'Karachi';",
    explanation: b('7 students. The checker reads the view’s columns and its rows.', '7 students. Checker view ke columns aur rows parhta hai.'),
    verify: [{ sql: viewCols('v_karachi_students') }, { sql: 'SELECT * FROM v_karachi_students;' }],
  }),
  ex({
    id: 'm9-e2', module: 9, level: 3, type: 'build', dataset: 'university', tables: ['courses', 'enrollments'],
    title: b('Course load view', 'Course load ki view'),
    prompt: b('Create **v_course_load** with `course_id`, `title` and **enrolled** (number of enrollments; 0 for courses nobody took).', '**v_course_load** banayein: `course_id`, `title` aur **enrolled** (enrollments ki tadaad; jo course kisi ne nahi liya us ke liye 0).'),
    hint: b('LEFT JOIN + GROUP BY inside the view; COUNT(e.enrollment_id) AS enrolled.', 'View ke andar LEFT JOIN + GROUP BY; COUNT(e.enrollment_id) AS enrolled.'),
    solution: 'CREATE VIEW v_course_load AS SELECT c.course_id, c.title, COUNT(e.enrollment_id) AS enrolled FROM courses c LEFT JOIN enrollments e ON e.course_id = c.course_id GROUP BY c.course_id, c.title;',
    explanation: b('11 rows; CS401 has 0.', '11 rows; CS401 ka 0.'),
    verify: [{ sql: "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'v_course_load' ORDER BY ordinal_position;" }, { sql: 'SELECT * FROM v_course_load;' }],
  }),
  ex({
    id: 'm9-e3', module: 9, level: 2, type: 'complete', dataset: 'university', tables: ['students'],
    title: b('Query a view', 'View ko query karna'),
    prompt: b('The view below is created first. Complete the last query to show the `first_name` of CS students with **no CGPA recorded**.', 'Neeche wali view pehle banti hai. Aakhri query mukammal karein taake jin CS students ka **CGPA darj nahi** un ka `first_name` aaye.'),
    starter: CS_VIEW + '\n\nSELECT first_name\nFROM ___\nWHERE ___;',
    hint: b('FROM v_cs_students WHERE cgpa IS NULL', 'FROM v_cs_students WHERE cgpa IS NULL'),
    solution: CS_VIEW + '\n\nSELECT first_name FROM v_cs_students WHERE cgpa IS NULL;',
    explanation: b('Maryam.', 'Maryam.'),
  }),
  ex({
    id: 'm9-e4', module: 9, level: 3, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Extend a view', 'View ko barhana'),
    prompt: b('v_cs_students is created for you. Using **CREATE OR REPLACE VIEW**, add the column `email` at the end (keep everything else the same).', 'v_cs_students aap ke liye ban chuki hai. **CREATE OR REPLACE VIEW** se aakhir mein `email` column jor dein (baqi sab waisa hi).'),
    starter: CS_VIEW + '\n\n-- your CREATE OR REPLACE here\n',
    hint: b('Repeat the 5 columns in the same order, then email.', '5 columns usi tarteeb mein dohrayein, phir email.'),
    solution: CS_VIEW + '\n\nCREATE OR REPLACE VIEW v_cs_students AS SELECT student_id, first_name, last_name, dept_id, cgpa, email FROM students WHERE dept_id = 1;',
    explanation: b('New columns may only be appended.', 'Naye columns sirf aakhir mein jur sakte hain.'),
    verify: [{ sql: viewCols('v_cs_students') }, { sql: 'SELECT * FROM v_cs_students;' }],
  }),
  ex({
    id: 'm9-e5', module: 9, level: 3, type: 'fix', dataset: 'university', tables: ['students'],
    title: b('Fix: cannot drop columns from view', 'Theek karein: cannot drop columns from view'),
    prompt: b('The view should end up with only `student_id` and `first_name`. The second statement fails — fix the script.', 'View mein aakhir mein sirf `student_id` aur `first_name` hone chahiyein. Doosra statement fail hota hai — script theek karein.'),
    starter: CS_VIEW + '\n\nCREATE OR REPLACE VIEW v_cs_students AS\nSELECT student_id, first_name FROM students WHERE dept_id = 1;',
    hint: b('Drop the view, then create it again.', 'View drop karein, phir dobara banayein.'),
    solution: CS_VIEW + '\n\nDROP VIEW v_cs_students;\nCREATE VIEW v_cs_students AS SELECT student_id, first_name FROM students WHERE dept_id = 1;',
    explanation: b('CREATE OR REPLACE cannot remove columns (42P16).', 'CREATE OR REPLACE columns nahi hata sakta (42P16).'),
    verify: [{ sql: viewCols('v_cs_students') }, { sql: 'SELECT * FROM v_cs_students;' }],
  }),
  ex({
    id: 'm9-e6', module: 9, level: 4, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Good-standing view with CHECK OPTION', 'CHECK OPTION wali good-standing view'),
    prompt: b('Create **v_good_standing**: `student_id`, `first_name`, `last_name`, `cgpa` of students with **cgpa >= 2.5**. Inserts and updates through the view must not be able to create a row with a lower CGPA.', '**v_good_standing** banayein: **cgpa >= 2.5** wale students ka `student_id`, `first_name`, `last_name`, `cgpa`. View ke zariye inserts aur updates kam CGPA wali row na bana sakein.'),
    hint: b('… WHERE cgpa >= 2.5 WITH CHECK OPTION;', '… WHERE cgpa >= 2.5 WITH CHECK OPTION;'),
    solution: 'CREATE VIEW v_good_standing AS SELECT student_id, first_name, last_name, cgpa FROM students WHERE cgpa >= 2.5 WITH CHECK OPTION;',
    explanation: b('Probes: insert 2.0 → 44000; insert 3.0 → OK; update Ali to 1.5 through the view → 44000.', 'Probes: 2.0 insert → 44000; 3.0 insert → OK; view ke zariye Ali ko 1.5 → 44000.'),
    verify: [
      { sql: 'SELECT * FROM v_good_standing;' },
      { probe: "INSERT INTO v_good_standing VALUES (130, 'Low', 'Cgpa', 2.0);" },
      { probe: "INSERT INTO v_good_standing VALUES (130, 'Ok', 'Cgpa', 3.0);" },
      { probe: 'UPDATE v_good_standing SET cgpa = 1.5 WHERE student_id = 101;' },
    ],
  }),
  ex({
    id: 'm9-e7', module: 9, level: 4, type: 'predict', dataset: 'university',
    title: b('Predict: LOCAL check option', 'Andaza: LOCAL check option'),
    prompt: b('What happens to the INSERT?', 'INSERT ka kya hoga?'),
    starter: CS_VIEW + "\n\nCREATE VIEW v_cs_top AS\nSELECT * FROM v_cs_students WHERE cgpa >= 3.5\nWITH LOCAL CHECK OPTION;\n\nINSERT INTO v_cs_top VALUES (130, 'New', 'Student', 2, 3.9);",
    options: [b('Rejected: dept_id 2 is not 1', 'Rad: dept_id 2, 1 nahi'), b('Accepted: only cgpa >= 3.5 is checked', 'Qabool: sirf cgpa >= 3.5 check hota hai'), b('Rejected: views cannot be inserted into', 'Rad: views mein insert nahi hota'), b('Syntax error', 'Syntax error')], answer: 1,
    hint: b('v_cs_students has no check option of its own.', 'v_cs_students ka apna check option nahi.'),
    solution: CS_VIEW + "\n\nCREATE VIEW v_cs_top AS SELECT * FROM v_cs_students WHERE cgpa >= 3.5 WITH LOCAL CHECK OPTION;\n\nINSERT INTO v_cs_top VALUES (130, 'New', 'Student', 2, 3.9);",
    explanation: b('LOCAL checks only v_cs_top’s condition. With CASCADED it would fail (44000).', 'LOCAL sirf v_cs_top ki condition check karta hai. CASCADED ke saath fail hota (44000).'),
  }),
  ex({
    id: 'm9-e8', module: 9, level: 3, type: 'explain', dataset: 'university',
    title: b('Why can’t I insert?', 'Insert kyun nahi hota?'),
    prompt: b('The INSERT fails with ERROR 55000 "cannot insert into view". Why?', 'INSERT ERROR 55000 "cannot insert into view" deta hai. Kyun?'),
    starter: 'CREATE VIEW v_city_count AS\nSELECT city, COUNT(*) AS n FROM students GROUP BY city;\n\nINSERT INTO v_city_count VALUES (\'Multan\', 1);',
    options: [b('City is not unique', 'City unique nahi'), b('Views with GROUP BY/aggregates are not automatically updatable — a count does not map to any single base row', 'GROUP BY/aggregates wali views khud updatable nahi — count kisi ek base row se nahi jurta'), b('Missing WITH CHECK OPTION', 'WITH CHECK OPTION nahi'), b('INSERT needs a column list', 'INSERT ko column list chahiye')], answer: 1,
    hint: b('What row would PostgreSQL have to insert into students?', 'PostgreSQL ko students mein kaunsi row daalni hoti?'),
    solution: 'CREATE VIEW v_city_count AS SELECT city, COUNT(*) AS n FROM students GROUP BY city;\nSELECT * FROM v_city_count;',
    explanation: b('Simple views (one table, no aggregates) are updatable; summary views are read-only.', 'Simple views (ek table, aggregates nahi) updatable hain; summary views sirf parhne ke liye.'),
  }),
  ex({
    id: 'm9-e9', module: 9, level: 2, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Update through a view', 'View ke zariye update'),
    prompt: b('v_cs_students is created for you. **Through the view**, set the CGPA of student **115** to **3.50**.', 'v_cs_students aap ke liye bani hai. **View ke zariye** student **115** ka CGPA **3.50** karein.'),
    starter: CS_VIEW + '\n\n-- your UPDATE here\n',
    hint: b('UPDATE v_cs_students SET cgpa = 3.50 WHERE student_id = 115;', 'UPDATE v_cs_students SET cgpa = 3.50 WHERE student_id = 115;'),
    solution: CS_VIEW + '\n\nUPDATE v_cs_students SET cgpa = 3.50 WHERE student_id = 115;',
    explanation: b('The change lands in the students table.', 'Tabdeeli students table mein jati hai.'),
    verify: [{ sql: 'SELECT student_id, cgpa FROM students;' }],
  }),
  ex({
    id: 'm9-e10', module: 9, level: 5, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Two-level checked views', 'Do manzila checked views'),
    prompt: b('v_cs_students (dept 1, no check option) is created for you. Create **v_cs_honours** on top of it: all its columns where **cgpa >= 3.5**, such that rows inserted through v_cs_honours must satisfy **both** cgpa >= 3.5 **and** dept_id = 1.', 'v_cs_students (dept 1, check option nahi) aap ke liye bani hai. Us ke upar **v_cs_honours** banayein: us ke tamam columns jahan **cgpa >= 3.5**, aur v_cs_honours ke zariye daali gayi rows cgpa >= 3.5 **aur** dept_id = 1 **dono** poori karein.'),
    starter: CS_VIEW + '\n\n-- your CREATE VIEW here\n',
    hint: b('WITH CASCADED CHECK OPTION (or just WITH CHECK OPTION).', 'WITH CASCADED CHECK OPTION (ya sirf WITH CHECK OPTION).'),
    solution: CS_VIEW + '\n\nCREATE VIEW v_cs_honours AS SELECT * FROM v_cs_students WHERE cgpa >= 3.5 WITH CASCADED CHECK OPTION;',
    explanation: b('CASCADED pushes the check down to v_cs_students.', 'CASCADED check ko v_cs_students tak le jata hai.'),
    verify: [
      { sql: 'SELECT * FROM v_cs_honours;' },
      { probe: "INSERT INTO v_cs_honours VALUES (130, 'A', 'B', 1, 3.8);" },
      { probe: "INSERT INTO v_cs_honours VALUES (130, 'A', 'B', 2, 3.8);" },
      { probe: "INSERT INTO v_cs_honours VALUES (130, 'A', 'B', 1, 3.0);" },
    ],
  }),
]

const quiz = [
  q(b('Dropping a view…', 'View drop karne se…'), [b('deletes the base table rows', 'base table ki rows delete'), b('removes only the view definition', 'sirf view ki tareef hat ti hai'), b('drops the base table', 'base table drop'), b('is impossible', 'namumkin')], 1, b('Data lives in tables, not in views.', 'Data tables mein hai, views mein nahi.')),
  q(b('Default type of WITH CHECK OPTION?', 'WITH CHECK OPTION ki default qism?'), [b('LOCAL', 'LOCAL'), b('CASCADED', 'CASCADED'), b('NONE', 'NONE'), b('STRICT', 'STRICT')], 1, b('WITH CHECK OPTION = WITH CASCADED CHECK OPTION.', 'WITH CHECK OPTION = WITH CASCADED CHECK OPTION.')),
  q(b('Which view is automatically updatable?', 'Kaunsi view khud ba khud updatable hai?'), [b('SELECT dept_id, COUNT(*) FROM students GROUP BY dept_id', 'SELECT dept_id, COUNT(*) FROM students GROUP BY dept_id'), b("SELECT student_id, first_name FROM students WHERE city = 'Lahore'", "SELECT student_id, first_name FROM students WHERE city = 'Lahore'"), b('SELECT DISTINCT city FROM students', 'SELECT DISTINCT city FROM students'), b('SELECT s.first_name, d.dept_name FROM students s JOIN departments d …', 'SELECT s.first_name, d.dept_name FROM students s JOIN departments d …')], 1, b('One table, plain columns, no aggregates.', 'Ek table, saade columns, aggregates nahi.')),
  q(b('ERROR 44000 "new row violates check option for view" means…', 'ERROR 44000 "new row violates check option for view" ka matlab…'), [b('the row would not be visible in the view', 'row view mein nazar na aati'), b('duplicate key', 'duplicate key'), b('the view does not exist', 'view mojood nahi'), b('syntax error', 'syntax error')], 0, b('Check option keeps inserted/updated rows inside the view.', 'Check option daali/badli rows ko view ke andar rakhta hai.')),
  q(b('`CREATE OR REPLACE VIEW` that removes a column gives…', 'Column hatane wala `CREATE OR REPLACE VIEW` kya deta hai…'), [b('success', 'kamyabi'), b('ERROR 42P16: cannot drop columns from view', 'ERROR 42P16: cannot drop columns from view'), b('a warning only', 'sirf warning'), b('a new view with another name', 'doosre naam ki nayi view')], 1, b('DROP VIEW first.', 'Pehle DROP VIEW.')),
  q(b('`DROP TABLE students;` while a view selects from students…', 'Jab view students se SELECT karti ho to `DROP TABLE students;`…'), [b('drops both', 'dono drop'), b('fails: other objects depend on it (2BP01)', 'fail: doosri cheezein is par munhasir hain (2BP01)'), b('drops the table, view keeps old data', 'table drop, view purana data rakhti hai'), b('drops only the view', 'sirf view drop')], 1, b('Use DROP … CASCADE only if you really want the views gone too.', 'DROP … CASCADE tabhi jab views bhi hatani hon.')),
]

export const examOnly: Exercise[] = [
  ex({
    id: 'x9-1', module: 9, level: 4, type: 'build', dataset: 'university', tables: ['departments', 'instructors'],
    title: b('Department payroll view', 'Department payroll view'),
    prompt: b('Create **v_dept_payroll** with `dept_name`, **instructors** (count, 0 if none) and **total_salary** (0 if none) for every department.', 'Har department ke liye **v_dept_payroll** banayein: `dept_name`, **instructors** (ginti, koi na ho to 0) aur **total_salary** (koi na ho to 0).'),
    hint: b('LEFT JOIN, COUNT(i.instructor_id), COALESCE(SUM(i.salary), 0).', 'LEFT JOIN, COUNT(i.instructor_id), COALESCE(SUM(i.salary), 0).'),
    solution: 'CREATE VIEW v_dept_payroll AS SELECT d.dept_name, COUNT(i.instructor_id) AS instructors, COALESCE(SUM(i.salary), 0) AS total_salary FROM departments d LEFT JOIN instructors i ON i.dept_id = d.dept_id GROUP BY d.dept_name;',
    explanation: b('5 rows.', '5 rows.'),
    verify: [{ sql: "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'v_dept_payroll' ORDER BY ordinal_position;" }, { sql: 'SELECT * FROM v_dept_payroll;' }],
  }),
  ex({
    id: 'x9-2', module: 9, level: 4, type: 'build', dataset: 'store', tables: ['products'],
    title: b('In-stock products view', 'Stock mein mojood products ki view'),
    prompt: b('Create **v_in_stock** with `product_id`, `name`, `price`, `stock` for products with **stock > 0**, so that an update through the view can never set stock to 0 or below.', '**v_in_stock** banayein: **stock > 0** wale products ka `product_id`, `name`, `price`, `stock`, taake view ke zariye update kabhi stock ko 0 ya kam na kar sake.'),
    hint: b('WITH CHECK OPTION.', 'WITH CHECK OPTION.'),
    solution: 'CREATE VIEW v_in_stock AS SELECT product_id, name, price, stock FROM products WHERE stock > 0 WITH CHECK OPTION;',
    explanation: b('11 products (Harpic has stock 0).', '11 products (Harpic ka stock 0).'),
    verify: [{ sql: 'SELECT * FROM v_in_stock;' }, { probe: 'UPDATE v_in_stock SET stock = 0 WHERE product_id = 1;' }, { probe: 'UPDATE v_in_stock SET stock = 5 WHERE product_id = 1;' }],
  }),
]

export const m09: Module = {
  id: 9,
  slug: 'views',
  title: b('Views', 'Views'),
  summary: b('Saved queries that behave like tables: CREATE / CREATE OR REPLACE / DROP VIEW, updating through views, WITH CHECK OPTION (LOCAL vs CASCADED), and the limitations of views.', 'Mehfooz queries jo tables ki tarah kaam karti hain: CREATE / CREATE OR REPLACE / DROP VIEW, views ke zariye update, WITH CHECK OPTION (LOCAL vs CASCADED), aur views ki hudood.'),
  prerequisites: b('Modules 01–08.', 'Modules 01–08.'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

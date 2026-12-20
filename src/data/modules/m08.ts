import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, table, text, visual } from './h'

/** grader helper: a probe that fails (division by zero) unless the condition is true */
const assert = (setup: string, cond: string) => `${setup}\nSELECT 1 / (COALESCE((${cond}), false))::int;`
const cols = (t: string) =>
  `SELECT column_name, data_type, character_maximum_length, numeric_precision, numeric_scale, is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${t}' ORDER BY ordinal_position;`

const lessons: Module['lessons'] = [
  {
    id: 'm8-l1',
    title: b('CREATE TABLE and data types', 'CREATE TABLE aur data types'),
    blocks: [
      text(
        `**DDL** (Data Definition Language) defines structure: CREATE, ALTER, DROP. **DML** (Data Manipulation Language) changes the rows: INSERT, UPDATE, DELETE.

\`CREATE TABLE\` gives the table a name and lists each column with a **data type**. The type decides what values are accepted.`,
        `**DDL** (Data Definition Language) dhancha banata hai: CREATE, ALTER, DROP. **DML** (Data Manipulation Language) rows badalta hai: INSERT, UPDATE, DELETE.

\`CREATE TABLE\` table ko naam deta hai aur har column ko us ke **data type** ke saath likhta hai. Type tay karta hai ke kaunsi values qabool hongi.`,
      ),
      table(b('PostgreSQL types you need for the exam', 'Exam ke liye zaroori PostgreSQL types'), ['Type', 'Stores', 'Example'], [
        ['INT / INTEGER', 'whole numbers', '42'],
        ['SERIAL or INT GENERATED ALWAYS AS IDENTITY', 'auto-numbered integer (for ids)', '1, 2, 3 …'],
        ['NUMERIC(p, s)', 'exact decimal: p digits in total, s after the point', 'NUMERIC(10,2) → 12345678.90'],
        ['VARCHAR(n)', 'text up to n characters (error if longer)', "'Ali'"],
        ['CHAR(n)', 'fixed length, padded with spaces', "CHAR(1) → 'M'"],
        ['TEXT', 'text of any length', 'long descriptions'],
        ['DATE / TIMESTAMP', 'calendar date / date + time', "'2026-12-21'"],
        ['BOOLEAN', 'true / false / NULL', 'true'],
      ]),
      syntax('CREATE TABLE clubs (\n  club_id   INT PRIMARY KEY,\n  name      VARCHAR(50) NOT NULL UNIQUE,\n  founded   DATE,\n  budget    NUMERIC(10,2) DEFAULT 0 CHECK (budget >= 0)\n);', [
        ['club_id INT PRIMARY KEY', 'column name, type, then constraints', 'column ka naam, type, phir constraints'],
        ['VARCHAR(50) NOT NULL UNIQUE', 'a column may have several constraints', 'ek column par kai constraints ho sakti hain'],
        ['DEFAULT 0', 'value used when INSERT does not mention the column', 'jab INSERT column ka zikr na kare to yeh value lagti hai'],
        [');', 'commas between columns, none after the last one', 'columns ke darmiyan comma, aakhri ke baad nahi'],
      ]),
      example({
        title: b('Create a table and check its structure', 'Table banana aur us ka dhancha dekhna'),
        problem: b('Create clubs, insert one row without a budget, and read it back.', 'clubs banayein, budget ke baghair ek row dalein, aur wapas parhein.'),
        sql: "CREATE TABLE clubs (\n  club_id INT PRIMARY KEY,\n  name    VARCHAR(50) NOT NULL UNIQUE,\n  founded DATE,\n  budget  NUMERIC(10,2) DEFAULT 0 CHECK (budget >= 0)\n);\nINSERT INTO clubs (club_id, name, founded) VALUES (1, 'Chess Society', '2020-09-01');\nSELECT * FROM clubs;",
        lines: [
          ['INSERT INTO clubs (club_id, name, founded)', 'budget is not listed …', 'budget list mein nahi …'],
          ['SELECT * FROM clubs;', '… so it received its DEFAULT, 0.00', '… to use DEFAULT 0.00 mila'],
        ],
        why: b('One row: 1, Chess Society, 2020-09-01, 0.00. This ran on a throw-away copy, so the practice database has no clubs table.', 'Ek row: 1, Chess Society, 2020-09-01, 0.00. Yeh aarzi copy par chala, is liye practice database mein clubs table nahi bana.'),
      }),
      mistake("CREATE TABLE clubs (\n  club_id INT PRIMARY KEY,\n  name VARCHAR(50),\n);", "CREATE TABLE clubs (\n  club_id INT PRIMARY KEY,\n  name VARCHAR(50)\n);", 'syntax error at or near ")": a trailing comma after the last column.', 'syntax error at or near ")": aakhri column ke baad faltu comma.'),
      check(b('Best type for a price like 1499.99?', '1499.99 jaisi qeemat ke liye behtareen type?'), [b('INT', 'INT'), b('NUMERIC(10,2)', 'NUMERIC(10,2)'), b('VARCHAR(10)', 'VARCHAR(10)'), b('DATE', 'DATE')], 1, b('Exact decimals; money should never be stored as text or float.', 'Durust decimals; paisa kabhi text ya float mein store na karein.')),
    ],
  },
  {
    id: 'm8-l2',
    title: b('Constraints: PK, FK, UNIQUE, NOT NULL, CHECK, DEFAULT', 'Constraints: PK, FK, UNIQUE, NOT NULL, CHECK, DEFAULT'),
    blocks: [
      text(
        `**Constraints** are rules the database enforces on every INSERT and UPDATE, so bad data can never get in (this is **data integrity**).

- **PRIMARY KEY** — unique + NOT NULL; one per table (may span several columns).
- **FOREIGN KEY / REFERENCES** — value must exist in the parent table’s key (or be NULL). This is **referential integrity**.
- **UNIQUE** — no duplicates (NULLs are allowed, and several NULLs do not clash).
- **NOT NULL** — a value is mandatory.
- **CHECK (condition)** — the condition must not be false.
- **DEFAULT value** — not a rule, but the value used when none is given.`,
        `**Constraints** woh qawaid hain jo database har INSERT aur UPDATE par lagu karta hai, taake ghalat data andar aa hi na sake (yahi **data integrity** hai).

- **PRIMARY KEY** — unique + NOT NULL; har table mein ek (kai columns par bhi ho sakti hai).
- **FOREIGN KEY / REFERENCES** — value parent table ki key mein mojood ho (ya NULL). Yeh **referential integrity** hai.
- **UNIQUE** — koi dohrai nahi (NULLs allowed hain, aur kai NULLs aapas mein nahi takrate).
- **NOT NULL** — value lazmi hai.
- **CHECK (condition)** — condition false nahi honi chahiye.
- **DEFAULT value** — qaida nahi, balkeh woh value jo kuch na dene par lagti hai.`,
      ),
      text(
        `**Column-level vs table-level constraints.** A constraint written right after a column applies to that column. A constraint written as a separate line inside CREATE TABLE is **table-level** — required when it involves **more than one column**, such as a composite primary key or a multi-column UNIQUE. Table-level constraints can also be named with \`CONSTRAINT name\`, which makes error messages and later ALTERs clearer.`,
        `**Column-level vs table-level constraints.** Jo constraint column ke foran baad likhi jaye woh usi column par lagti hai. Jo CREATE TABLE ke andar alag line mein likhi jaye woh **table-level** hai — yeh tab zaroori hai jab constraint **ek se zyada columns** par ho, jaise composite primary key ya kai columns wali UNIQUE. Table-level constraints ko \`CONSTRAINT naam\` se naam bhi diya ja sakta hai, jis se error messages aur baad ke ALTER wazeh hote hain.`,
      ),
      syntax("CREATE TABLE teaching_assistants (\n  ta_id          INT PRIMARY KEY,                          -- column-level\n  student_id     INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,\n  course_id      VARCHAR(10) NOT NULL,\n  hours_per_week INT CHECK (hours_per_week BETWEEN 1 AND 20),\n  CONSTRAINT ta_course_fk FOREIGN KEY (course_id) REFERENCES courses(course_id),  -- table-level\n  CONSTRAINT ta_once UNIQUE (student_id, course_id)                              -- multi-column\n);", [
        ['REFERENCES students(student_id)', 'column-level foreign key', 'column-level foreign key'],
        ['FOREIGN KEY (course_id) REFERENCES courses(course_id)', 'the same idea written at table level', 'wahi cheez table-level par'],
        ['UNIQUE (student_id, course_id)', 'the PAIR must be unique — needs table level', 'JODA unique ho — table-level chahiye'],
      ]),
      example({
        title: b('Watching constraints reject bad rows', 'Constraints ko ghalat rows rad karte dekhna'),
        problem: b('Try to insert a student with CGPA 4.5.', '4.5 CGPA wala student dalne ki koshish.'),
        sql: "INSERT INTO students (student_id, first_name, last_name, cgpa)\nVALUES (123, 'Test', 'Student', 4.5);",
        lines: [['cgpa NUMERIC(3,2) CHECK (cgpa BETWEEN 0 AND 4)', 'the rule defined on students', 'students par bana qaida']],
        why: b('ERROR 23514: new row for relation "students" violates check constraint "students_cgpa_check". Nothing is inserted.', 'ERROR 23514: new row for relation "students" violates check constraint "students_cgpa_check". Kuch insert nahi hota.'),
      }),
      table(b('Which error code means what', 'Kaunsa error code kya batata hai'), ['Code', 'Constraint', 'Typical cause'], [
        ['23505', 'UNIQUE / PRIMARY KEY', 'duplicate value'],
        ['23502', 'NOT NULL', 'missing value'],
        ['23503', 'FOREIGN KEY', 'parent row does not exist, or delete blocked (NO ACTION)'],
        ['23001', 'FOREIGN KEY … RESTRICT', 'delete of a parent row blocked'],
        ['23514', 'CHECK', 'condition is false'],
      ]),
      check(b('A composite primary key (club_id, student_id) must be written…', 'Composite primary key (club_id, student_id) kaise likhi jayegi…'), [b('after each column: club_id INT PRIMARY KEY, student_id INT PRIMARY KEY', 'har column ke baad: club_id INT PRIMARY KEY, student_id INT PRIMARY KEY'), b('as a table-level constraint: PRIMARY KEY (club_id, student_id)', 'table-level constraint: PRIMARY KEY (club_id, student_id)'), b('with UNIQUE only', 'sirf UNIQUE se'), b('it is not possible', 'mumkin nahi')], 1, b('Two column-level PRIMARY KEYs give "multiple primary keys … are not allowed".', 'Do column-level PRIMARY KEYs "multiple primary keys … are not allowed" deti hain.')),
    ],
  },
  {
    id: 'm8-l3',
    title: b('INSERT, UPDATE, DELETE', 'INSERT, UPDATE, DELETE'),
    blocks: [
      syntax("INSERT INTO students (student_id, first_name, last_name, city)\nVALUES (121, 'Hassan', 'Ali', 'Multan'),\n       (122, 'Rida',   'Shah', 'Lahore');\n\nUPDATE instructors\nSET salary = salary * 1.10\nWHERE dept_id = 1;\n\nDELETE FROM enrollments\nWHERE semester = 'Fall 2026';", [
        ['INSERT INTO t (cols) VALUES (…), (…)', 'always list the columns; several rows at once are allowed; unlisted columns get DEFAULT or NULL', 'columns hamesha likhein; ek saath kai rows ho sakti hain; jo columns list mein nahi unhein DEFAULT ya NULL milta hai'],
        ['UPDATE t SET col = expr WHERE …', 'changes existing rows; the expression can use the old value', 'mojooda rows badalta hai; expression purani value use kar sakta hai'],
        ['DELETE FROM t WHERE …', 'removes rows; the table remains', 'rows hatata hai; table baqi rehta hai'],
      ]),
      note('warn', '**UPDATE or DELETE without WHERE affects every row.** `UPDATE students SET city = \'Lahore\';` moves all 20 students to Lahore. Before running an UPDATE/DELETE, run the same WHERE as a SELECT to see which rows it hits.', '**WHERE ke baghair UPDATE ya DELETE har row par asar karta hai.** `UPDATE students SET city = \'Lahore\';` tamam 20 students ko Lahore bhej deta hai. UPDATE/DELETE se pehle wahi WHERE SELECT ke saath chala kar dekh lein ke kaunsi rows aayengi.'),
      example({
        title: b('A 10% raise for Computer Science', 'Computer Science ke liye 10% izafa'),
        problem: b('Increase the salary of department 1 instructors by 10% and show the result.', 'Department 1 ke instructors ki salary 10% barhayein aur result dikhayein.'),
        sql: 'UPDATE instructors\nSET salary = salary * 1.10\nWHERE dept_id = 1;\n\nSELECT instructor_id, name, salary\nFROM instructors\nWHERE dept_id = 1;',
        lines: [
          ['SET salary = salary * 1.10', 'new value computed from the old one, row by row', 'nayi value purani se, row ba row'],
          ['WHERE dept_id = 1', 'only 2 rows are touched (UPDATE 2)', 'sirf 2 rows badalti hain (UPDATE 2)'],
        ],
        why: b('Dr. Ayesha Khan 250000 → 275000, Dr. Bilal Ahmed 210000 → 231000.', 'Dr. Ayesha Khan 250000 → 275000, Dr. Bilal Ahmed 210000 → 231000.'),
      }),
      example({
        title: b('INSERT with a column list', 'Column list ke saath INSERT'),
        problem: b('Add a student, leaving optional columns empty, and look at the row.', 'Ek student dalein, ikhtiyari columns khaali chhor kar, aur row dekhein.'),
        sql: "INSERT INTO students (student_id, first_name, last_name, city, dept_id)\nVALUES (121, 'Hassan', 'Ali', 'Multan', 1);\n\nSELECT * FROM students WHERE student_id = 121;",
        lines: [['(student_id, first_name, last_name, city, dept_id)', 'gender, cgpa, admission_year, email are not listed → NULL', 'gender, cgpa, admission_year, email list mein nahi → NULL']],
        why: b('The row exists with NULL in the unlisted columns. Inserting student_id 121 a second time would fail with 23505 (duplicate key).', 'Row ban gayi aur jo columns list mein nahi un mein NULL hai. Student_id 121 dobara dalne par 23505 (duplicate key) aata.'),
      }),
      mistake("INSERT INTO students VALUES (125, 'Rida', 'Shah');", "INSERT INTO students (student_id, first_name, last_name)\nVALUES (125, 'Rida', 'Shah');", 'Without a column list, values fill the columns in table order. Here it happens to work (the remaining columns become NULL), but it silently breaks as soon as the value order differs from the table — always name the columns.', 'Column list ke baghair values table ki tarteeb se columns bharti hain. Yahan ittifaq se chal jata hai (baqi columns NULL), lekin jaise hi values ki tarteeb table se mukhtalif ho chupke se ghalat ho jata hai — columns hamesha likhein.'),
      check(b('`DELETE FROM marks;` does what?', '`DELETE FROM marks;` kya karta hai?'), [b('Drops the marks table', 'marks table khatam kar deta hai'), b('Deletes all rows but keeps the table', 'Saari rows delete, table baqi'), b('Error: WHERE required', 'Error: WHERE zaroori'), b('Deletes nothing', 'Kuch delete nahi')], 1, b('No WHERE = every row.', 'WHERE nahi = har row.')),
    ],
  },
  {
    id: 'm8-l4',
    title: b('ON DELETE: CASCADE, SET NULL, RESTRICT, NO ACTION, SET DEFAULT', 'ON DELETE: CASCADE, SET NULL, RESTRICT, NO ACTION, SET DEFAULT'),
    blocks: [
      text(
        `When a **parent** row is deleted, what happens to the **child** rows that reference it? The foreign key’s ON DELETE rule decides:

- **CASCADE** — delete the children too.
- **SET NULL** — keep the children, set their FK to NULL (the column must allow NULL).
- **SET DEFAULT** — set the FK to the column’s DEFAULT (that value must exist in the parent).
- **RESTRICT** — refuse immediately (error 23001).
- **NO ACTION** (the default if you write nothing) — refuse at the end of the statement (error 23503). For everyday use it behaves like RESTRICT.

The same options exist for **ON UPDATE** (when the parent’s key value changes).`,
        `Jab **parent** row delete ho to us ko refer karne wali **child** rows ka kya hota hai? Foreign key ka ON DELETE qaida tay karta hai:

- **CASCADE** — children bhi delete.
- **SET NULL** — children rehte hain, un ki FK NULL ho jati hai (column NULL allow kare).
- **SET DEFAULT** — FK column ke DEFAULT par chali jati hai (woh value parent mein honi chahiye).
- **RESTRICT** — foran mana (error 23001).
- **NO ACTION** (kuch na likhein to yahi default) — statement ke aakhir mein mana (error 23503). Aam istemal mein RESTRICT jaisa.

Yahi options **ON UPDATE** ke liye bhi hain (jab parent ki key value badle).`,
      ),
      visual('fk-delete'),
      table(b('Rules in the University practice database', 'University practice database ke qawaid'), ['Child → parent', 'ON DELETE'], [
        ['enrollments.student_id → students', 'CASCADE'],
        ['marks.enrollment_id → enrollments', 'CASCADE'],
        ['students.dept_id → departments', 'SET NULL'],
        ['instructors.dept_id → departments', 'SET NULL'],
        ['courses.dept_id → departments', 'RESTRICT'],
        ['courses.instructor_id → instructors', 'SET NULL'],
      ]),
      example({
        title: b('CASCADE in a chain', 'Zanjeer mein CASCADE'),
        problem: b('Delete student 101 and count what is left.', 'Student 101 delete karein aur baqi ginein.'),
        sql: 'DELETE FROM students WHERE student_id = 101;\n\nSELECT (SELECT COUNT(*) FROM enrollments) AS enrollments,\n       (SELECT COUNT(*) FROM marks)       AS marks;',
        lines: [
          ['DELETE FROM students …', 'cascades to Ali’s 4 enrollments …', 'Ali ki 4 enrollments tak pohanchta hai …'],
          ['', '… which cascade to their 4 marks rows', '… jo apni 4 marks rows tak pohanchti hain'],
        ],
        why: b('enrollments 42 → 38 and marks 39 → 35. One DELETE removed 9 rows in three tables.', 'enrollments 42 → 38 aur marks 39 → 35. Ek DELETE ne teen tables se 9 rows hata din.'),
      }),
      example({
        title: b('RESTRICT blocks, SET NULL keeps', 'RESTRICT rokta hai, SET NULL rakhta hai'),
        problem: b('Try to delete Mathematics (3), then Physics (5).', 'Mathematics (3) delete karne ki koshish, phir Physics (5).'),
        sql: 'DELETE FROM departments WHERE dept_id = 5;\nSELECT name, dept_id FROM instructors WHERE instructor_id = 8;\nDELETE FROM departments WHERE dept_id = 3;',
        lines: [
          ['dept_id = 5', 'Physics has no courses; its instructor gets dept_id NULL (SET NULL)', 'Physics ka koi course nahi; us ke instructor ka dept_id NULL (SET NULL)'],
          ['dept_id = 3', 'Mathematics still has courses MT101, MT201 → RESTRICT', 'Mathematics ke abhi courses MT101, MT201 hain → RESTRICT'],
        ],
        why: b('The first DELETE works and Dr. Zara Hussain now has dept_id NULL. The third statement fails with ERROR 23001: violates RESTRICT setting of foreign key constraint "courses_dept_id_fkey".', 'Pehla DELETE chal jata hai aur Dr. Zara Hussain ka dept_id ab NULL hai. Teesra statement ERROR 23001 deta hai: violates RESTRICT setting of foreign key constraint "courses_dept_id_fkey".'),
      }),
      check(b('Deleting an order should automatically delete its order_items. Which rule on order_items.order_id?', 'Order delete ho to us ke order_items khud delete hon. order_items.order_id par kaunsa qaida?'), [b('SET NULL', 'SET NULL'), b('CASCADE', 'CASCADE'), b('RESTRICT', 'RESTRICT'), b('NO ACTION', 'NO ACTION')], 1, b('Items have no meaning without their order.', 'Order ke baghair items ka koi matlab nahi.')),
    ],
  },
  {
    id: 'm8-l5',
    title: b('ALTER TABLE, DROP, TRUNCATE — and DELETE vs DROP vs ALTER', 'ALTER TABLE, DROP, TRUNCATE — aur DELETE vs DROP vs ALTER'),
    blocks: [
      syntax("ALTER TABLE students ADD COLUMN phone VARCHAR(20);\nALTER TABLE students DROP COLUMN phone;\nALTER TABLE students ALTER COLUMN city SET NOT NULL;\nALTER TABLE students ALTER COLUMN city SET DEFAULT 'Karachi';\nALTER TABLE students ALTER COLUMN first_name TYPE VARCHAR(50);\nALTER TABLE students RENAME COLUMN city TO home_city;\nALTER TABLE products ADD CONSTRAINT price_above_cost CHECK (price >= cost);\nALTER TABLE products DROP CONSTRAINT price_above_cost;\nALTER TABLE clubs RENAME TO societies;", [
        ['ADD COLUMN / DROP COLUMN', 'change the list of columns; existing rows get NULL (or the DEFAULT) in a new column', 'columns ki list badalna; nayi column mein purani rows ko NULL (ya DEFAULT) milta hai'],
        ['ALTER COLUMN … SET NOT NULL / SET DEFAULT / TYPE', 'change one column’s rules or type (fails if existing data breaks the new rule)', 'ek column ke qawaid ya type badalna (agar mojooda data naya qaida torta ho to fail)'],
        ['ADD CONSTRAINT name …', 'add a rule later; existing rows are checked immediately', 'baad mein qaida lagana; mojooda rows foran check hoti hain'],
        ['RENAME COLUMN / RENAME TO', 'rename a column or the table', 'column ya table ka naam badalna'],
      ]),
      example({
        title: b('Adding a rule to existing data', 'Mojooda data par qaida lagana'),
        problem: b('Make sure no product is ever priced below its cost, then try to break it.', 'Yaqeeni banayein ke koi product apni laagat se sasti na bike, phir torne ki koshish.'),
        dataset: 'store',
        sql: 'ALTER TABLE products ADD CONSTRAINT price_above_cost CHECK (price >= cost);\nUPDATE products SET price = 100 WHERE product_id = 4;',
        lines: [
          ['ADD CONSTRAINT price_above_cost', 'all 12 existing products already satisfy it, so it is accepted', 'tamam 12 mojooda products is par poore utarte hain, to qabool'],
          ['UPDATE … price = 100', 'Tapal costs 450 → violates the new rule', 'Tapal ki laagat 450 → naya qaida toot ta hai'],
        ],
        why: b('The ALTER succeeds; the UPDATE fails with ERROR 23514 … violates check constraint "price_above_cost". Naming the constraint makes the message self-explanatory.', 'ALTER kamyab; UPDATE ERROR 23514 … violates check constraint "price_above_cost" deta hai. Constraint ka naam rakhne se message khud wazeh hota hai.'),
      }),
      table(b('DELETE vs TRUNCATE vs DROP vs ALTER', 'DELETE vs TRUNCATE vs DROP vs ALTER'), ['Command', 'Kind', 'Effect', 'Table still exists?'], [
        ['DELETE FROM t [WHERE …]', 'DML', 'removes some or all rows, row by row; ON DELETE rules fire', 'yes'],
        ['TRUNCATE t', 'DDL', 'removes all rows at once (fast); refused if other tables reference t, unless TRUNCATE … CASCADE', 'yes'],
        ['DROP TABLE t', 'DDL', 'removes the table: structure, data, constraints, indexes', 'no'],
        ['ALTER TABLE t …', 'DDL', 'changes the structure; data stays', 'yes'],
      ]),
      text(
        `**DROP TABLE and dependencies.** \`DROP TABLE departments;\` fails (error 2BP01) because other tables’ foreign keys and views depend on it. \`DROP TABLE departments CASCADE;\` drops those foreign key **constraints** and dependent views too (not the child tables or their rows). \`DROP TABLE IF EXISTS t;\` avoids an error when t does not exist.`,
        `**DROP TABLE aur dependencies.** \`DROP TABLE departments;\` fail hota hai (error 2BP01) kyunke doosre tables ki foreign keys aur views is par munhasir hain. \`DROP TABLE departments CASCADE;\` un foreign key **constraints** aur munhasir views ko bhi khatam kar deta hai (child tables ya un ki rows ko nahi). \`DROP TABLE IF EXISTS t;\` error se bachata hai jab t mojood na ho.`,
      ),
      note('exam', 'Typical viva/exam question: "Difference between DELETE, TRUNCATE and DROP?" — DELETE is DML, can have WHERE and removes rows; TRUNCATE empties the whole table quickly; DROP removes the table itself.', 'Aam viva/exam sawal: "DELETE, TRUNCATE aur DROP mein farq?" — DELETE DML hai, WHERE le sakta hai aur rows hatata hai; TRUNCATE poora table jaldi khaali karta hai; DROP khud table ko khatam karta hai.'),
      check(b('You need to add an email column to an existing table without losing data. Which command?', 'Data khoye baghair mojooda table mein email column chahiye. Kaunsa command?'), [b('DROP TABLE then CREATE TABLE', 'DROP TABLE phir CREATE TABLE'), b('ALTER TABLE … ADD COLUMN', 'ALTER TABLE … ADD COLUMN'), b('UPDATE … SET email', 'UPDATE … SET email'), b('INSERT INTO … (email)', 'INSERT INTO … (email)')], 1, b('ALTER changes structure, keeps rows.', 'ALTER dhancha badalta hai, rows rakhta hai.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({
    id: 'm8-e1', module: 8, level: 2, type: 'build', dataset: 'university', tables: [],
    title: b('Create the clubs table', 'clubs table banayein'),
    prompt: b('Create table **clubs** with: `club_id` INT primary key; `name` VARCHAR(50), required and unique; `founded` DATE; `budget` NUMERIC(10,2) with default **0** that can never be negative.', 'Table **clubs** banayein: `club_id` INT primary key; `name` VARCHAR(50), lazmi aur unique; `founded` DATE; `budget` NUMERIC(10,2) jis ka default **0** ho aur kabhi negative na ho.'),
    hint: b('NOT NULL UNIQUE on name; DEFAULT 0 CHECK (budget >= 0) on budget.', 'name par NOT NULL UNIQUE; budget par DEFAULT 0 CHECK (budget >= 0).'),
    solution: 'CREATE TABLE clubs (\n  club_id INT PRIMARY KEY,\n  name VARCHAR(50) NOT NULL UNIQUE,\n  founded DATE,\n  budget NUMERIC(10,2) DEFAULT 0 CHECK (budget >= 0)\n);',
    explanation: b('The checker inspects the column types and then tries inserts that each constraint must reject (duplicate name, missing name, negative budget, duplicate id) and checks the default.', 'Checker column types dekhta hai aur phir aise inserts try karta hai jinhein har constraint ko rad karna chahiye (dohra naam, naam ghaib, negative budget, dohri id) aur default check karta hai.'),
    verify: [
      { sql: cols('clubs') },
      { probe: "INSERT INTO clubs (club_id, name) VALUES (1, 'A'), (2, 'A');" },
      { probe: 'INSERT INTO clubs (club_id) VALUES (1);' },
      { probe: "INSERT INTO clubs (club_id, name, budget) VALUES (1, 'A', -5);" },
      { probe: "INSERT INTO clubs (club_id, name) VALUES (1, 'A'), (1, 'B');" },
      { probe: "INSERT INTO clubs (club_id, name, founded, budget) VALUES (1, 'A', '2020-01-01', 100.50);" },
      { probe: assert("INSERT INTO clubs (club_id, name) VALUES (1, 'A');", 'SELECT budget = 0 FROM clubs') },
    ],
  }),
  ex({
    id: 'm8-e2', module: 8, level: 4, type: 'build', dataset: 'university', tables: ['students', 'courses'],
    title: b('Teaching assistants table', 'Teaching assistants table'),
    prompt: b('Create **teaching_assistants**: `ta_id` INT primary key; `student_id` INT, required, references students — if the student is deleted their TA rows are deleted too; `course_id` VARCHAR(10), required, references courses; `hours_per_week` INT between **1 and 20**. A student may be TA for the same course **only once**.', '**teaching_assistants** banayein: `ta_id` INT primary key; `student_id` INT, lazmi, students ko refer kare — student delete ho to us ki TA rows bhi delete hon; `course_id` VARCHAR(10), lazmi, courses ko refer kare; `hours_per_week` INT **1 se 20** ke darmiyan. Ek student ek course ka TA **sirf ek dafa** ban sakta hai.'),
    hint: b('ON DELETE CASCADE, CHECK (… BETWEEN 1 AND 20), table-level UNIQUE (student_id, course_id).', 'ON DELETE CASCADE, CHECK (… BETWEEN 1 AND 20), table-level UNIQUE (student_id, course_id).'),
    solution: 'CREATE TABLE teaching_assistants (\n  ta_id INT PRIMARY KEY,\n  student_id INT NOT NULL REFERENCES students(student_id) ON DELETE CASCADE,\n  course_id VARCHAR(10) NOT NULL REFERENCES courses(course_id),\n  hours_per_week INT CHECK (hours_per_week BETWEEN 1 AND 20),\n  UNIQUE (student_id, course_id)\n);',
    explanation: b('Column-level FKs, a CHECK, and a two-column UNIQUE at table level. The checker tries a valid row, an unknown student, an unknown course, 25 hours, a duplicate pair, a missing student, and deleting a student who is a TA.', 'Column-level FKs, ek CHECK, aur table-level par do columns ki UNIQUE. Checker ek sahi row, anjaan student, anjaan course, 25 ghante, dohra joda, ghaib student, aur TA student ko delete karna try karta hai.'),
    verify: [
      { sql: cols('teaching_assistants') },
      { probe: "INSERT INTO teaching_assistants VALUES (1, 101, 'CS101', 5);" },
      { probe: "INSERT INTO teaching_assistants VALUES (1, 999, 'CS101', 5);" },
      { probe: "INSERT INTO teaching_assistants VALUES (1, 101, 'XX999', 5);" },
      { probe: "INSERT INTO teaching_assistants VALUES (1, 101, 'CS101', 25);" },
      { probe: "INSERT INTO teaching_assistants VALUES (1, 101, 'CS101', 5), (2, 101, 'CS101', 3);" },
      { probe: "INSERT INTO teaching_assistants VALUES (1, NULL, 'CS101', 5);" },
      { probe: assert("INSERT INTO teaching_assistants VALUES (1, 101, 'CS101', 5);\nDELETE FROM students WHERE student_id = 101;", 'SELECT COUNT(*) = 0 FROM teaching_assistants') },
    ],
  }),
  ex({
    id: 'm8-e3', module: 8, level: 1, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Insert a student', 'Ek student dalein'),
    prompt: b("Insert student **121**, Hassan Ali, male, from Multan, department 1, CGPA 3.30, admitted 2026, no email.", "Student **121** dalein: Hassan Ali, male, Multan se, department 1, CGPA 3.30, 2026 mein admit, email nahi."),
    hint: b("INSERT INTO students (student_id, first_name, last_name, gender, city, dept_id, cgpa, admission_year) VALUES (…);", "INSERT INTO students (student_id, first_name, last_name, gender, city, dept_id, cgpa, admission_year) VALUES (…);"),
    solution: "INSERT INTO students (student_id, first_name, last_name, gender, city, dept_id, cgpa, admission_year) VALUES (121, 'Hassan', 'Ali', 'M', 'Multan', 1, 3.30, 2026);",
    explanation: b('email is left out, so it is NULL.', 'email chhor diya, to NULL.'),
    verify: [{ sql: 'SELECT * FROM students WHERE student_id = 121;' }, { sql: 'SELECT COUNT(*) FROM students;' }],
  }),
  ex({
    id: 'm8-e4', module: 8, level: 2, type: 'build', dataset: 'university', tables: ['instructors'],
    title: b('Salary raise', 'Tankhwah mein izafa'),
    prompt: b('Give every instructor of **department 2** a raise of **15,000**. No one else may change.', '**Department 2** ke har instructor ki salary mein **15,000** ka izafa karein. Kisi aur ki nahi badalni chahiye.'),
    hint: b('UPDATE … SET salary = salary + 15000 WHERE dept_id = 2;', 'UPDATE … SET salary = salary + 15000 WHERE dept_id = 2;'),
    solution: 'UPDATE instructors SET salary = salary + 15000 WHERE dept_id = 2;',
    explanation: b('Sana Mirza 245000, Kamran Ali 210000.', 'Sana Mirza 245000, Kamran Ali 210000.'),
    verify: [{ sql: 'SELECT instructor_id, salary FROM instructors;' }],
  }),
  ex({
    id: 'm8-e5', module: 8, level: 3, type: 'fix', dataset: 'university', tables: ['students'],
    title: b('Fix: everyone moved to Lahore', 'Theek karein: sab Lahore chale gaye'),
    prompt: b('Only **Danish (113)** moved to Lahore and joined department 1. This statement is dangerous — fix it.', 'Sirf **Danish (113)** Lahore gaya aur department 1 mein aaya. Yeh statement khatarnak hai — theek karein.'),
    starter: "UPDATE students\nSET city = 'Lahore', dept_id = 1;",
    hint: b('Which rows does an UPDATE without WHERE change?', 'WHERE ke baghair UPDATE kaunsi rows badalta hai?'),
    solution: "UPDATE students SET city = 'Lahore', dept_id = 1 WHERE student_id = 113;",
    explanation: b('Always restrict UPDATE with WHERE on the primary key.', 'UPDATE ko hamesha primary key par WHERE se mehdood karein.'),
    verify: [{ sql: 'SELECT student_id, city, dept_id FROM students;' }],
  }),
  ex({
    id: 'm8-e6', module: 8, level: 3, type: 'build', dataset: 'store', tables: ['orders', 'order_items'],
    title: b('Remove cancelled orders', 'Cancelled orders hatayein'),
    prompt: b("Delete all orders with status **'Cancelled'** (their order_items must disappear too — check the FK rule first).", "**'Cancelled'** status wale tamam orders delete karein (un ke order_items bhi khatam hone chahiyein — pehle FK ka qaida check karein)."),
    hint: b('order_items.order_id is ON DELETE CASCADE, so one DELETE is enough.', 'order_items.order_id ON DELETE CASCADE hai, to ek DELETE kaafi hai.'),
    solution: "DELETE FROM orders WHERE status = 'Cancelled';",
    explanation: b('orders 9 → 8, order_items 20 → 19.', 'orders 9 → 8, order_items 20 → 19.'),
    verify: [{ sql: 'SELECT order_id FROM orders;' }, { sql: 'SELECT order_id, product_id FROM order_items;' }],
  }),
  ex({
    id: 'm8-e7', module: 8, level: 3, type: 'predict', dataset: 'university',
    title: b('Predict: deleting a department', 'Andaza: department delete karna'),
    prompt: b('courses.dept_id uses ON DELETE RESTRICT, students.dept_id uses SET NULL. Mathematics (3) has 3 students and 2 courses. What happens?', 'courses.dept_id ON DELETE RESTRICT, students.dept_id SET NULL hai. Mathematics (3) ke 3 students aur 2 courses hain. Kya hoga?'),
    starter: 'DELETE FROM departments WHERE dept_id = 3;',
    options: [b('Department, its courses and students are deleted', 'Department, us ke courses aur students delete'), b('Department deleted; students get NULL dept_id; courses deleted', 'Department delete; students ka dept_id NULL; courses delete'), b('ERROR — nothing changes, because courses still reference it (RESTRICT)', 'ERROR — kuch nahi badalta, kyunke courses abhi bhi refer karte hain (RESTRICT)'), b('Department deleted, everything else unchanged', 'Department delete, baqi sab waisa hi')], answer: 2,
    hint: b('A statement is all-or-nothing.', 'Statement ya poora hota hai ya bilkul nahi.'),
    solution: 'DELETE FROM departments WHERE dept_id = 3;',
    explanation: b('ERROR 23001. Because the statement fails, the SET NULL on students is also undone — statements are atomic.', 'ERROR 23001. Statement fail hone se students par SET NULL bhi wapas ho jata hai — statements atomic hain.'),
  }),
  ex({
    id: 'm8-e8', module: 8, level: 3, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Add a scholarship flag', 'Scholarship ka nishan'),
    prompt: b('Add a column **scholarship** of type BOOLEAN to students. It must be **required** and default to **false** (existing students get false).', 'Students mein **scholarship** naam ka BOOLEAN column shamil karein. Yeh **lazmi** ho aur default **false** ho (mojooda students ko false mile).'),
    hint: b('ALTER TABLE students ADD COLUMN scholarship BOOLEAN NOT NULL DEFAULT false;', 'ALTER TABLE students ADD COLUMN scholarship BOOLEAN NOT NULL DEFAULT false;'),
    solution: 'ALTER TABLE students ADD COLUMN scholarship BOOLEAN NOT NULL DEFAULT false;',
    explanation: b('With a DEFAULT, existing rows are filled, so NOT NULL can be added in the same statement.', 'DEFAULT ki wajah se purani rows bhar jati hain, to NOT NULL usi statement mein lag sakta hai.'),
    verify: [{ sql: cols('students') }, { sql: 'SELECT student_id, scholarship FROM students;' }, { probe: 'UPDATE students SET scholarship = NULL WHERE student_id = 101;' }],
  }),
  ex({
    id: 'm8-e9', module: 8, level: 4, type: 'build', dataset: 'store', tables: ['products'],
    title: b('Price must cover cost', 'Qeemat laagat se kam na ho'),
    prompt: b('Add a constraint to **products** so that `price` can never be lower than `cost`. Then put a **unique** rule on product `name`.', '**products** par constraint lagayein ke `price` kabhi `cost` se kam na ho. Phir product `name` par **unique** qaida lagayein.'),
    hint: b('ALTER TABLE … ADD CONSTRAINT … CHECK (price >= cost); ALTER TABLE … ADD CONSTRAINT … UNIQUE (name);', 'ALTER TABLE … ADD CONSTRAINT … CHECK (price >= cost); ALTER TABLE … ADD CONSTRAINT … UNIQUE (name);'),
    solution: 'ALTER TABLE products ADD CONSTRAINT price_above_cost CHECK (price >= cost);\nALTER TABLE products ADD CONSTRAINT products_name_unique UNIQUE (name);',
    explanation: b('Constraint names are your choice; the checker tests behaviour.', 'Constraint ke naam aap ki marzi; checker rawaiya test karta hai.'),
    verify: [
      { probe: 'UPDATE products SET price = 100 WHERE product_id = 4;' },
      { probe: 'UPDATE products SET price = cost WHERE product_id = 4;' },
      { probe: "UPDATE products SET name = 'Lux Soap' WHERE product_id = 1;" },
      { sql: 'SELECT product_id, price, name FROM products;' },
    ],
  }),
  ex({
    id: 'm8-e10', module: 8, level: 2, type: 'explain', dataset: 'store',
    title: b('DELETE, TRUNCATE or DROP?', 'DELETE, TRUNCATE ya DROP?'),
    prompt: b('You want to empty the **sales_log** table completely but keep it for new data. Which is the most suitable?', 'Aap **sales_log** table ko poora khaali karna chahte hain lekin naye data ke liye rakhna chahte hain. Sab se munasib kya hai?'),
    options: [b('DROP TABLE sales_log;', 'DROP TABLE sales_log;'), b('TRUNCATE sales_log;', 'TRUNCATE sales_log;'), b('ALTER TABLE sales_log DROP COLUMN amount;', 'ALTER TABLE sales_log DROP COLUMN amount;'), b('DELETE FROM sales_log WHERE sale_id = 1;', 'DELETE FROM sales_log WHERE sale_id = 1;')], answer: 1,
    hint: b('Keep the table, remove all rows.', 'Table rakhna, saari rows hatana.'),
    solution: 'TRUNCATE sales_log;',
    explanation: b('TRUNCATE removes all rows at once. DELETE FROM sales_log; (no WHERE) also works but is slower on 20,000 rows. DROP removes the table itself.', 'TRUNCATE saari rows ek saath hatata hai. DELETE FROM sales_log; (bina WHERE) bhi chalta hai lekin 20,000 rows par dheema hai. DROP khud table hata deta hai.'),
  }),
  ex({
    id: 'm8-e11', module: 8, level: 5, type: 'build', dataset: 'university', tables: ['departments', 'instructors'],
    title: b('Department heads', 'Department heads'),
    prompt: b('Create **department_heads**: `dept_id` INT, the primary key, referencing departments — when the department is deleted, its head row is deleted; `instructor_id` INT referencing instructors — each instructor can head **at most one** department, and if the instructor is deleted the column becomes **NULL**; `since` DATE, required.', '**department_heads** banayein: `dept_id` INT, primary key, departments ko refer kare — department delete ho to head ki row bhi delete; `instructor_id` INT instructors ko refer kare — ek instructor **zyada se zyada ek** department ka head, aur instructor delete ho to column **NULL** ho jaye; `since` DATE, lazmi.'),
    hint: b('PRIMARY KEY REFERENCES … ON DELETE CASCADE; UNIQUE REFERENCES … ON DELETE SET NULL; NOT NULL.', 'PRIMARY KEY REFERENCES … ON DELETE CASCADE; UNIQUE REFERENCES … ON DELETE SET NULL; NOT NULL.'),
    solution: 'CREATE TABLE department_heads (\n  dept_id INT PRIMARY KEY REFERENCES departments(dept_id) ON DELETE CASCADE,\n  instructor_id INT UNIQUE REFERENCES instructors(instructor_id) ON DELETE SET NULL,\n  since DATE NOT NULL\n);',
    explanation: b('Two different ON DELETE rules in one table. The checker deletes Physics (5) and instructor 1 and looks at what remains.', 'Ek table mein do mukhtalif ON DELETE qawaid. Checker Physics (5) aur instructor 1 ko delete karke dekhta hai kya bacha.'),
    verify: [
      { sql: cols('department_heads') },
      { probe: "INSERT INTO department_heads VALUES (1, 1, '2024-01-01');" },
      { probe: "INSERT INTO department_heads VALUES (1, 1, '2024-01-01'), (2, 1, '2024-01-01');" },
      { probe: "INSERT INTO department_heads VALUES (1, 1, NULL);" },
      { probe: "INSERT INTO department_heads VALUES (9, 1, '2024-01-01');" },
      { probe: assert("INSERT INTO department_heads VALUES (5, 8, '2024-01-01');\nDELETE FROM departments WHERE dept_id = 5;", 'SELECT COUNT(*) = 0 FROM department_heads') },
      { probe: assert("INSERT INTO department_heads VALUES (1, 1, '2024-01-01');\nDELETE FROM instructors WHERE instructor_id = 1;", 'SELECT instructor_id IS NULL FROM department_heads WHERE dept_id = 1') },
    ],
  }),
  ex({
    id: 'm8-e12', module: 8, level: 4, type: 'build', dataset: 'store', tables: ['customers', 'orders'],
    title: b('Close an account', 'Account band karna'),
    prompt: b('Customer **7** (Asad Umar) asks to be removed, and every customer from **Karachi** without a phone number must get phone **\'N/A\'**. Write both statements.', 'Customer **7** (Asad Umar) hatna chahte hain, aur **Karachi** ke har customer jis ka phone number nahi us ka phone **\'N/A\'** kar dein. Dono statements likhein.'),
    hint: b("DELETE … WHERE customer_id = 7; UPDATE … SET phone = 'N/A' WHERE city = 'Karachi' AND phone IS NULL;", "DELETE … WHERE customer_id = 7; UPDATE … SET phone = 'N/A' WHERE city = 'Karachi' AND phone IS NULL;"),
    solution: "DELETE FROM customers WHERE customer_id = 7;\nUPDATE customers SET phone = 'N/A' WHERE city = 'Karachi' AND phone IS NULL;",
    explanation: b('Junaid Akhtar gets N/A. Note `phone IS NULL`, not `= NULL`.', 'Junaid Akhtar ko N/A milta hai. `phone IS NULL` likhein, `= NULL` nahi.'),
    verify: [{ sql: 'SELECT customer_id, phone FROM customers;' }],
  }),
]

const quiz = [
  q(b('Which of these is DML?', 'In mein se DML kaunsa hai?'), [b('CREATE TABLE', 'CREATE TABLE'), b('ALTER TABLE', 'ALTER TABLE'), b('UPDATE', 'UPDATE'), b('DROP TABLE', 'DROP TABLE')], 2, b('INSERT, UPDATE, DELETE change data.', 'INSERT, UPDATE, DELETE data badalte hain.')),
  q(b('A PRIMARY KEY implies…', 'PRIMARY KEY ka matlab…'), [b('UNIQUE only', 'sirf UNIQUE'), b('NOT NULL only', 'sirf NOT NULL'), b('UNIQUE and NOT NULL', 'UNIQUE aur NOT NULL'), b('a foreign key', 'foreign key')], 2, b('Both rules together.', 'Dono qawaid ek saath.')),
  q(b('A UNIQUE column can contain…', 'UNIQUE column mein kya ho sakta hai…'), [b('no NULLs', 'koi NULL nahi'), b('several NULLs', 'kai NULLs'), b('duplicates if NOT NULL', 'NOT NULL ho to duplicates'), b('only numbers', 'sirf numbers')], 1, b('NULLs are not equal to each other, so they do not clash (default behaviour).', 'NULLs aapas mein barabar nahi, to nahi takrate (default rawaiya).')),
  q(b('With ON DELETE SET NULL, deleting a parent row…', 'ON DELETE SET NULL ke saath parent row delete karne se…'), [b('deletes the children', 'children delete'), b('keeps the children and sets their foreign key to NULL', 'children rehte hain aur un ki foreign key NULL'), b('is refused', 'mana'), b('sets the children to DEFAULT', 'children DEFAULT par')], 1, b('SET NULL.', 'SET NULL.')),
  q(b('Which constraint must be table-level?', 'Kaunsi constraint table-level honi chahiye?'), [b('NOT NULL on one column', 'ek column par NOT NULL'), b('UNIQUE (student_id, course_id)', 'UNIQUE (student_id, course_id)'), b('DEFAULT 0', 'DEFAULT 0'), b('CHECK (cgpa <= 4)', 'CHECK (cgpa <= 4)')], 1, b('It involves two columns.', 'Is mein do columns hain.')),
  q(b('DROP TABLE vs DELETE FROM:', 'DROP TABLE vs DELETE FROM:'), [b('same thing', 'ek hi cheez'), b('DROP removes the table; DELETE removes rows and keeps the table', 'DROP table hatata hai; DELETE rows hatata hai aur table rakhta hai'), b('DELETE removes the table', 'DELETE table hatata hai'), b('DROP keeps the data', 'DROP data rakhta hai')], 1, b('DDL vs DML.', 'DDL vs DML.')),
  q(b('Adding `CHECK (price >= cost)` with ALTER when some existing row violates it…', 'ALTER se `CHECK (price >= cost)` lagana jab koi mojooda row isay torti ho…'), [b('succeeds and deletes the bad rows', 'kamyab aur ghalat rows delete'), b('fails: existing rows are checked', 'fail: mojooda rows check hoti hain'), b('succeeds; only new rows are checked', 'kamyab; sirf nayi rows check'), b('converts the bad rows', 'ghalat rows ko badal deta hai')], 1, b('Fix the data first (or use NOT VALID, beyond the syllabus).', 'Pehle data theek karein (ya NOT VALID, syllabus se bahar).')),
]

export const examOnly: Exercise[] = [
  ex({
    id: 'x8-1', module: 8, level: 4, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Library loans table', 'Library loans table'),
    prompt: b('Create **library_loans**: `loan_id` INT primary key; `student_id` INT, required, referencing students — a student who still has loans **cannot be deleted**; `book_title` VARCHAR(100) required; `loan_date` DATE required with default **CURRENT_DATE**; `return_date` DATE, which (when present) must be **on or after** loan_date.', '**library_loans** banayein: `loan_id` INT primary key; `student_id` INT, lazmi, students ko refer kare — jis student ke loans hon woh **delete na ho sake**; `book_title` VARCHAR(100) lazmi; `loan_date` DATE lazmi, default **CURRENT_DATE**; `return_date` DATE, jo (agar ho) loan_date ke **barabar ya baad** ho.'),
    hint: b('RESTRICT (or the default NO ACTION); CHECK (return_date >= loan_date) is a table-level check over two columns.', 'RESTRICT (ya default NO ACTION); CHECK (return_date >= loan_date) do columns par table-level check hai.'),
    solution: 'CREATE TABLE library_loans (\n  loan_id INT PRIMARY KEY,\n  student_id INT NOT NULL REFERENCES students(student_id) ON DELETE RESTRICT,\n  book_title VARCHAR(100) NOT NULL,\n  loan_date DATE NOT NULL DEFAULT CURRENT_DATE,\n  return_date DATE,\n  CHECK (return_date >= loan_date)\n);',
    explanation: b('A NULL return_date passes the CHECK (unknown is not false).', 'NULL return_date CHECK se guzar jati hai (unknown false nahi).'),
    verify: [
      { sql: cols('library_loans') },
      { probe: "INSERT INTO library_loans (loan_id, student_id, book_title) VALUES (1, 101, 'SQL');" },
      { probe: "INSERT INTO library_loans (loan_id, student_id, book_title, loan_date, return_date) VALUES (1, 101, 'SQL', '2026-05-10', '2026-05-01');" },
      { probe: "INSERT INTO library_loans (loan_id, student_id) VALUES (1, 101);" },
      { probe: "INSERT INTO library_loans (loan_id, student_id, book_title) VALUES (1, 101, 'SQL');\nDELETE FROM students WHERE student_id = 101;" },
      { probe: assert("INSERT INTO library_loans (loan_id, student_id, book_title) VALUES (1, 101, 'SQL');", 'SELECT loan_date = CURRENT_DATE FROM library_loans') },
    ],
  }),
  ex({
    id: 'x8-2', module: 8, level: 3, type: 'build', dataset: 'university', tables: ['marks'],
    title: b('Grace marks', 'Grace marks'),
    prompt: b('Every marks row with a **final_exam below 20** (not NULL) gets **2 grace marks** added to its final_exam. Then delete marks rows whose final_exam **is NULL**.', 'Jis marks row ka **final_exam 20 se kam** (NULL nahi) ho us ke final_exam mein **2 grace marks** jor dein. Phir jin marks rows ka final_exam **NULL** hai unhein delete karein.'),
    hint: b('UPDATE … WHERE final_exam < 20; DELETE … WHERE final_exam IS NULL;', 'UPDATE … WHERE final_exam < 20; DELETE … WHERE final_exam IS NULL;'),
    solution: 'UPDATE marks SET final_exam = final_exam + 2 WHERE final_exam < 20;\nDELETE FROM marks WHERE final_exam IS NULL;',
    explanation: b('NULL < 20 is unknown, so NULL rows are not updated anyway; then 8 NULL rows are deleted.', 'NULL < 20 unknown hai, to NULL rows waise bhi update nahi hotin; phir 8 NULL rows delete hoti hain.'),
    verify: [{ sql: 'SELECT enrollment_id, final_exam FROM marks;' }],
  }),
]

export const m08: Module = {
  id: 8,
  slug: 'ddl-dml-constraints',
  title: b('DDL, DML and Constraints', 'DDL, DML aur Constraints'),
  summary: b('Create tables with the right data types and constraints, insert/update/delete safely, control what happens on delete (CASCADE, SET NULL, RESTRICT…), and change or remove structure with ALTER, DROP and TRUNCATE.', 'Sahi data types aur constraints ke saath tables banana, mehfooz tareeqe se insert/update/delete, delete par kya ho (CASCADE, SET NULL, RESTRICT…), aur ALTER, DROP aur TRUNCATE se dhancha badalna ya hatana.'),
  prerequisites: b('Module 06 (keys and relationships).', 'Module 06 (keys aur relationships).'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

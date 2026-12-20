import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, text, visual } from './h'

const lessons: Module['lessons'] = [
  {
    id: 'm4-l1',
    title: b('Why group? GROUP BY one column', 'Group kyun? Ek column par GROUP BY'),
    blocks: [
      text(
        `In Module 03, \`SELECT COUNT(*) FROM students\` gave ONE number for the whole table. But questions are usually "**per** something": students **per city**, salary total **per department**, enrolments **per course**.

**GROUP BY column** splits the rows into groups — one group for each different value of that column — and then runs the aggregate **separately for each group**. The result has **one row per group**.

Think of sorting exam papers into piles by city, then counting each pile.`,
        `Module 03 mein \`SELECT COUNT(*) FROM students\` ne poore table ka EK number diya. Lekin sawal aksar "**har** kisi ke hisaab se" hote hain: **har shehar** ke students, **har department** ki kul salary, **har course** ki enrolments.

**GROUP BY column** rows ko groups mein baant deta hai — us column ki har mukhtalif value ka ek group — aur phir aggregate **har group par alag** chalata hai. Result mein **har group ki ek row** hoti hai.

Aise samjhein jaise exam papers ko shehar ke hisaab se dheriyon mein rakh kar har dheri gin li jaye.`,
      ),
      visual('grouping'),
      syntax('SELECT group_column, AGG(other_column)\nFROM table\n[WHERE …]\nGROUP BY group_column\n[ORDER BY …];', [
        ['GROUP BY group_column', 'one output row per different value of group_column', 'group_column ki har mukhtalif value ki ek output row'],
        ['SELECT group_column', 'showing the grouped column labels each row', 'grouped column dikhane se har row ki pehchan hoti hai'],
        ['AGG(…)', 'COUNT/SUM/AVG/MIN/MAX computed inside each group', 'COUNT/SUM/AVG/MIN/MAX har group ke andar'],
      ]),
      example({
        title: b('Students per city', 'Har shehar ke students'),
        problem: b('How many students come from each city? Show the largest groups first.', 'Har shehar se kitne students hain? Bare groups pehle.'),
        sql: 'SELECT city, COUNT(*) AS students\nFROM students\nGROUP BY city\nORDER BY students DESC, city;',
        lines: [
          ['GROUP BY city', 'makes 6 piles: Hyderabad, Islamabad, Karachi, Lahore, Peshawar, Quetta', '6 dheriyan: Hyderabad, Islamabad, Karachi, Lahore, Peshawar, Quetta'],
          ['COUNT(*)', 'counted inside each pile', 'har dheri ke andar gina'],
          ['ORDER BY students DESC, city', 'biggest pile first; ties broken alphabetically', 'sab se bari dheri pehle; barabar hon to alphabetical'],
        ],
        why: b('Karachi 7, Lahore 4, Islamabad 3, then Hyderabad, Peshawar and Quetta with 2 each. 20 rows became 6 rows; the counts add up to 20.', 'Karachi 7, Lahore 4, Islamabad 3, phir Hyderabad, Peshawar aur Quetta 2-2. 20 rows 6 rows ban gayin; counts ka jor 20 hai.'),
      }),
      example({
        title: b('NULL forms its own group', 'NULL apna alag group banata hai'),
        problem: b('Count students and average CGPA per department id.', 'Har department id ke students aur ausat CGPA.'),
        sql: 'SELECT dept_id, COUNT(*) AS students, ROUND(AVG(cgpa), 2) AS avg_cgpa\nFROM students\nGROUP BY dept_id\nORDER BY dept_id;',
        lines: [
          ['GROUP BY dept_id', 'one group for 1, 2, 3, 4 — and one for NULL', '1, 2, 3, 4 ka ek ek group — aur ek NULL ka'],
          ['ROUND(AVG(cgpa), 2)', 'average per department (NULL CGPAs skipped)', 'har department ka ausat (NULL CGPA chhor kar)'],
        ],
        why: b('Department 1 has 7 students (avg 3.12). Danish and Nida (no department) form a NULL group of 2. Physics (5) does not appear at all — no student row has dept_id 5, and GROUP BY only builds groups from rows that exist. (A LEFT JOIN in Module 06 fixes that.)', 'Department 1 ke 7 students (ausat 3.12). Danish aur Nida (bina department) 2 ka NULL group banate hain. Physics (5) bilkul nahi aata — kisi student row ka dept_id 5 nahi, aur GROUP BY sirf mojood rows se groups banata hai. (Module 06 ka LEFT JOIN yeh theek karta hai.)'),
      }),
      check(b('`SELECT gender, COUNT(*) FROM students GROUP BY gender;` — how many rows?', '`SELECT gender, COUNT(*) FROM students GROUP BY gender;` — kitni rows?'), [b('20', '20'), b('1', '1'), b('2 (M and F)', '2 (M aur F)'), b('10', '10')], 2, b('One row per different gender value.', 'Har mukhtalif gender value ki ek row.')),
    ],
  },
  {
    id: 'm4-l2',
    title: b('GROUP BY two columns', 'Do columns par GROUP BY'),
    blocks: [
      text(
        `With \`GROUP BY a, b\` a group is every different **combination** of a and b. "Students per city per gender" gives one row for (Karachi, F), one for (Karachi, M), and so on. Order inside GROUP BY does not change the groups — only ORDER BY changes how they are displayed.`,
        `\`GROUP BY a, b\` mein group a aur b ka har mukhtalif **combination** hota hai. "Har shehar mein har gender ke students" (Karachi, F) ki ek row, (Karachi, M) ki ek row, waghaira deta hai. GROUP BY ke andar tarteeb groups nahi badalti — sirf ORDER BY dikhane ki tarteeb badalta hai.`,
      ),
      example({
        title: b('Department × gender', 'Department × gender'),
        problem: b('For students who have a department, count them per department and gender.', 'Jin students ka department hai, unhein har department aur gender ke hisaab se ginein.'),
        sql: 'SELECT dept_id, gender, COUNT(*) AS students\nFROM students\nWHERE dept_id IS NOT NULL\nGROUP BY dept_id, gender\nORDER BY dept_id, gender;',
        lines: [
          ['WHERE dept_id IS NOT NULL', 'remove undeclared students BEFORE grouping', 'grouping se PEHLE bina department wale hatao'],
          ['GROUP BY dept_id, gender', 'one group per (department, gender) pair', 'har (department, gender) jore ka ek group'],
        ],
        why: b('8 rows: e.g. (1, F) = 3 and (1, M) = 4 — together the 7 CS students. Pairs that have no students simply do not appear.', '8 rows: jaise (1, F) = 3 aur (1, M) = 4 — mil kar CS ke 7 students. Jin joron ke students nahi woh nazar hi nahi aate.'),
      }),
      example({
        title: b('Enrolments per semester', 'Har semester ki enrolments'),
        problem: b('For each semester show the number of enrolments and the number of different students.', 'Har semester ki enrolments aur mukhtalif students ki tadaad.'),
        sql: 'SELECT semester,\n       COUNT(*) AS enrolments,\n       COUNT(DISTINCT student_id) AS students\nFROM enrollments\nGROUP BY semester\nORDER BY semester;',
        lines: [['COUNT(DISTINCT student_id)', 'a student taking 2 courses in a semester is counted once', 'semester mein 2 courses lene wala student ek dafa gina jata hai']],
        why: b('Fall 2025: 20 enrolments by 15 students (some took several courses). Spring 2026: 12 by 12. Fall 2026: 10 by 8.', 'Fall 2025: 15 students ki 20 enrolments (kuch ne kai courses liye). Spring 2026: 12 ki 12. Fall 2026: 8 ki 10.'),
      }),
      check(b('`GROUP BY city, gender` on our data produces 12 groups. Why not 6 × 2 = 12 always?', '`GROUP BY city, gender` hamare data par 12 groups deta hai. Kya hamesha 6 × 2 = 12 hote hain?'), [b('Yes, always all combinations', 'Haan, hamesha saare combinations'), b('No — only combinations that occur in the data appear', 'Nahi — sirf woh combinations jo data mein hon'), b('No — GROUP BY ignores the second column', 'Nahi — GROUP BY doosra column ignore karta hai'), b('It depends on ORDER BY', 'ORDER BY par munhasir hai')], 1, b('Here every city happens to have both genders. If a city had only male students, that city would produce just one group.', 'Yahan har shehar mein dono gender hain. Agar kisi shehar mein sirf larke hote to us shehar ka ek hi group banta.')),
    ],
  },
  {
    id: 'm4-l3',
    title: b('The golden rule of GROUP BY', 'GROUP BY ka golden rule'),
    blocks: [
      text(
        `> **Golden rule:** every column in the SELECT list (and in HAVING/ORDER BY) must either **appear in GROUP BY** or be **inside an aggregate function**.

Why? After grouping, each output row stands for a whole group. A grouped column has **one value per group** (that is how the group was made). An aggregate produces **one value per group**. Any other column could have **many different values** inside the group — PostgreSQL will not guess which one you mean, so it stops with:

\`ERROR: column "students.first_name" must appear in the GROUP BY clause or be used in an aggregate function\` (SQLSTATE 42803).`,
        `> **Golden rule:** SELECT list (aur HAVING/ORDER BY) ka har column ya to **GROUP BY mein ho** ya **kisi aggregate function ke andar** ho.

Kyun? Grouping ke baad har output row poore group ki numaindagi karti hai. Grouped column ki **har group mein ek value** hoti hai (group bana hi isi se). Aggregate **har group ki ek value** deta hai. Koi aur column group ke andar **kai mukhtalif values** rakh sakta hai — PostgreSQL andaza nahi lagata ke aap kaunsi chahte hain, is liye yeh error deta hai:

\`ERROR: column "students.first_name" must appear in the GROUP BY clause or be used in an aggregate function\` (SQLSTATE 42803).`,
      ),
      mistake('SELECT city, first_name, COUNT(*)\nFROM students\nGROUP BY city;', 'SELECT city, COUNT(*)\nFROM students\nGROUP BY city;', 'Karachi\'s group contains Ali, Ahmed, Zainab, Sara, Danish, Saad and Nida — which first_name should the single Karachi row show? Remove first_name, or group by it too (then each name becomes its own group).', 'Karachi ke group mein Ali, Ahmed, Zainab, Sara, Danish, Saad aur Nida hain — Karachi ki akeli row kaunsa first_name dikhaye? first_name hatayein, ya us par bhi group karein (phir har naam alag group ban jayega).'),
      mistake('SELECT dept_id, city, AVG(cgpa)\nFROM students\nGROUP BY dept_id;', 'SELECT dept_id, city, AVG(cgpa)\nFROM students\nGROUP BY dept_id, city;', 'city is neither grouped nor aggregated. Either add it to GROUP BY (average per department AND city) or remove it.', 'city na group hai na aggregate. Ya use GROUP BY mein daalein (department AUR city ka ausat) ya hata dein.'),
      mistake('SELECT dept_id, COUNT(*)\nFROM students\nGROUP BY dept_id\nORDER BY cgpa;', 'SELECT dept_id, COUNT(*)\nFROM students\nGROUP BY dept_id\nORDER BY AVG(cgpa);', 'The rule applies to ORDER BY too: sort by something that has one value per group.', 'Yeh rule ORDER BY par bhi lagta hai: aisi cheez se sort karein jis ki har group mein ek value ho.'),
      text(
        `**Valid** patterns:
- \`SELECT city, COUNT(*) … GROUP BY city\` ✔
- \`SELECT city, gender, COUNT(*) … GROUP BY city, gender\` ✔
- \`SELECT city, MIN(first_name) … GROUP BY city\` ✔ (first_name is inside an aggregate)
- \`SELECT COUNT(*) … GROUP BY city\` ✔ (grouping column need not be shown — but the result is hard to read)

**Invalid**: any bare column that is not in GROUP BY.`,
        `**Sahi** patterns:
- \`SELECT city, COUNT(*) … GROUP BY city\` ✔
- \`SELECT city, gender, COUNT(*) … GROUP BY city, gender\` ✔
- \`SELECT city, MIN(first_name) … GROUP BY city\` ✔ (first_name aggregate ke andar hai)
- \`SELECT COUNT(*) … GROUP BY city\` ✔ (grouping column dikhana zaroori nahi — lekin result parhna mushkil)

**Ghalat**: koi bhi akela column jo GROUP BY mein na ho.`,
      ),
      note('supp', 'PostgreSQL has one exception (SQL standard "functional dependency"): if you GROUP BY a table\'s PRIMARY KEY, you may select other columns of that same table, because the key already fixes them. E.g. `GROUP BY d.dept_id` lets you select `d.dept_name`. Many exam answer keys do not expect this — listing both columns in GROUP BY is always safe.', 'PostgreSQL mein ek istisna hai (SQL standard "functional dependency"): agar aap kisi table ki PRIMARY KEY par GROUP BY karein to usi table ke doosre columns select kar sakte hain, kyun ke key unhein pehle hi tay kar deti hai. Jaise `GROUP BY d.dept_id` se `d.dept_name` select ho sakta hai. Aksar exam answer keys yeh nahi maantin — dono columns GROUP BY mein likhna hamesha mehfooz hai.'),
      example({
        title: b('Highest CGPA per admission year', 'Har admission year ka sab se zyada CGPA'),
        problem: b('For each admission year show the average and the highest CGPA.', 'Har admission year ka ausat aur sab se zyada CGPA.'),
        sql: 'SELECT admission_year,\n       ROUND(AVG(cgpa), 2) AS avg_cgpa,\n       MAX(cgpa) AS best\nFROM students\nGROUP BY admission_year\nORDER BY admission_year;',
        lines: [
          ['admission_year', 'grouped → allowed', 'grouped → jaiz'],
          ['AVG(cgpa), MAX(cgpa)', 'aggregated → allowed', 'aggregate → jaiz'],
        ],
        why: b('2023: 2.89 / 3.92 — 2024: 3.14 / 3.80 — 2025: 3.43 / 3.75. Every SELECT item obeys the golden rule, so PostgreSQL accepts it.', '2023: 2.89 / 3.92 — 2024: 3.14 / 3.80 — 2025: 3.43 / 3.75. SELECT ki har cheez golden rule maanti hai, is liye PostgreSQL qubool karta hai.'),
      }),
      check(b('Which query is VALID?', 'Kaunsi query SAHI hai?'), [b('SELECT city, cgpa, COUNT(*) FROM students GROUP BY city;', 'SELECT city, cgpa, COUNT(*) FROM students GROUP BY city;'), b('SELECT city, MAX(cgpa) FROM students GROUP BY city;', 'SELECT city, MAX(cgpa) FROM students GROUP BY city;'), b('SELECT first_name, COUNT(*) FROM students GROUP BY city;', 'SELECT first_name, COUNT(*) FROM students GROUP BY city;'), b('SELECT city, COUNT(*) FROM students;', 'SELECT city, COUNT(*) FROM students;')], 1, b('city is grouped and cgpa is inside MAX.', 'city grouped hai aur cgpa MAX ke andar.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({ id: 'm4-e1', module: 4, level: 1, type: 'write', dataset: 'university', tables: ['students'], title: b('Students per gender', 'Har gender ke students'), prompt: b('Show each `gender` and the number of students.', 'Har `gender` aur students ki tadaad.'), hint: b('GROUP BY gender', 'GROUP BY gender'), solution: 'SELECT gender, COUNT(*) FROM students GROUP BY gender;', explanation: b('10 M, 10 F.', '10 M, 10 F.') }),
  ex({ id: 'm4-e2', module: 4, level: 2, type: 'write', dataset: 'university', tables: ['enrollments'], ordered: true, title: b('Enrolments per course', 'Har course ki enrolments'), prompt: b('Show `course_id` and the number of enrolments, ordered by `course_id`.', '`course_id` aur enrolments ki tadaad, `course_id` ki tarteeb mein.'), hint: b('GROUP BY course_id ORDER BY course_id', 'GROUP BY course_id ORDER BY course_id'), solution: 'SELECT course_id, COUNT(*) FROM enrollments GROUP BY course_id ORDER BY course_id;', explanation: b('10 rows — CS401 is missing because nobody enrolled in it.', '10 rows — CS401 gaib hai kyun ke kisi ne enrol nahi kiya.') }),
  ex({ id: 'm4-e3', module: 4, level: 2, type: 'write', dataset: 'university', tables: ['instructors'], title: b('Salary bill per department', 'Har department ka salary bill'), prompt: b('Show `dept_id`, the **total salary** and the **number of instructors** for each department id (including the NULL group).', 'Har department id ke liye `dept_id`, **kul salary** aur **instructors ki tadaad** (NULL group samait).'), hint: b('SUM(salary), COUNT(*) … GROUP BY dept_id', 'SUM(salary), COUNT(*) … GROUP BY dept_id'), solution: 'SELECT dept_id, SUM(salary), COUNT(*) FROM instructors GROUP BY dept_id;', explanation: b('6 groups including NULL (Faisal Qureshi).', 'NULL (Faisal Qureshi) samait 6 groups.') }),
  ex({ id: 'm4-e4', module: 4, level: 3, type: 'write', dataset: 'university', tables: ['students'], ordered: true, names: true, title: b('City × gender table', 'City × gender table'), prompt: b('Count students per **city and gender**. Columns: `city`, `gender`, **total**. Order by city, then gender.', 'Har **city aur gender** ke students ginein. Columns: `city`, `gender`, **total**. City phir gender ki tarteeb.'), hint: b('GROUP BY city, gender', 'GROUP BY city, gender'), solution: 'SELECT city, gender, COUNT(*) AS total FROM students GROUP BY city, gender ORDER BY city, gender;', explanation: b('12 groups.', '12 groups.') }),
  ex({ id: 'm4-e5', module: 4, level: 3, type: 'write', dataset: 'university', tables: ['marks'], ordered: true, names: true, title: b('Grade distribution', 'Grades ki taqseem'), prompt: b('For marks that **have a grade**, show each `grade` and how many times it was given (**n**). Most frequent first; ties alphabetically by grade.', 'Jin marks ka **grade hai**, har `grade` aur woh kitni dafa diya gaya (**n**). Sab se zyada pehle; barabar hon to grade ki alphabetical tarteeb.'), hint: b('WHERE grade IS NOT NULL … GROUP BY grade ORDER BY n DESC, grade', 'WHERE grade IS NOT NULL … GROUP BY grade ORDER BY n DESC, grade'), solution: 'SELECT grade, COUNT(*) AS n FROM marks WHERE grade IS NOT NULL GROUP BY grade ORDER BY n DESC, grade;', explanation: b('B is most frequent (5).', 'B sab se zyada (5).') }),
  ex({ id: 'm4-e6', module: 4, level: 3, type: 'fix', dataset: 'university', tables: ['students'], title: b('Fix: golden rule', 'Theek karein: golden rule'), prompt: b('This should show, per city, the number of students and the average CGPA. It raises error 42803. Fix it **without** changing what is grouped.', 'Isay har shehar ke students ki tadaad aur ausat CGPA dikhana hai. Yeh error 42803 deta hai. Grouping **badle baghair** theek karein.'), starter: 'SELECT city, first_name, COUNT(*), AVG(cgpa)\nFROM students\nGROUP BY city;', hint: b('Which column is neither grouped nor aggregated?', 'Kaunsa column na group hai na aggregate?'), solution: 'SELECT city, COUNT(*), AVG(cgpa) FROM students GROUP BY city;', explanation: b('first_name has many values per city; remove it.', 'first_name ki har shehar mein kai values; hata dein.') }),
  ex({ id: 'm4-e7', module: 4, level: 4, type: 'write', dataset: 'university', tables: ['enrollments'], ordered: true, title: b('Course load per student', 'Har student ka course load'), prompt: b('Show `student_id` and the number of courses each student has enrolled in (all semesters), **most courses first**, ties by `student_id`.', '`student_id` aur har student ne (saare semesters mein) kitne courses liye, **zyada courses pehle**, barabar hon to `student_id` se.'), hint: b('GROUP BY student_id ORDER BY COUNT(*) DESC, student_id', 'GROUP BY student_id ORDER BY COUNT(*) DESC, student_id'), solution: 'SELECT student_id, COUNT(*) FROM enrollments GROUP BY student_id ORDER BY COUNT(*) DESC, student_id;', explanation: b('101, 102 and 104 have 4 courses each; several others have 3.', '101, 102 aur 104 ke 4-4 courses; kai doosron ke 3.') }),
  ex({ id: 'm4-e8', module: 4, level: 4, type: 'write', dataset: 'store', tables: ['order_items'], ordered: true, names: true, title: b('Units sold per product', 'Har product ke bike units'), prompt: b('From `order_items`, show `product_id`, **units** (total quantity) and **revenue** (sum of quantity × unit_price) per product, highest revenue first, ties by product_id.', '`order_items` se har product ka `product_id`, **units** (kul quantity) aur **revenue** (quantity × unit_price ka jor), zyada revenue pehle, barabar hon to product_id se.'), hint: b('GROUP BY product_id', 'GROUP BY product_id'), solution: 'SELECT product_id, SUM(quantity) AS units, SUM(quantity * unit_price) AS revenue FROM order_items GROUP BY product_id ORDER BY revenue DESC, product_id;', explanation: b('Aggregates over expressions, grouped by product.', 'Product ke hisaab se group, expressions par aggregates.') }),
  ex({ id: 'm4-e9', module: 4, level: 2, type: 'predict', dataset: 'university', title: b('Predict: number of groups', 'Andaza: groups ki tadaad'), prompt: b('Students have dept_id values 1, 2, 3, 4 and NULL (Physics = 5 has no students). How many rows?', 'Students ke dept_id 1, 2, 3, 4 aur NULL hain (Physics = 5 ka koi student nahi). Kitni rows?'), starter: 'SELECT dept_id, COUNT(*) FROM students GROUP BY dept_id;', options: [b('4', '4'), b('5', '5'), b('6', '6'), b('20', '20')], answer: 1, hint: b('NULL is a group too; 5 is not in the data.', 'NULL bhi group hai; 5 data mein nahi.'), solution: 'SELECT dept_id, COUNT(*) FROM students GROUP BY dept_id;', explanation: b('Groups 1, 2, 3, 4 and NULL = 5 rows.', 'Groups 1, 2, 3, 4 aur NULL = 5 rows.') }),
  ex({ id: 'm4-e10', module: 4, level: 3, type: 'explain', dataset: 'university', title: b('Why is it rejected?', 'Yeh reject kyun hoti hai?'), prompt: b('PostgreSQL rejects this query. Why?', 'PostgreSQL yeh query reject karta hai. Kyun?'), starter: 'SELECT course_id, semester, COUNT(*)\nFROM enrollments\nGROUP BY course_id;', options: [b('COUNT(*) cannot be used with GROUP BY', 'COUNT(*) GROUP BY ke saath nahi chalta'), b('semester can have several values inside one course group', 'semester ki ek course group ke andar kai values ho sakti hain'), b('course_id must be aggregated', 'course_id ko aggregate karna zaroori hai'), b('GROUP BY must list every table column', 'GROUP BY mein table ka har column hona chahiye')], answer: 1, hint: b('Golden rule.', 'Golden rule.'), solution: 'SELECT course_id, semester, COUNT(*) FROM enrollments GROUP BY course_id, semester;', explanation: b('CS101 was taken in Fall 2025 AND Fall 2026 — one row cannot show both semesters. Add semester to GROUP BY.', 'CS101 Fall 2025 AUR Fall 2026 dono mein liya gaya — ek row dono semesters nahi dikha sakti. semester ko GROUP BY mein daalein.') }),
  ex({ id: 'm4-e11', module: 4, level: 5, type: 'write', dataset: 'university', tables: ['marks', 'enrollments'], ordered: true, names: true, title: b('Semester results', 'Semester ke results'), prompt: b('Using `enrollments` and `marks` (enrollment_id is the link), show for each **semester**: **graded** (number of marks rows with a grade) and **avg_mid** (average mid_term, rounded to 1 decimal). Order by semester. Only enrolments that have a marks row count.', '`enrollments` aur `marks` (enrollment_id se jure) se har **semester** ke liye: **graded** (grade wali marks rows ki tadaad) aur **avg_mid** (mid_term ka ausat, 1 decimal tak gol). Semester ki tarteeb. Sirf woh enrolments jin ki marks row ho.'), hint: b('FROM enrollments e JOIN marks m ON m.enrollment_id = e.enrollment_id … GROUP BY e.semester. COUNT(m.grade) counts non-NULL grades.', 'FROM enrollments e JOIN marks m ON m.enrollment_id = e.enrollment_id … GROUP BY e.semester. COUNT(m.grade) non-NULL grades ginta hai.'), solution: 'SELECT e.semester, COUNT(m.grade) AS graded, ROUND(AVG(m.mid_term), 1) AS avg_mid FROM enrollments e JOIN marks m ON m.enrollment_id = e.enrollment_id GROUP BY e.semester ORDER BY e.semester;', explanation: b('A preview of Module 06: join first, then group. Fall 2026 has 0 graded (finals not done yet).', 'Module 06 ki jhalak: pehle join, phir group. Fall 2026 mein 0 graded (finals abhi nahi hue).') }),
]

const quiz = [
  q(b('What does GROUP BY do?', 'GROUP BY kya karta hai?'), [b('Sorts the rows', 'Rows sort karta hai'), b('Splits rows into groups so aggregates are computed per group', 'Rows ko groups mein baant deta hai taake har group ka aggregate nikle'), b('Removes NULL rows', 'NULL rows hatata hai'), b('Joins tables', 'Tables jorta hai')], 1, b('One output row per group.', 'Har group ki ek output row.')),
  q(b('State the golden rule.', 'Golden rule batayein.'), [b('Every column must be aggregated', 'Har column aggregate ho'), b('Every SELECT column must be grouped or aggregated', 'SELECT ka har column grouped ya aggregated ho'), b('GROUP BY must come before WHERE', 'GROUP BY, WHERE se pehle aaye'), b('Only one column may be grouped', 'Sirf ek column group ho sakta hai')], 1, b('Grouped or inside an aggregate.', 'Grouped ya aggregate ke andar.')),
  q(b('Is this valid?', 'Kya yeh sahi hai?'), [b('Yes', 'Haan'), b('No — city is not grouped', 'Nahi — city grouped nahi'), b('No — MIN does not work on text', 'Nahi — MIN text par nahi chalta'), b('No — needs ORDER BY', 'Nahi — ORDER BY chahiye')], 0, b('first_name is inside MIN, city is grouped. MIN on text returns the alphabetically first name.', 'first_name MIN ke andar, city grouped. Text par MIN alphabetical pehla naam deta hai.'), 'SELECT city, MIN(first_name) FROM students GROUP BY city;'),
  q(b('Rows with NULL in the grouping column…', 'Grouping column mein NULL wali rows…'), [b('are dropped', 'hata di jati hain'), b('form one group together', 'mil kar ek group banati hain'), b('each form their own group', 'har ek apna group banati hai'), b('cause an error', 'error deti hain')], 1, b('All NULLs go into one group.', 'Saare NULL ek group mein.')),
  q(b('GROUP BY city, gender produces groups for…', 'GROUP BY city, gender kin ke groups banata hai…'), [b('each city', 'har city'), b('each gender', 'har gender'), b('each existing (city, gender) combination', 'har mojood (city, gender) combination'), b('every possible combination, even empty ones', 'har mumkin combination, khali bhi')], 2, b('Only combinations found in the data.', 'Sirf data mein mojood combinations.')),
  q(b('Error 42803 "must appear in the GROUP BY clause" means…', 'Error 42803 "must appear in the GROUP BY clause" ka matlab…'), [b('a table is missing', 'table ghaib hai'), b('a selected column is neither grouped nor aggregated', 'koi selected column na grouped hai na aggregated'), b('a syntax error', 'syntax error'), b('division by zero', 'zero se taqseem')], 1, b('That is the golden-rule error.', 'Yeh golden-rule wala error hai.')),
]

export const examOnly: Exercise[] = [
  ex({ id: 'x4-1', module: 4, level: 4, type: 'write', dataset: 'company', tables: ['employees'], ordered: true, names: true, title: b('Department payroll report', 'Department payroll report'), prompt: b('For each `department` show **headcount**, **total_salary** and **avg_salary** (rounded to 0 decimals). Order by total_salary descending, then department name.', 'Har `department` ke liye **headcount**, **total_salary** aur **avg_salary** (0 decimals tak gol). total_salary ki ghatti tarteeb, phir department ka naam.'), hint: b('GROUP BY department; ROUND(AVG(salary), 0)', 'GROUP BY department; ROUND(AVG(salary), 0)'), solution: 'SELECT department, COUNT(*) AS headcount, SUM(salary) AS total_salary, ROUND(AVG(salary), 0) AS avg_salary FROM employees GROUP BY department ORDER BY total_salary DESC, department;', explanation: b('Three aggregates per department.', 'Har department ke teen aggregates.') }),
  ex({ id: 'x4-2', module: 4, level: 3, type: 'write', dataset: 'store', tables: ['orders'], ordered: true, title: b('Orders per customer and status', 'Har customer aur status ke orders'), prompt: b('Show `customer_id`, `status` and the number of orders for each combination, ordered by customer_id then status.', 'Har combination ke liye `customer_id`, `status` aur orders ki tadaad, customer_id phir status ki tarteeb.'), hint: b('GROUP BY customer_id, status', 'GROUP BY customer_id, status'), solution: 'SELECT customer_id, status, COUNT(*) FROM orders GROUP BY customer_id, status ORDER BY customer_id, status;', explanation: b('Two grouping columns.', 'Do grouping columns.') }),
]

export const m04: Module = {
  id: 4,
  slug: 'group-by',
  title: b('GROUP BY', 'GROUP BY'),
  summary: b('Turn "one total" into "a total per city/department/course". Group by one or two columns and master the golden rule that PostgreSQL enforces.', '"Ek total" ko "har city/department/course ka total" banana. Ek ya do columns par group karna aur woh golden rule jo PostgreSQL lagu karta hai.'),
  prerequisites: b('Module 03 (COUNT, SUM, AVG, MIN, MAX; how NULL is ignored).', 'Module 03 (COUNT, SUM, AVG, MIN, MAX; NULL kaise ignore hota hai).'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

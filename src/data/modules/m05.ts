import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, text, visual } from './h'

const lessons: Module['lessons'] = [
  {
    id: 'm5-l1',
    title: b('Why HAVING exists: filtering groups', 'HAVING kyun hai: groups ko filter karna'),
    blocks: [
      text(
        `Suppose you need "cities that have **at least 3 students**". The condition "at least 3 students" is about a **group**, not about any single row — no row of the students table contains the number 3. It only exists **after** grouping and counting.

- **WHERE** filters **individual rows**, **before** grouping. It cannot use aggregates.
- **HAVING** filters **groups**, **after** grouping. It is where aggregate conditions go.

Remember the logical order: **FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT**.`,
        `Farz karein aap ko "woh shehar jin mein **kam az kam 3 students** hain" chahiye. "Kam az kam 3 students" wali condition **group** ke baare mein hai, kisi ek row ke baare mein nahi — students table ki kisi row mein number 3 likha hua nahi. Yeh sirf grouping aur ginti ke **baad** wajood mein aata hai.

- **WHERE** **alag alag rows** ko grouping se **pehle** filter karta hai. Aggregates use nahi kar sakta.
- **HAVING** **groups** ko grouping ke **baad** filter karta hai. Aggregate conditions yahin likhi jati hain.

Logical tarteeb yaad rakhein: **FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT**.`,
      ),
      visual('exec-order'),
      syntax('SELECT col, AGG(x)\nFROM table\nWHERE row_condition\nGROUP BY col\nHAVING group_condition\nORDER BY …;', [
        ['WHERE row_condition', 'tested on every row; failing rows never reach a group', 'har row par test; fail hone wali rows kisi group tak nahi pohanchtin'],
        ['GROUP BY col', 'build the groups from the surviving rows', 'bachi hui rows se groups banao'],
        ['HAVING group_condition', 'tested on every group; usually contains COUNT/SUM/AVG/MIN/MAX', 'har group par test; aksar is mein COUNT/SUM/AVG/MIN/MAX hota hai'],
      ]),
      example({
        title: b('Cities with at least 3 students', 'Kam az kam 3 students wale shehar'),
        problem: b('Which cities have 3 or more students?', 'Kin shehron mein 3 ya zyada students hain?'),
        sql: 'SELECT city, COUNT(*) AS students\nFROM students\nGROUP BY city\nHAVING COUNT(*) >= 3\nORDER BY students DESC;',
        lines: [
          ['GROUP BY city', '6 groups', '6 groups'],
          ['HAVING COUNT(*) >= 3', 'keep a group only if its row count is at least 3', 'group tabhi rakho jab us ki rows kam az kam 3 hon'],
        ],
        why: b('Karachi (7), Lahore (4) and Islamabad (3). Hyderabad, Peshawar and Quetta (2 each) were removed AFTER they were counted.', 'Karachi (7), Lahore (4) aur Islamabad (3). Hyderabad, Peshawar aur Quetta (2-2) ginti ke BAAD hataye gaye.'),
      }),
      mistake('SELECT city, COUNT(*)\nFROM students\nWHERE COUNT(*) >= 3\nGROUP BY city;', 'SELECT city, COUNT(*)\nFROM students\nGROUP BY city\nHAVING COUNT(*) >= 3;', 'ERROR 42803: aggregate functions are not allowed in WHERE. When WHERE runs, groups do not exist yet, so there is nothing to count.', 'ERROR 42803: aggregate functions are not allowed in WHERE. Jab WHERE chalta hai tab groups bane hi nahi, to ginne ko kuch nahi.'),
      check(b('Where does the condition `AVG(salary) > 200000` belong?', '`AVG(salary) > 200000` condition kahan jayegi?'), [b('WHERE', 'WHERE'), b('HAVING', 'HAVING'), b('SELECT', 'SELECT'), b('ORDER BY', 'ORDER BY')], 1, b('It is a condition on a group aggregate.', 'Yeh group ke aggregate par condition hai.')),
    ],
  },
  {
    id: 'm5-l2',
    title: b('WHERE + GROUP BY + HAVING together', 'WHERE + GROUP BY + HAVING ek saath'),
    blocks: [
      text(
        `Real questions often need both filters: "**Among students with CGPA ≥ 3.0**, which departments have **at least 2** of them?"
- "CGPA ≥ 3.0" is about each student → **WHERE**.
- "at least 2 of them" is about each department group → **HAVING**.

A useful test: *Could I check this condition by looking at ONE row?* If yes → WHERE. If you need the whole group → HAVING.

Conditions on the grouped column itself (e.g. \`dept_id <> 5\`) could go in either place, but WHERE is better: it removes rows early, so less work is done.`,
        `Asal sawalon mein aksar dono filters chahiye hote hain: "**CGPA ≥ 3.0 wale students mein se**, kin departments mein un mein se **kam az kam 2** hain?"
- "CGPA ≥ 3.0" har student ke baare mein → **WHERE**.
- "un mein se kam az kam 2" har department group ke baare mein → **HAVING**.

Ek kaam ka test: *Kya main yeh condition EK row dekh kar check kar sakta hoon?* Haan → WHERE. Poora group chahiye → HAVING.

Grouped column par conditions (jaise \`dept_id <> 5\`) dono jagah ja sakti hain, lekin WHERE behtar hai: rows jaldi hat jati hain, kaam kam hota hai.`,
      ),
      visual('where-vs-having'),
      example({
        title: b('Both filters in one query', 'Ek query mein dono filters'),
        problem: b('Among students with CGPA ≥ 3.0, show departments that have at least 2 such students.', 'CGPA ≥ 3.0 wale students mein se woh departments jin mein aise kam az kam 2 students hon.'),
        sql: 'SELECT dept_id, COUNT(*) AS strong_students\nFROM students\nWHERE cgpa >= 3.0\nGROUP BY dept_id\nHAVING COUNT(*) >= 2\nORDER BY dept_id;',
        lines: [
          ['WHERE cgpa >= 3.0', 'step 1: drop rows (also drops NULL CGPAs)', 'qadam 1: rows hatao (NULL CGPA bhi hat jate hain)'],
          ['GROUP BY dept_id', 'step 2: group what is left', 'qadam 2: baqi bachon ko group karo'],
          ['HAVING COUNT(*) >= 2', 'step 3: drop small groups', 'qadam 3: chhote groups hatao'],
        ],
        why: b('Dept 1: 4, depts 2, 3, 4: 2 each. The NULL-department group had only Nida (3.15) after WHERE, so HAVING removed it.', 'Dept 1: 4, depts 2, 3, 4: 2-2. WHERE ke baad NULL-department group mein sirf Nida (3.15) thi, to HAVING ne use hata diya.'),
      }),
      example({
        title: b('HAVING with an aggregate that is not displayed', 'HAVING mein aisa aggregate jo dikhaya nahi gaya'),
        problem: b('Show cities and their student count, but only cities whose average CGPA is above 3.0.', 'Shehar aur un ke students ki tadaad, lekin sirf woh shehar jin ka ausat CGPA 3.0 se zyada ho.'),
        sql: 'SELECT city, COUNT(*) AS students\nFROM students\nGROUP BY city\nHAVING AVG(cgpa) > 3.0\nORDER BY city;',
        lines: [['HAVING AVG(cgpa) > 3.0', 'HAVING may use any aggregate, even one not in SELECT', 'HAVING koi bhi aggregate use kar sakta hai, chahe SELECT mein na ho']],
        why: b('Islamabad (3.21), Karachi (3.14) and Lahore (3.20) pass. Hyderabad, Peshawar and Quetta have lower averages.', 'Islamabad (3.21), Karachi (3.14) aur Lahore (3.20) pass. Hyderabad, Peshawar aur Quetta ka ausat kam hai.'),
      }),
      note('warn', 'In PostgreSQL you cannot use a SELECT alias inside HAVING (`HAVING students >= 3` fails with "column students does not exist"). Repeat the aggregate: `HAVING COUNT(*) >= 3`. ORDER BY, however, can use aliases.', 'PostgreSQL mein HAVING ke andar SELECT ka alias use nahi hota (`HAVING students >= 3` "column students does not exist" deta hai). Aggregate dobara likhein: `HAVING COUNT(*) >= 3`. ORDER BY alias use kar sakta hai.'),
      check(b('"Departments where the average salary of instructors hired after 2015 exceeds 200,000". Which goes in WHERE?', '"Woh departments jahan 2015 ke baad rakhe gaye instructors ki ausat salary 200,000 se zyada ho". WHERE mein kya jayega?'), [b('AVG(salary) > 200000', 'AVG(salary) > 200000'), b("hire_date > '2015-12-31'", "hire_date > '2015-12-31'"), b('Both', 'Dono'), b('Neither', 'Koi nahi')], 1, b('Hire date is checked per instructor row (WHERE); the average per department goes in HAVING.', 'Hire date har instructor row par check hoti hai (WHERE); har department ka ausat HAVING mein.')),
    ],
  },
  {
    id: 'm5-l3',
    title: b('Diagnosing and fixing broken queries', 'Toote hue queries ki tashkhees aur ilaaj'),
    blocks: [
      text(
        `When a grouping query fails or gives wrong numbers, check in this order:
1. **Clause order**: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT. HAVING after GROUP BY, never before.
2. **Aggregate in WHERE?** → move it to HAVING (error 42803 "aggregate functions are not allowed in WHERE").
3. **Golden rule**: every non-aggregated SELECT/HAVING/ORDER BY column is in GROUP BY (error 42803 "must appear in the GROUP BY clause").
4. **Alias in WHERE/HAVING?** → repeat the expression.
5. **Logic**: is a row condition sitting in HAVING by mistake? It may still run, but it is slower and fails if the column is not grouped.
6. **NULLs**: does COUNT(column) vs COUNT(*) matter for this question?`,
        `Jab grouping query fail ho ya ghalat numbers de, to is tarteeb se check karein:
1. **Clauses ki tarteeb**: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT. HAVING, GROUP BY ke baad, kabhi pehle nahi.
2. **WHERE mein aggregate?** → HAVING mein le jayein (error 42803 "aggregate functions are not allowed in WHERE").
3. **Golden rule**: SELECT/HAVING/ORDER BY ka har non-aggregate column GROUP BY mein ho (error 42803 "must appear in the GROUP BY clause").
4. **WHERE/HAVING mein alias?** → expression dobara likhein.
5. **Logic**: kya koi row condition ghalti se HAVING mein hai? Chal to sakti hai, lekin dheemi hai aur column grouped na ho to fail hoti hai.
6. **NULLs**: kya is sawal ke liye COUNT(column) vs COUNT(*) se farq parta hai?`,
      ),
      mistake("SELECT dept_id, COUNT(*)\nFROM students\nGROUP BY dept_id\nHAVING city = 'Karachi';", "SELECT dept_id, COUNT(*)\nFROM students\nWHERE city = 'Karachi'\nGROUP BY dept_id;", 'city is a row attribute and is not grouped, so HAVING cannot see a single city per group (golden-rule error). Row conditions belong in WHERE.', 'city row ki sifat hai aur grouped nahi, is liye HAVING ko har group mein ek city nazar nahi aati (golden-rule error). Row conditions WHERE mein jati hain.'),
      mistake('SELECT course_id, COUNT(*) AS n\nFROM enrollments\nHAVING COUNT(*) > 4\nGROUP BY course_id;', 'SELECT course_id, COUNT(*) AS n\nFROM enrollments\nGROUP BY course_id\nHAVING COUNT(*) > 4;', 'Syntax error at or near "GROUP": HAVING must come after GROUP BY.', 'Syntax error at or near "GROUP": HAVING, GROUP BY ke baad aana chahiye.'),
      example({
        title: b('Popular courses', 'Maqbool courses'),
        problem: b('Courses with more than 4 enrolments, most popular first.', '4 se zyada enrolments wale courses, sab se maqbool pehle.'),
        sql: 'SELECT course_id, COUNT(*) AS n\nFROM enrollments\nGROUP BY course_id\nHAVING COUNT(*) > 4\nORDER BY n DESC, course_id;',
        lines: [
          ['HAVING COUNT(*) > 4', 'repeat the aggregate — the alias n is not usable here', 'aggregate dobara likho — alias n yahan nahi chalta'],
          ['ORDER BY n DESC', 'ORDER BY runs after SELECT, so the alias is fine here', 'ORDER BY, SELECT ke baad chalta hai, to yahan alias theek hai'],
        ],
        why: b('CS101 (8), CS301 (6) and MT101 (6). BA101, CS201 and EE101 have exactly 4, and "> 4" excludes them.', 'CS101 (8), CS301 (6) aur MT101 (6). BA101, CS201 aur EE101 ke bilkul 4 hain, aur "> 4" unhein bahar rakhta hai.'),
      }),
      check(b('Which version is correct for "departments with more than 1 instructor"?', '"1 se zyada instructors wale departments" ke liye kaunsa sahi hai?'), [b('… WHERE COUNT(*) > 1 GROUP BY dept_id', '… WHERE COUNT(*) > 1 GROUP BY dept_id'), b('… GROUP BY dept_id HAVING COUNT(*) > 1', '… GROUP BY dept_id HAVING COUNT(*) > 1'), b('… HAVING COUNT(*) > 1 GROUP BY dept_id', '… HAVING COUNT(*) > 1 GROUP BY dept_id'), b('… GROUP BY dept_id WHERE COUNT(*) > 1', '… GROUP BY dept_id WHERE COUNT(*) > 1')], 1, b('GROUP BY then HAVING with the aggregate.', 'GROUP BY phir aggregate ke saath HAVING.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({ id: 'm5-e1', module: 5, level: 1, type: 'write', dataset: 'university', tables: ['students'], title: b('Big cities', 'Bare shehar'), prompt: b('Show cities with **more than 2** students and their count.', '**2 se zyada** students wale shehar aur un ki tadaad.'), hint: b('GROUP BY city HAVING COUNT(*) > 2', 'GROUP BY city HAVING COUNT(*) > 2'), solution: 'SELECT city, COUNT(*) FROM students GROUP BY city HAVING COUNT(*) > 2;', explanation: b('Karachi, Lahore, Islamabad.', 'Karachi, Lahore, Islamabad.') }),
  ex({ id: 'm5-e2', module: 5, level: 2, type: 'write', dataset: 'university', tables: ['instructors'], title: b('Departments with several instructors', 'Kai instructors wale departments'), prompt: b('Show `dept_id` and number of instructors for departments that have **at least 2** instructors.', 'Jin departments ke **kam az kam 2** instructors hain un ka `dept_id` aur instructors ki tadaad.'), hint: b('HAVING COUNT(*) >= 2', 'HAVING COUNT(*) >= 2'), solution: 'SELECT dept_id, COUNT(*) FROM instructors GROUP BY dept_id HAVING COUNT(*) >= 2;', explanation: b('Departments 1 and 2.', 'Departments 1 aur 2.') }),
  ex({ id: 'm5-e3', module: 5, level: 2, type: 'write', dataset: 'university', tables: ['students'], title: b('High-average years', 'Zyada ausat wale saal'), prompt: b('Show admission years whose **average CGPA is above 3.0**, with that average rounded to 2 decimals.', 'Woh admission years jin ka **ausat CGPA 3.0 se zyada** hai, ausat 2 decimals tak gol.'), hint: b('HAVING AVG(cgpa) > 3.0', 'HAVING AVG(cgpa) > 3.0'), solution: 'SELECT admission_year, ROUND(AVG(cgpa), 2) FROM students GROUP BY admission_year HAVING AVG(cgpa) > 3.0;', explanation: b('2024 (3.14) and 2025 (3.43).', '2024 (3.14) aur 2025 (3.43).') }),
  ex({ id: 'm5-e4', module: 5, level: 3, type: 'write', dataset: 'university', tables: ['students'], ordered: true, title: b('Strong students per department', 'Har department ke achay students'), prompt: b('Among students with **CGPA ≥ 3.0**, show each `dept_id` that has **at least 2** of them, with the count. Order by dept_id.', '**CGPA ≥ 3.0** wale students mein se har woh `dept_id` jis mein un mein se **kam az kam 2** hon, ginti ke saath. dept_id ki tarteeb.'), hint: b('WHERE for the CGPA, HAVING for the count.', 'CGPA ke liye WHERE, ginti ke liye HAVING.'), solution: 'SELECT dept_id, COUNT(*) FROM students WHERE cgpa >= 3.0 GROUP BY dept_id HAVING COUNT(*) >= 2 ORDER BY dept_id;', explanation: b('Row filter then group filter.', 'Pehle row filter phir group filter.') }),
  ex({ id: 'm5-e5', module: 5, level: 3, type: 'fix', dataset: 'university', tables: ['enrollments'], title: b('Fix: aggregate in WHERE', 'Theek karein: WHERE mein aggregate'), prompt: b('Should list courses with **more than 4** enrolments. Fix the error.', '**4 se zyada** enrolments wale courses dikhane hain. Error theek karein.'), starter: 'SELECT course_id, COUNT(*)\nFROM enrollments\nWHERE COUNT(*) > 4\nGROUP BY course_id;', hint: b('Aggregates are not allowed in WHERE.', 'WHERE mein aggregates mana hain.'), solution: 'SELECT course_id, COUNT(*) FROM enrollments GROUP BY course_id HAVING COUNT(*) > 4;', explanation: b('Move the aggregate condition to HAVING after GROUP BY.', 'Aggregate condition ko GROUP BY ke baad HAVING mein le jayein.') }),
  ex({ id: 'm5-e6', module: 5, level: 3, type: 'fix', dataset: 'university', tables: ['students'], title: b('Fix: three mistakes', 'Theek karein: teen ghaltiyan'), prompt: b("Goal: for students admitted **in 2024**, show each city with **at least 2** such students and their average CGPA. The query has three mistakes.", "Maqsad: **2024 mein** admit hone wale students ke liye har woh shehar jis mein aise **kam az kam 2** students hon aur un ka ausat CGPA. Query mein teen ghaltiyan hain."), starter: 'SELECT city, first_name, AVG(cgpa)\nFROM students\nHAVING COUNT(*) >= 2\nGROUP BY city\nWHERE admission_year = 2024;', hint: b('Clause order, golden rule, and where the year condition belongs.', 'Clauses ki tarteeb, golden rule, aur saal ki condition kahan jaye.'), solution: 'SELECT city, AVG(cgpa) FROM students WHERE admission_year = 2024 GROUP BY city HAVING COUNT(*) >= 2;', explanation: b('Remove first_name; WHERE before GROUP BY; HAVING after GROUP BY.', 'first_name hatayein; WHERE, GROUP BY se pehle; HAVING, GROUP BY ke baad.') }),
  ex({ id: 'm5-e7', module: 5, level: 4, type: 'write', dataset: 'store', tables: ['order_items'], ordered: true, names: true, title: b('Best-selling products', 'Sab se zyada bikne wale products'), prompt: b('Show `product_id` and **units** (total quantity sold) for products that sold **at least 5 units** in total. Highest first; ties by product_id.', 'Woh products jin ke kul **kam az kam 5 units** bike: `product_id` aur **units** (kul quantity). Zyada pehle; barabar hon to product_id.'), hint: b('SUM(quantity) in HAVING.', 'HAVING mein SUM(quantity).'), solution: 'SELECT product_id, SUM(quantity) AS units FROM order_items GROUP BY product_id HAVING SUM(quantity) >= 5 ORDER BY units DESC, product_id;', explanation: b('HAVING uses SUM, ORDER BY uses the alias.', 'HAVING mein SUM, ORDER BY mein alias.') }),
  ex({ id: 'm5-e8', module: 5, level: 4, type: 'write', dataset: 'store', tables: ['orders'], title: b('Repeat customers', 'Baar baar aane wale customers'), prompt: b("Show `customer_id` of customers who placed **2 or more orders that were not Cancelled**, with that number.", "Woh customers jinhon ne **2 ya zyada aise orders diye jo Cancelled nahi**: `customer_id` aur woh tadaad."), hint: b("WHERE status <> 'Cancelled' … HAVING COUNT(*) >= 2", "WHERE status <> 'Cancelled' … HAVING COUNT(*) >= 2"), solution: "SELECT customer_id, COUNT(*) FROM orders WHERE status <> 'Cancelled' GROUP BY customer_id HAVING COUNT(*) >= 2;", explanation: b('Customers 1 (3 orders) and 2 (2 orders). Customer 3 has one cancelled order, so only 1 counts.', 'Customers 1 (3 orders) aur 2 (2 orders). Customer 3 ka ek order cancelled hai, to sirf 1 ginta hai.') }),
  ex({ id: 'm5-e9', module: 5, level: 2, type: 'predict', dataset: 'university', title: b('Predict: HAVING result', 'Andaza: HAVING ka result'), prompt: b('Cities: Karachi 7, Lahore 4, Islamabad 3, Hyderabad 2, Peshawar 2, Quetta 2. How many rows?', 'Shehar: Karachi 7, Lahore 4, Islamabad 3, Hyderabad 2, Peshawar 2, Quetta 2. Kitni rows?'), starter: 'SELECT city FROM students\nGROUP BY city\nHAVING COUNT(*) BETWEEN 3 AND 4;', options: [b('1', '1'), b('2', '2'), b('3', '3'), b('6', '6')], answer: 1, hint: b('Which counts are between 3 and 4 inclusive?', 'Kaunsi ginti 3 aur 4 ke beech (dono shamil) hai?'), solution: 'SELECT city FROM students GROUP BY city HAVING COUNT(*) BETWEEN 3 AND 4;', explanation: b('Lahore (4) and Islamabad (3).', 'Lahore (4) aur Islamabad (3).') }),
  ex({ id: 'm5-e10', module: 5, level: 3, type: 'explain', dataset: 'university', title: b('WHERE or HAVING?', 'WHERE ya HAVING?'), prompt: b('Both queries run. What is true?', 'Dono queries chalti hain. Kya sach hai?'), starter: "-- A\nSELECT city, COUNT(*) FROM students\nWHERE city <> 'Karachi' GROUP BY city;\n\n-- B\nSELECT city, COUNT(*) FROM students\nGROUP BY city HAVING city <> 'Karachi';", options: [b('They return different rows', 'Yeh mukhtalif rows deti hain'), b('Same result; A filters rows earlier, which is the better practice', 'Result ek; A rows pehle filter karti hai jo behtar tareeqa hai'), b('B is invalid', 'B ghalat hai'), b('A is invalid', 'A ghalat hai')], answer: 1, hint: b('city is the grouping column, so both are allowed.', 'city grouping column hai, to dono jaiz hain.'), solution: "SELECT city, COUNT(*) FROM students WHERE city <> 'Karachi' GROUP BY city;", explanation: b('A condition on the grouped column works in either clause; WHERE does less work.', 'Grouped column par condition dono clauses mein chalti hai; WHERE kam kaam karta hai.') }),
  ex({ id: 'm5-e11', module: 5, level: 5, type: 'write', dataset: 'university', tables: ['enrollments', 'marks'], names: true, title: b('Tough courses', 'Mushkil courses'), prompt: b('Join `enrollments` and `marks`. For each `course_id`, consider only marks rows that **have a final_exam**. Show courses where at least **2** such students sat the final and the **average final_exam is below 35**. Columns: `course_id`, **sat**, **avg_final** (rounded to 1 decimal). Order by avg_final ascending, then course_id.', '`enrollments` aur `marks` ko jorein. Har `course_id` ke liye sirf woh marks rows lein jin ka **final_exam ho**. Woh courses dikhayein jin mein kam az kam **2** students ne final diya aur **ausat final_exam 35 se kam** ho. Columns: `course_id`, **sat**, **avg_final** (1 decimal tak gol). avg_final barhti tarteeb, phir course_id.'), hint: b('JOIN … WHERE m.final_exam IS NOT NULL GROUP BY e.course_id HAVING COUNT(*) >= 2 AND AVG(m.final_exam) < 35', 'JOIN … WHERE m.final_exam IS NOT NULL GROUP BY e.course_id HAVING COUNT(*) >= 2 AND AVG(m.final_exam) < 35'), solution: 'SELECT e.course_id, COUNT(*) AS sat, ROUND(AVG(m.final_exam), 1) AS avg_final FROM enrollments e JOIN marks m ON m.enrollment_id = e.enrollment_id WHERE m.final_exam IS NOT NULL GROUP BY e.course_id HAVING COUNT(*) >= 2 AND AVG(m.final_exam) < 35 ORDER BY avg_final, e.course_id;', explanation: b('WHERE removes rows without a final, HAVING combines two group conditions with AND.', 'WHERE bina final wali rows hatata hai, HAVING do group conditions AND se milata hai.') }),
]

const quiz = [
  q(b('HAVING filters…', 'HAVING kya filter karta hai…'), [b('rows before grouping', 'grouping se pehle rows'), b('groups after grouping', 'grouping ke baad groups'), b('columns', 'columns'), b('tables', 'tables')], 1, b('HAVING works on groups.', 'HAVING groups par kaam karta hai.')),
  q(b('Correct logical order?', 'Sahi logical tarteeb?'), [b('FROM, GROUP BY, WHERE, HAVING, SELECT', 'FROM, GROUP BY, WHERE, HAVING, SELECT'), b('FROM, WHERE, GROUP BY, HAVING, SELECT', 'FROM, WHERE, GROUP BY, HAVING, SELECT'), b('SELECT, FROM, WHERE, GROUP BY, HAVING', 'SELECT, FROM, WHERE, GROUP BY, HAVING'), b('FROM, WHERE, HAVING, GROUP BY, SELECT', 'FROM, WHERE, HAVING, GROUP BY, SELECT')], 1, b('WHERE before grouping, HAVING after.', 'WHERE grouping se pehle, HAVING baad mein.')),
  q(b('Which error does `WHERE SUM(x) > 10` raise?', '`WHERE SUM(x) > 10` kaunsa error deta hai?'), [b('syntax error', 'syntax error'), b('aggregate functions are not allowed in WHERE', 'aggregate functions are not allowed in WHERE'), b('column does not exist', 'column does not exist'), b('No error', 'Koi error nahi')], 1, b('SQLSTATE 42803.', 'SQLSTATE 42803.')),
  q(b('Can HAVING use an aggregate that is not in SELECT?', 'Kya HAVING aisa aggregate use kar sakta hai jo SELECT mein nahi?'), [b('Yes', 'Haan'), b('No', 'Nahi'), b('Only COUNT', 'Sirf COUNT'), b('Only with ORDER BY', 'Sirf ORDER BY ke saath')], 0, b('e.g. SELECT city … HAVING AVG(cgpa) > 3.', 'jaise SELECT city … HAVING AVG(cgpa) > 3.')),
  q(b('"Among female students, cities with more than 1 of them" — which is right?', '"Larkiyon mein se, woh shehar jahan un mein se 1 se zyada hon" — kaunsa sahi?'), [b("HAVING gender = 'F' AND COUNT(*) > 1", "HAVING gender = 'F' AND COUNT(*) > 1"), b("WHERE gender = 'F' … HAVING COUNT(*) > 1", "WHERE gender = 'F' … HAVING COUNT(*) > 1"), b("WHERE COUNT(*) > 1 AND gender = 'F'", "WHERE COUNT(*) > 1 AND gender = 'F'"), b("GROUP BY gender HAVING city > 1", "GROUP BY gender HAVING city > 1")], 1, b('Row condition in WHERE, group condition in HAVING.', 'Row condition WHERE mein, group condition HAVING mein.')),
  q(b('In PostgreSQL, `HAVING n > 3` where n is a SELECT alias…', 'PostgreSQL mein `HAVING n > 3` jahan n SELECT ka alias hai…'), [b('works', 'chalta hai'), b('fails: column "n" does not exist', 'fail: column "n" does not exist'), b('is treated as COUNT', 'COUNT samjha jata hai'), b('returns no rows', 'koi row nahi deta')], 1, b('HAVING is evaluated before SELECT aliases exist.', 'HAVING, SELECT aliases banne se pehle evaluate hota hai.')),
]

export const examOnly: Exercise[] = [
  ex({ id: 'x5-1', module: 5, level: 4, type: 'write', dataset: 'company', tables: ['employees'], ordered: true, title: b('Well-paid departments', 'Achi tankhwah wale departments'), prompt: b('Excluding the CEO (employees with no manager), show each `department` whose **average salary is at least 200,000** together with that average rounded to 0 decimals. Highest average first.', 'CEO (jin ka manager nahi) ko chhor kar, har woh `department` jis ki **ausat salary kam az kam 200,000** ho, ausat 0 decimals tak gol. Zyada ausat pehle.'), hint: b('WHERE manager_id IS NOT NULL … HAVING AVG(salary) >= 200000', 'WHERE manager_id IS NOT NULL … HAVING AVG(salary) >= 200000'), solution: 'SELECT department, ROUND(AVG(salary), 0) FROM employees WHERE manager_id IS NOT NULL GROUP BY department HAVING AVG(salary) >= 200000 ORDER BY AVG(salary) DESC;', explanation: b('Management disappears completely after WHERE (only the CEO was in it).', 'WHERE ke baad Management poora gaib (us mein sirf CEO tha).') }),
  ex({ id: 'x5-2', module: 5, level: 3, type: 'write', dataset: 'store', tables: ['products'], title: b('Suppliers with large ranges', 'Bari range wale suppliers'), prompt: b('Show `supplier_id`, number of products and total stock for suppliers that supply **at least 3 products**.', 'Jo suppliers **kam az kam 3 products** dete hain un ka `supplier_id`, products ki tadaad aur kul stock.'), hint: b('GROUP BY supplier_id HAVING COUNT(*) >= 3', 'GROUP BY supplier_id HAVING COUNT(*) >= 3'), solution: 'SELECT supplier_id, COUNT(*), SUM(stock) FROM products GROUP BY supplier_id HAVING COUNT(*) >= 3;', explanation: b('Supplier 1 (4 products), 2 (3) and 3 (3).', 'Supplier 1 (4 products), 2 (3) aur 3 (3).') }),
]

export const m05: Module = {
  id: 5,
  slug: 'having',
  title: b('HAVING', 'HAVING'),
  summary: b('Filter groups after they are counted. Know exactly when to use WHERE vs HAVING, the execution order, and how to repair broken grouping queries.', 'Ginti ke baad groups filter karna. Kab WHERE aur kab HAVING, execution order, aur toote hue grouping queries kaise theek karein.'),
  prerequisites: b('Module 04 (GROUP BY and the golden rule).', 'Module 04 (GROUP BY aur golden rule).'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

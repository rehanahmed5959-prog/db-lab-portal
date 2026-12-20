import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, text, visual } from './h'

const lessons: Module['lessons'] = [
  {
    id: 'm2-l1',
    title: b('Filtering rows with WHERE', 'WHERE se rows filter karna'),
    blocks: [
      text(
        `SELECT chooses **columns**; **WHERE** chooses **rows**. PostgreSQL tests the WHERE condition on each row one by one. If the condition is **TRUE** the row is kept; if it is FALSE — or UNKNOWN because of NULL — the row is thrown away.

Comparison operators:
- \`=\` equal, \`<>\` or \`!=\` not equal
- \`<  >  <=  >=\`

Write numbers plainly (\`cgpa > 3.5\`), text and dates in **single quotes** (\`city = 'Karachi'\`, \`hire_date < '2018-01-01'\`). Text comparison is case-sensitive.`,
        `SELECT **columns** chunta hai; **WHERE** **rows** chunta hai. PostgreSQL WHERE condition ko har row par ek ek karke test karta hai. Condition **TRUE** ho to row rakhi jati hai; FALSE ho — ya NULL ki wajah se UNKNOWN ho — to row phenk di jati hai.

Comparison operators:
- \`=\` barabar, \`<>\` ya \`!=\` barabar nahi
- \`<  >  <=  >=\`

Numbers seedhe likhein (\`cgpa > 3.5\`), text aur dates **single quotes** mein (\`city = 'Karachi'\`, \`hire_date < '2018-01-01'\`). Text ka muqabla case-sensitive hai.`,
      ),
      syntax("SELECT columns\nFROM table\nWHERE condition;", [
        ['WHERE', 'comes right after FROM (and before GROUP BY / ORDER BY)', 'FROM ke foran baad aata hai (GROUP BY / ORDER BY se pehle)'],
        ['condition', 'any expression that is TRUE / FALSE / UNKNOWN for a row', 'koi bhi expression jo har row ke liye TRUE / FALSE / UNKNOWN ho'],
      ]),
      example({
        title: b('Students from Karachi', 'Karachi ke students'),
        problem: b('Show first name, city and CGPA of students who live in Karachi.', 'Karachi mein rehne wale students ka first name, city aur CGPA dikhayein.'),
        sql: "SELECT first_name, city, cgpa\nFROM students\nWHERE city = 'Karachi';",
        lines: [
          ["WHERE city = 'Karachi'", "row kept only when its city equals the text 'Karachi'", "row tabhi rahegi jab us ki city text 'Karachi' ke barabar ho"],
        ],
        why: b('7 of the 20 students live in Karachi. `WHERE city = \'karachi\'` (lower case) would return 0 rows — text comparison is exact.', '20 mein se 7 students Karachi mein rehte hain. `WHERE city = \'karachi\'` (chhote huroof) 0 rows dega — text ka muqabla bilkul exact hota hai.'),
      }),
      example({
        title: b('Comparing dates', 'Dates ka muqabla'),
        problem: b('Which instructors were hired before 2018?', 'Kaunse instructors 2018 se pehle rakhe gaye?'),
        sql: "SELECT name, hire_date\nFROM instructors\nWHERE hire_date < '2018-01-01';",
        lines: [["hire_date < '2018-01-01'", 'dates compare chronologically; write them as \'YYYY-MM-DD\'', "dates waqt ke hisaab se compare hoti hain; \'YYYY-MM-DD\' likhein"]],
        why: b('Sana Mirza (2012), Ayesha Khan (2015) and Kamran Ali (2016). Bilal Ahmed was hired on 2018-01-15, which is not before 2018-01-01.', 'Sana Mirza (2012), Ayesha Khan (2015) aur Kamran Ali (2016). Bilal Ahmed 2018-01-15 ko aaye jo 2018-01-01 se pehle nahi.'),
      }),
      mistake('SELECT first_name FROM students\nWHERE city = "Karachi";', "SELECT first_name FROM students\nWHERE city = 'Karachi';", 'Double quotes mean an identifier (a column/table NAME). PostgreSQL looks for a column called Karachi and reports `column "Karachi" does not exist`. Text values always use single quotes.', 'Double quotes ka matlab identifier (column/table ka NAAM) hai. PostgreSQL Karachi naam ka column dhoondta hai aur `column "Karachi" does not exist` deta hai. Text values hamesha single quotes mein.'),
      mistake('SELECT first_name, cgpa * 10 AS score\nFROM students\nWHERE score > 30;', 'SELECT first_name, cgpa * 10 AS score\nFROM students\nWHERE cgpa * 10 > 30;', 'WHERE runs before SELECT, so the alias `score` does not exist yet. Repeat the expression in WHERE.', 'WHERE, SELECT se pehle chalta hai, is liye alias `score` abhi bana hi nahi. WHERE mein expression dobara likhein.'),
      check(b('Which WHERE is correct for text?', 'Text ke liye kaunsa WHERE sahi hai?'), [b('WHERE city = Karachi', 'WHERE city = Karachi'), b('WHERE city = "Karachi"', 'WHERE city = "Karachi"'), b("WHERE city = 'Karachi'", "WHERE city = 'Karachi'"), b('WHERE city == Karachi', 'WHERE city == Karachi')], 2, b('Text literals use single quotes; = is the equality operator.', 'Text literals single quotes mein; = barabari ka operator hai.')),
    ],
  },
  {
    id: 'm2-l2',
    title: b('AND, OR, NOT — and operator precedence', 'AND, OR, NOT — aur operator precedence'),
    blocks: [
      text(
        `Combine conditions with logical operators:
- **AND** — both must be TRUE.
- **OR** — at least one must be TRUE.
- **NOT** — reverses TRUE/FALSE.

**Precedence** (which runs first): \`NOT\` → \`AND\` → \`OR\`, just like × before + in maths. So \`a OR b AND c\` means \`a OR (b AND c)\`. Whenever you mix AND with OR, **use parentheses** to say exactly what you mean — this is the most common logical mistake in lab exams.`,
        `Conditions ko logical operators se milayein:
- **AND** — dono TRUE hon.
- **OR** — kam az kam ek TRUE ho.
- **NOT** — TRUE/FALSE ko ulat deta hai.

**Precedence** (pehle kaun chalta hai): \`NOT\` → \`AND\` → \`OR\`, bilkul jaise maths mein × pehle + baad mein. Is liye \`a OR b AND c\` ka matlab \`a OR (b AND c)\` hai. Jab bhi AND aur OR mila rahe hon to **brackets lagayein** taake matlab bilkul saaf ho — lab exams mein yeh sab se aam logical ghalti hai.`,
      ),
      example({
        title: b('The precedence trap', 'Precedence ka jaal'),
        problem: b('Find students from Karachi or Lahore whose CGPA is above 3.0.', 'Karachi ya Lahore ke woh students jin ka CGPA 3.0 se zyada hai.'),
        sql: "SELECT first_name, city, cgpa\nFROM students\nWHERE (city = 'Karachi' OR city = 'Lahore')\n  AND cgpa > 3.0;",
        lines: [
          ["(city = 'Karachi' OR city = 'Lahore')", 'brackets force the OR to be evaluated first: "is the city one of these two?"', 'brackets OR ko pehle chalwate hain: "kya city in do mein se hai?"'],
          ['AND cgpa > 3.0', 'then BOTH parts must be true', 'phir DONO hisse TRUE hon'],
        ],
        why: b("7 students. Now run it in the Lab WITHOUT the brackets: you get 10 rows, including Ahmed (2.95), Saad (2.60) and Danish (NULL) — because PostgreSQL read it as city = 'Karachi' OR (city = 'Lahore' AND cgpa > 3.0), so every Karachi student passed.", "7 students. Ab Lab mein brackets KE BAGHAIR chalayein: 10 rows aati hain, jin mein Ahmed (2.95), Saad (2.60) aur Danish (NULL) bhi hain — kyun ke PostgreSQL ne ise city = 'Karachi' OR (city = 'Lahore' AND cgpa > 3.0) parha, to Karachi ka har student pass ho gaya."),
      }),
      example({
        title: b('Using NOT', 'NOT ka istemal'),
        problem: b('Students admitted in 2024 who are NOT from Karachi.', '2024 mein admit hone wale woh students jo Karachi se NAHI hain.'),
        sql: "SELECT first_name, city, admission_year\nFROM students\nWHERE admission_year = 2024\n  AND NOT city = 'Karachi';",
        lines: [["NOT city = 'Karachi'", "same as city <> 'Karachi'", "city <> 'Karachi' ke barabar"]],
        why: b('Fatima, Hamza, Bilal, Hira and Rizwan — the 2024 students outside Karachi.', 'Fatima, Hamza, Bilal, Hira aur Rizwan — Karachi se bahar ke 2024 wale students.'),
      }),
      note('exam', 'If a question says "students from A or B with condition X", write `(… OR …) AND X`. Examiners specifically test whether you add the brackets.', 'Agar sawal kahe "A ya B ke students jin mein X condition ho", to `(… OR …) AND X` likhein. Examiner khaas tor par check karte hain ke aap ne brackets lagaye ya nahi.'),
      check(b('How does PostgreSQL read `a OR b AND c`?', 'PostgreSQL `a OR b AND c` ko kaise parhta hai?'), [b('(a OR b) AND c', '(a OR b) AND c'), b('a OR (b AND c)', 'a OR (b AND c)'), b('It is an error', 'Error hai'), b('Left to right', 'Baayen se daayen')], 1, b('AND binds tighter than OR.', 'AND, OR se zyada mazbooti se jurta hai.')),
    ],
  },
  {
    id: 'm2-l3',
    title: b('BETWEEN, IN and NOT IN', 'BETWEEN, IN aur NOT IN'),
    blocks: [
      text(
        `Short-cuts for common conditions:
- \`x BETWEEN a AND b\` means \`x >= a AND x <= b\` — **both ends included**. Works for numbers, dates and text.
- \`x IN (v1, v2, v3)\` means \`x = v1 OR x = v2 OR x = v3\`.
- \`x NOT IN (v1, v2)\` means \`x <> v1 AND x <> v2\`.

Rows where x is NULL never pass IN, NOT IN or BETWEEN — the comparison is UNKNOWN.`,
        `Aam conditions ke shortcuts:
- \`x BETWEEN a AND b\` ka matlab \`x >= a AND x <= b\` — **dono siray shamil**. Numbers, dates aur text sab par chalta hai.
- \`x IN (v1, v2, v3)\` ka matlab \`x = v1 OR x = v2 OR x = v3\`.
- \`x NOT IN (v1, v2)\` ka matlab \`x <> v1 AND x <> v2\`.

Jin rows mein x NULL ho woh IN, NOT IN ya BETWEEN se kabhi pass nahi hotin — muqabla UNKNOWN hota hai.`,
      ),
      example({
        title: b('A CGPA range', 'CGPA ki range'),
        problem: b('Students with CGPA from 3.0 to 3.5 (inclusive).', 'Jin ka CGPA 3.0 se 3.5 tak ho (dono shamil).'),
        sql: 'SELECT first_name, cgpa\nFROM students\nWHERE cgpa BETWEEN 3.0 AND 3.5\nORDER BY cgpa;',
        lines: [['BETWEEN 3.0 AND 3.5', 'inclusive: 3.00 and 3.50 would both qualify', 'dono shamil: 3.00 aur 3.50 dono aate'],],
        why: b('6 students, starting with Rizwan at exactly 3.00 — proof that the lower bound is included.', '6 students, Rizwan bilkul 3.00 par se shuru — saboot ke neeche wala siraa shamil hai.'),
      }),
      example({
        title: b('NOT IN and the NULL surprise', 'NOT IN aur NULL ka ajooba'),
        problem: b('Instructors who are NOT in department 1 or 2.', 'Woh instructors jo department 1 ya 2 mein NAHI hain.'),
        sql: 'SELECT name, dept_id\nFROM instructors\nWHERE dept_id NOT IN (1, 2);',
        lines: [['dept_id NOT IN (1, 2)', 'dept_id <> 1 AND dept_id <> 2', 'dept_id <> 1 AND dept_id <> 2']],
        why: b('Usman Tariq (3), Hina Raza (4) and Zara Hussain (5). Mr. Faisal Qureshi is missing even though he is clearly not in dept 1 or 2: his dept_id is NULL, and NULL <> 1 is UNKNOWN. If you want him too, add `OR dept_id IS NULL`.', 'Usman Tariq (3), Hina Raza (4) aur Zara Hussain (5). Mr. Faisal Qureshi gaib hain halaan ke woh dept 1 ya 2 mein nahi: un ka dept_id NULL hai, aur NULL <> 1 UNKNOWN hai. Unhein bhi chahiye to `OR dept_id IS NULL` lagayein.'),
      }),
      mistake("SELECT * FROM students\nWHERE city = 'Karachi', 'Lahore';", "SELECT * FROM students\nWHERE city IN ('Karachi', 'Lahore');", 'A list of values needs IN ( … ).', 'Values ki list ke liye IN ( … ) chahiye.'),
      check(b('Does `cgpa BETWEEN 3.0 AND 3.5` include a student with exactly 3.5?', 'Kya `cgpa BETWEEN 3.0 AND 3.5` mein bilkul 3.5 wala student aata hai?'), [b('Yes', 'Haan'), b('No', 'Nahi'), b('Only with ORDER BY', 'Sirf ORDER BY ke saath'), b('Only for integers', 'Sirf integers ke liye')], 0, b('BETWEEN is inclusive on both ends.', 'BETWEEN dono siron samait hai.')),
    ],
  },
  {
    id: 'm2-l4',
    title: b('Pattern matching with LIKE and ILIKE', 'LIKE aur ILIKE se pattern matching'),
    blocks: [
      text(
        `Use LIKE when you know only *part* of a text value. Two wildcards:
- \`%\` — any number of characters (including none)
- \`_\` — exactly one character

Examples: \`'A%'\` starts with A · \`'%an'\` ends with "an" · \`'%kha%'\` contains "kha" · \`'_a%'\` second letter is a · \`'CS_0_'\` like CS101, CS201…

**LIKE is case-sensitive.** PostgreSQL adds **ILIKE**, which ignores upper/lower case. NOT LIKE / NOT ILIKE negate the pattern.`,
        `Jab text value ka sirf *kuch hissa* pata ho to LIKE use karein. Do wildcards:
- \`%\` — kitne bhi characters (zero bhi)
- \`_\` — bilkul ek character

Misalein: \`'A%'\` A se shuru · \`'%an'\` "an" par khatam · \`'%kha%'\` "kha" shamil · \`'_a%'\` doosra harf a · \`'CS_0_'\` jaise CS101, CS201…

**LIKE case-sensitive hai.** PostgreSQL **ILIKE** deta hai jo chhote/bare huroof ka farq nahi karta. NOT LIKE / NOT ILIKE pattern ko ulat dete hain.`,
      ),
      example({
        title: b('Case-insensitive search', 'Case ke baghair talaash'),
        problem: b('Find students whose last name contains "khan" in any letter case.', 'Woh students jin ke last name mein "khan" ho, kisi bhi case mein.'),
        sql: "SELECT first_name, last_name\nFROM students\nWHERE last_name ILIKE '%khan%';",
        lines: [["ILIKE '%khan%'", "% before and after = anywhere in the text; ILIKE ignores case so 'Khan' matches", "aage peeche % = text mein kahin bhi; ILIKE case ignore karta hai to 'Khan' match hota hai"]],
        why: b("Bilal Khan and Mehwish Khan. With LIKE '%khan%' you would get 0 rows, because the stored value is 'Khan' with a capital K.", "Bilal Khan aur Mehwish Khan. LIKE '%khan%' se 0 rows aati, kyun ke stored value capital K wala 'Khan' hai."),
      }),
      example({
        title: b('Single-character wildcard', 'Ek character ka wildcard'),
        problem: b('List CS courses whose code has the form CS?0? (e.g. CS101, CS302).', 'Woh CS courses jin ka code CS?0? jaisa ho (jaise CS101, CS302).'),
        sql: "SELECT course_id, title\nFROM courses\nWHERE course_id LIKE 'CS_0_';",
        lines: [["'CS_0_'", 'C, S, any one char, 0, any one char — exactly 5 characters', 'C, S, koi ek char, 0, koi ek char — bilkul 5 characters']],
        why: b('All five CS courses match (CS101, CS201, CS301, CS302, CS401). EE101 does not start with CS.', 'Paanchon CS courses match karte hain (CS101, CS201, CS301, CS302, CS401). EE101 CS se shuru nahi hota.'),
      }),
      mistake("SELECT * FROM students\nWHERE first_name = 'A%';", "SELECT * FROM students\nWHERE first_name LIKE 'A%';", 'With = the % is an ordinary character, so it looks for a name literally equal to "A%". Wildcards only work with LIKE/ILIKE.', '= ke saath % aam character hai, to woh aisa naam dhoondta hai jo bilkul "A%" ho. Wildcards sirf LIKE/ILIKE ke saath chalte hain.'),
      check(b("Which pattern matches names whose SECOND letter is 'a'?", "Kaunsa pattern woh naam match karta hai jin ka DOOSRA harf 'a' ho?"), [b("'a%'", "'a%'"), b("'%a'", "'%a'"), b("'_a%'", "'_a%'"), b("'%a%'", "'%a%'")], 2, b('_ = exactly one character, then a, then anything.', '_ = bilkul ek character, phir a, phir kuch bhi.')),
    ],
  },
  {
    id: 'm2-l5',
    title: b('NULL: IS NULL, IS NOT NULL and three-valued logic', 'NULL: IS NULL, IS NOT NULL aur three-valued logic'),
    blocks: [
      text(
        `NULL means "unknown / missing". Any normal comparison with NULL — even \`NULL = NULL\` — produces **UNKNOWN**, and WHERE keeps only TRUE rows. Therefore:
- \`WHERE email = NULL\` returns **nothing** (no error!).
- To test for missing values use \`IS NULL\` and \`IS NOT NULL\`.

NULL rows also vanish from "opposite" conditions: 6 students have \`cgpa < 3\` and 11 have \`cgpa >= 3\` — that is 17, not 20. The 3 students with NULL CGPA are in neither group.`,
        `NULL ka matlab "maloom nahi / ghaib". NULL ke saath har aam comparison — yahan tak ke \`NULL = NULL\` — **UNKNOWN** deta hai, aur WHERE sirf TRUE rows rakhta hai. Is liye:
- \`WHERE email = NULL\` **kuch nahi** deta (error bhi nahi!).
- Ghaib values check karne ke liye \`IS NULL\` aur \`IS NOT NULL\` use karein.

NULL rows "ulte" conditions se bhi gaib hoti hain: 6 students ka \`cgpa < 3\` hai aur 11 ka \`cgpa >= 3\` — yeh 17 hue, 20 nahi. NULL CGPA wale 3 students kisi group mein nahi.`,
      ),
      visual('null-logic'),
      example({
        title: b('Students without an email', 'Bina email ke students'),
        problem: b('Which students have no email address recorded?', 'Kin students ka email record mein nahi?'),
        sql: 'SELECT student_id, first_name\nFROM students\nWHERE email IS NULL;',
        lines: [['email IS NULL', 'TRUE exactly when the value is missing', 'bilkul tab TRUE jab value ghaib ho']],
        why: b('Ayesha, Bilal and Amna. Change it to `email = NULL` in the Lab: 0 rows, no error — the portal will warn you.', 'Ayesha, Bilal aur Amna. Lab mein `email = NULL` kar ke dekhein: 0 rows, koi error nahi — portal aap ko khabardar karega.'),
      }),
      example({
        title: b('Combining many conditions', 'Kai conditions milana'),
        problem: b('Students who have chosen a department, were admitted in 2023 or 2024, and either have CGPA below 2.5 or no CGPA at all.', 'Woh students jin ka department hai, 2023 ya 2024 mein admit hue, aur un ka CGPA 2.5 se kam hai ya CGPA hai hi nahi.'),
        sql: 'SELECT first_name, dept_id, admission_year, cgpa\nFROM students\nWHERE dept_id IS NOT NULL\n  AND admission_year IN (2023, 2024)\n  AND (cgpa < 2.5 OR cgpa IS NULL);',
        lines: [
          ['dept_id IS NOT NULL', 'has a department', 'department hai'],
          ['admission_year IN (2023, 2024)', 'year is one of the two', 'saal in do mein se ek'],
          ['(cgpa < 2.5 OR cgpa IS NULL)', 'brackets keep the OR together', 'brackets OR ko ikattha rakhte hain'],
        ],
        why: b('Hamza (2.40), Usman (1.95) and Kashif (2.20). Maryam has NULL CGPA but was admitted in 2025, so she fails the second condition.', 'Hamza (2.40), Usman (1.95) aur Kashif (2.20). Maryam ka CGPA NULL hai lekin woh 2025 mein aayi, to doosri condition fail.'),
      }),
      check(b('`SELECT * FROM students WHERE cgpa <> 3.45;` — does Maryam (cgpa NULL) appear?', '`SELECT * FROM students WHERE cgpa <> 3.45;` — kya Maryam (cgpa NULL) aayegi?'), [b('Yes, NULL is not 3.45', 'Haan, NULL 3.45 nahi'), b('No, NULL <> 3.45 is UNKNOWN', 'Nahi, NULL <> 3.45 UNKNOWN hai'), b('Error', 'Error'), b('Only if ORDER BY is used', 'Sirf ORDER BY ke saath')], 1, b('Every comparison with NULL is UNKNOWN; WHERE keeps only TRUE.', 'NULL ke saath har comparison UNKNOWN hai; WHERE sirf TRUE rakhta hai.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({ id: 'm2-e1', module: 2, level: 1, type: 'write', dataset: 'university', tables: ['students'], title: b('Lahore students', 'Lahore ke students'), prompt: b('Show `first_name` and `last_name` of students who live in **Lahore**.', '**Lahore** mein rehne wale students ka `first_name` aur `last_name` dikhayein.'), hint: b("WHERE city = '…'", "WHERE city = '…'"), solution: "SELECT first_name, last_name FROM students WHERE city = 'Lahore';", explanation: b('Text values go in single quotes.', 'Text values single quotes mein.') }),
  ex({ id: 'm2-e2', module: 2, level: 1, type: 'write', dataset: 'university', tables: ['courses'], title: b('Heavy courses', 'Zyada credit wale courses'), prompt: b('Show `course_id` and `title` of courses with **more than 3** credit hours.', '**3 se zyada** credit hours wale courses ka `course_id` aur `title`.'), hint: b('credit_hours > 3', 'credit_hours > 3'), solution: 'SELECT course_id, title FROM courses WHERE credit_hours > 3;', explanation: b('Only CS101 has 4 credit hours.', 'Sirf CS101 ke 4 credit hours hain.') }),
  ex({ id: 'm2-e3', module: 2, level: 2, type: 'write', dataset: 'university', tables: ['students'], title: b('Good students from two cities', 'Do shehron ke achay students'), prompt: b('Show `first_name`, `city`, `cgpa` of students from **Islamabad or Lahore** whose CGPA is **at least 3.5**.', '**Islamabad ya Lahore** ke woh students jin ka CGPA **kam az kam 3.5** ho: `first_name`, `city`, `cgpa`.'), hint: b('Brackets around the OR part!', 'OR wale hisse par brackets!'), solution: "SELECT first_name, city, cgpa FROM students WHERE (city = 'Islamabad' OR city = 'Lahore') AND cgpa >= 3.5;", explanation: b("Equivalent: city IN ('Islamabad','Lahore') AND cgpa >= 3.5.", "Barabar: city IN ('Islamabad','Lahore') AND cgpa >= 3.5.") }),
  ex({ id: 'm2-e4', module: 2, level: 2, type: 'write', dataset: 'university', tables: ['instructors'], title: b('Mid-range salaries', 'Darmiyani salaries'), prompt: b('Show `name` and `salary` of instructors earning **between 150,000 and 210,000** (inclusive).', '**150,000 se 210,000** (dono shamil) kamane wale instructors ka `name` aur `salary`.'), hint: b('BETWEEN … AND …', 'BETWEEN … AND …'), solution: 'SELECT name, salary FROM instructors WHERE salary BETWEEN 150000 AND 210000;', explanation: b('BETWEEN includes 150000 and 210000 themselves.', 'BETWEEN khud 150000 aur 210000 ko bhi shamil karta hai.') }),
  ex({ id: 'm2-e5', module: 2, level: 2, type: 'write', dataset: 'university', tables: ['students'], title: b('Names starting with A', 'A se shuru naam'), prompt: b("Show `first_name` and `last_name` of students whose first name **starts with 'A'**.", "Jin students ka first name **'A' se shuru** hota hai un ka `first_name` aur `last_name`."), hint: b("LIKE 'A%'", "LIKE 'A%'"), solution: "SELECT first_name, last_name FROM students WHERE first_name LIKE 'A%';", explanation: b('% matches the rest of the name.', '% baqi naam se match karta hai.') }),
  ex({ id: 'm2-e6', module: 2, level: 3, type: 'write', dataset: 'university', tables: ['students'], title: b('Missing CGPA', 'Ghaib CGPA'), prompt: b('Show `student_id` and `first_name` of students who have **no CGPA** recorded.', 'Jin students ka **CGPA record mein nahi** un ka `student_id` aur `first_name`.'), hint: b('Not "= NULL".', '"= NULL" nahi.'), solution: 'SELECT student_id, first_name FROM students WHERE cgpa IS NULL;', explanation: b('IS NULL is the only correct test for missing values.', 'Ghaib values ke liye sirf IS NULL sahi test hai.') }),
  ex({ id: 'm2-e7', module: 2, level: 3, type: 'fix', dataset: 'university', tables: ['students'], title: b('Fix: the OR bug', 'Theek karein: OR ki ghalti'), prompt: b('The query should return students from Karachi **or** Hyderabad who were admitted in **2024**. It returns too many rows. Fix it.', 'Query ko Karachi **ya** Hyderabad ke woh students dene chahiye jo **2024** mein admit hue. Yeh zyada rows de rahi hai. Theek karein.'), starter: "SELECT first_name, city, admission_year\nFROM students\nWHERE city = 'Karachi' OR city = 'Hyderabad' AND admission_year = 2024;", hint: b('AND is evaluated before OR.', 'AND, OR se pehle chalta hai.'), solution: "SELECT first_name, city, admission_year FROM students WHERE (city = 'Karachi' OR city = 'Hyderabad') AND admission_year = 2024;", explanation: b('Without brackets every Karachi student passes regardless of year.', 'Brackets ke baghair Karachi ka har student saal dekhe baghair pass ho jata hai.') }),
  ex({ id: 'm2-e8', module: 2, level: 3, type: 'write', dataset: 'university', tables: ['instructors'], title: b('Not in CS or EE — including unassigned', 'CS ya EE mein nahi — bina department wale bhi'), prompt: b('Show `name` of every instructor who is **not** in department 1 or 2. Instructors with **no department** must also be listed.', 'Har woh instructor jo department 1 ya 2 mein **nahi**: `name`. **Bina department** wale instructors bhi aane chahiye.'), hint: b('NOT IN alone drops NULLs. Add an OR … IS NULL.', 'Akela NOT IN NULL chhor deta hai. OR … IS NULL lagayein.'), solution: 'SELECT name FROM instructors WHERE dept_id NOT IN (1, 2) OR dept_id IS NULL;', explanation: b('Mr. Faisal Qureshi (NULL dept) only appears thanks to OR dept_id IS NULL.', 'Mr. Faisal Qureshi (NULL dept) sirf OR dept_id IS NULL ki wajah se aate hain.') }),
  ex({ id: 'm2-e9', module: 2, level: 4, type: 'write', dataset: 'university', ordered: true, tables: ['students'], title: b('Multi-condition filter', 'Kai conditions wala filter'), prompt: b("Show `first_name`, `city`, `cgpa` of **female** students who are **not** from Karachi, whose CGPA is **not NULL**, and whose first name **contains the letter 'a' or 'A'** anywhere. Sort by CGPA descending.", "Woh **female** students jo Karachi se **nahi**, jin ka CGPA **NULL nahi**, aur jin ke first name mein **'a' ya 'A'** kahin bhi ho: `first_name`, `city`, `cgpa`. CGPA ke hisaab se ghat'ti tarteeb."), hint: b("gender = 'F' AND city <> 'Karachi' AND cgpa IS NOT NULL AND first_name ILIKE '%a%'", "gender = 'F' AND city <> 'Karachi' AND cgpa IS NOT NULL AND first_name ILIKE '%a%'"), solution: "SELECT first_name, city, cgpa FROM students WHERE gender = 'F' AND city <> 'Karachi' AND cgpa IS NOT NULL AND first_name ILIKE '%a%' ORDER BY cgpa DESC;", explanation: b('Four AND-ed conditions; ILIKE handles both cases of a.', 'Chaar AND conditions; ILIKE a ke dono case sambhalta hai.') }),
  ex({ id: 'm2-e10', module: 2, level: 3, type: 'predict', dataset: 'university', title: b('Predict: = NULL', 'Andaza: = NULL'), prompt: b('Three students have no email. How many rows does this return?', 'Teen students ka email nahi. Yeh kitni rows degi?'), starter: 'SELECT * FROM students WHERE email = NULL;', options: [b('3', '3'), b('17', '17'), b('0', '0'), b('An error', 'Error')], answer: 2, hint: b('What is NULL = NULL?', 'NULL = NULL kya hai?'), solution: 'SELECT * FROM students WHERE email = NULL;', explanation: b('= NULL is always UNKNOWN, so no row passes. No error is raised.', '= NULL hamesha UNKNOWN hai, to koi row pass nahi hoti. Error nahi aata.') }),
  ex({ id: 'm2-e11', module: 2, level: 4, type: 'predict', dataset: 'university', title: b('Predict: complementary conditions', 'Andaza: ulti conditions'), prompt: b('6 students have cgpa < 3 and 11 have cgpa >= 3 (20 students in total). How many rows does this return?', '6 students ka cgpa < 3 aur 11 ka cgpa >= 3 hai (kul 20). Yeh kitni rows degi?'), starter: 'SELECT * FROM students WHERE NOT (cgpa < 3);', options: [b('14', '14'), b('11', '11'), b('17', '17'), b('20', '20')], answer: 1, hint: b('NOT UNKNOWN is still UNKNOWN.', 'NOT UNKNOWN ab bhi UNKNOWN hai.'), solution: 'SELECT * FROM students WHERE NOT (cgpa < 3);', explanation: b('For the 3 NULL rows, cgpa < 3 is UNKNOWN and NOT UNKNOWN is UNKNOWN — so they are still excluded: 11 rows.', '3 NULL rows ke liye cgpa < 3 UNKNOWN hai aur NOT UNKNOWN bhi UNKNOWN — to woh ab bhi bahar: 11 rows.') }),
  ex({ id: 'm2-e12', module: 2, level: 4, type: 'complete', dataset: 'university', tables: ['courses'], title: b('Complete: course filter', 'Poora karein: course filter'), prompt: b('Fill the blanks: courses whose title contains "system" (any case) **and** whose credit hours are 1 or 3.', 'Khali jagah bharein: woh courses jin ke title mein "system" ho (kisi bhi case mein) **aur** credit hours 1 ya 3 hon.'), starter: "SELECT course_id, title, credit_hours\nFROM courses\nWHERE title ___ '%system%'\n  AND credit_hours ___ (1, 3);", hint: b('Case-insensitive pattern operator, and a list operator.', 'Case-insensitive pattern operator, aur list wala operator.'), solution: "SELECT course_id, title, credit_hours FROM courses WHERE title ILIKE '%system%' AND credit_hours IN (1, 3);", explanation: b('ILIKE matches "Systems"; IN (1, 3) tests the list.', 'ILIKE "Systems" se match karta hai; IN (1, 3) list check karta hai.') }),
]

const quiz = [
  q(b('Which clause filters ROWS?', 'Kaunsa clause ROWS filter karta hai?'), [b('SELECT', 'SELECT'), b('WHERE', 'WHERE'), b('ORDER BY', 'ORDER BY'), b('DISTINCT', 'DISTINCT')], 1, b('WHERE keeps rows for which the condition is TRUE.', 'WHERE woh rows rakhta hai jin ke liye condition TRUE ho.')),
  q(b('`x NOT IN (1, 2)` when x is NULL evaluates to…', 'Jab x NULL ho to `x NOT IN (1, 2)` ka natija…'), [b('TRUE', 'TRUE'), b('FALSE', 'FALSE'), b('UNKNOWN (row excluded)', 'UNKNOWN (row bahar)'), b('Error', 'Error')], 2, b('NULL <> 1 is UNKNOWN.', 'NULL <> 1 UNKNOWN hai.')),
  q(b('Which finds names ending in "a"?', 'Kaunsa "a" par khatam hone wale naam dhoondta hai?'), [b("LIKE 'a%'", "LIKE 'a%'"), b("LIKE '%a'", "LIKE '%a'"), b("LIKE '_a'", "LIKE '_a'"), b("= '%a'", "= '%a'")], 1, b('% first, then a at the end.', 'Pehle %, phir aakhir mein a.')),
  q(b('Difference between LIKE and ILIKE?', 'LIKE aur ILIKE mein farq?'), [b('ILIKE is faster', 'ILIKE tez hai'), b('ILIKE ignores upper/lower case', 'ILIKE chhote/bare huroof ka farq nahi karta'), b('ILIKE allows only _', 'ILIKE sirf _ allow karta hai'), b('No difference', 'Koi farq nahi')], 1, b('ILIKE is PostgreSQL\'s case-insensitive LIKE.', 'ILIKE PostgreSQL ka case-insensitive LIKE hai.')),
  q(b('Which is equivalent to `cgpa BETWEEN 2 AND 3`?', '`cgpa BETWEEN 2 AND 3` ke barabar kaunsa hai?'), [b('cgpa > 2 AND cgpa < 3', 'cgpa > 2 AND cgpa < 3'), b('cgpa >= 2 AND cgpa <= 3', 'cgpa >= 2 AND cgpa <= 3'), b('cgpa >= 2 OR cgpa <= 3', 'cgpa >= 2 OR cgpa <= 3'), b('cgpa IN (2, 3)', 'cgpa IN (2, 3)')], 1, b('Inclusive range.', 'Dono siron samait range.')),
  q(b('Why is this query wrong?', 'Yeh query ghalat kyun hai?'), [b('WHERE must come after ORDER BY', 'WHERE, ORDER BY ke baad aana chahiye'), b('The alias "total" does not exist yet when WHERE runs', 'Jab WHERE chalta hai to alias "total" abhi bana hi nahi'), b('Arithmetic is not allowed in SELECT', 'SELECT mein hisaab mana hai'), b('Nothing is wrong', 'Kuch ghalat nahi')], 1, b('WHERE is evaluated before SELECT; repeat the expression instead.', 'WHERE, SELECT se pehle chalta hai; expression dobara likhein.'), 'SELECT mid_term + sessional AS total FROM marks WHERE total > 40;'),
  q(b('Which condition correctly finds students with no department?', 'Bina department wale students ke liye sahi condition?'), [b('dept_id = NULL', 'dept_id = NULL'), b("dept_id = ''", "dept_id = ''"), b('dept_id IS NULL', 'dept_id IS NULL'), b('dept_id = 0', 'dept_id = 0')], 2, b('NULL needs IS NULL.', 'NULL ke liye IS NULL chahiye.')),
]

export const examOnly: Exercise[] = [
  ex({ id: 'x2-1', module: 2, level: 3, type: 'write', dataset: 'store', tables: ['products'], title: b('Restock list', 'Dobara stock ki list'), prompt: b("Show `name`, `stock` and `price` of products whose stock is **below 70** OR whose name contains **'colgate'** (any case), but only if the price is **at most 400**.", "Woh products jin ka stock **70 se kam** ho YA naam mein **'colgate'** (kisi bhi case mein) ho, lekin sirf agar price **zyada se zyada 400** ho: `name`, `stock`, `price`."), hint: b('(… OR …) AND price <= 400', '(… OR …) AND price <= 400'), solution: "SELECT name, stock, price FROM products WHERE (stock < 70 OR name ILIKE '%colgate%') AND price <= 400;", explanation: b('Brackets keep the OR together before applying the price limit.', 'Price ki had lagane se pehle brackets OR ko ikattha rakhte hain.') }),
  ex({ id: 'x2-2', module: 2, level: 4, type: 'write', dataset: 'store', tables: ['customers'], title: b('Incomplete customer records', 'Adhoore customer records'), prompt: b("Show `name` and `city` of customers who have **no phone number** and who live in **Karachi or Lahore**, or who joined **in 2026** (any city). ", "Woh customers jin ka **phone number nahi** aur jo **Karachi ya Lahore** mein rehte hain, ya jo **2026 mein** shamil hue (koi bhi shehar): `name` aur `city`."), hint: b("(phone IS NULL AND city IN (…)) OR joined_on BETWEEN '2026-01-01' AND '2026-12-31'", "(phone IS NULL AND city IN (…)) OR joined_on BETWEEN '2026-01-01' AND '2026-12-31'"), solution: "SELECT name, city FROM customers WHERE (phone IS NULL AND city IN ('Karachi', 'Lahore')) OR joined_on BETWEEN '2026-01-01' AND '2026-12-31';", explanation: b('Two groups of conditions joined by OR; IS NULL for the missing phone.', 'OR se jure do groups; ghaib phone ke liye IS NULL.') }),
]

export const m02: Module = {
  id: 2,
  slug: 'where-conditions',
  title: b('WHERE Conditions', 'WHERE Conditions'),
  summary: b('Keep only the rows you need: comparisons, AND/OR/NOT with correct precedence, BETWEEN, IN, NOT IN, LIKE, ILIKE and NULL tests.', 'Sirf zaroori rows rakhna: comparisons, sahi precedence ke saath AND/OR/NOT, BETWEEN, IN, NOT IN, LIKE, ILIKE aur NULL tests.'),
  prerequisites: b('Module 01: SELECT, FROM, ORDER BY. Know that NULL means "unknown".', 'Module 01: SELECT, FROM, ORDER BY. Yeh pata ho ke NULL ka matlab "maloom nahi" hai.'),
  dataset: 'university',
  lessons,
  exercises,
  quiz,
}

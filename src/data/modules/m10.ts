import type { Module, Exercise } from '../types'
import { b, check, ex, example, mistake, note, q, syntax, table, text, visual } from './h'

/** grader helper: the column lists of all non-unique indexes on the given tables (name-independent) */
const idxCols = (tables: string[]) =>
  `SELECT t.relname, string_agg(a.attname, ',' ORDER BY k.ord) AS cols FROM pg_index i JOIN pg_class t ON t.oid = i.indrelid CROSS JOIN LATERAL unnest(i.indkey::int2[]) WITH ORDINALITY AS k(attnum, ord) JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum WHERE t.relname IN (${tables.map((x) => `'${x}'`).join(', ')}) AND NOT i.indisunique GROUP BY t.relname, i.indexrelid;`

const lessons: Module['lessons'] = [
  {
    id: 'm10-l1',
    title: b('Indexes: what they are and when they help', 'Indexes: kya hain aur kab madad karte hain'),
    blocks: [
      text(
        `Without an index, to find rows matching \`WHERE sale_date = '2025-03-01'\` PostgreSQL must read **every row** of the table — a **sequential scan**. An **index** is a separate, sorted structure (a B-tree by default) that maps values to row locations, like the index at the back of a book. With it, PostgreSQL jumps straight to the matching rows.

PostgreSQL **automatically** creates an index for every **PRIMARY KEY** and **UNIQUE** constraint. Other indexes you create yourself.`,
        `Index ke baghair \`WHERE sale_date = '2025-03-01'\` wali rows dhoondne ke liye PostgreSQL ko table ki **har row** parhni parti hai — yeh **sequential scan** hai. **Index** ek alag, tarteeb wala dhancha hai (default B-tree) jo values ko rows ki jagah se jorta hai, bilkul kitaab ke aakhir wale index ki tarah. Is ke saath PostgreSQL seedha milne wali rows tak pohanch jata hai.

PostgreSQL har **PRIMARY KEY** aur **UNIQUE** constraint ke liye **khud** index banata hai. Baqi indexes aap khud banate hain.`,
      ),
      visual('index-book'),
      syntax('CREATE INDEX idx_sales_date ON sales_log (sale_date);\nCREATE INDEX idx_enr_student_sem ON enrollments (student_id, semester);  -- composite\nCREATE UNIQUE INDEX idx_customer_phone ON customers (phone);\nDROP INDEX idx_sales_date;', [
        ['CREATE INDEX name ON table (column)', 'build a B-tree on one column', 'ek column par B-tree banana'],
        ['(student_id, semester)', 'composite index: useful for conditions on student_id, or on student_id AND semester (leftmost column first)', 'composite index: student_id par, ya student_id AUR semester par conditions ke liye mufeed (pehla column pehle)'],
        ['CREATE UNIQUE INDEX', 'also forbids duplicate values', 'dohri values bhi mana'],
        ['DROP INDEX name', 'removes the index; table data is untouched', 'index hat ta hai; table ka data waisa hi'],
      ]),
      table(b('When an index helps — and when it does not', 'Index kab madad karta hai — aur kab nahi'), ['Helps', 'Does not help (much)'], [
        ['large table, condition matches few rows (selective)', 'small tables — reading everything is already cheap'],
        ['columns used often in WHERE, JOIN … ON, ORDER BY', 'condition matches most rows (e.g. sale_date > 2025-01-01)'],
        ['foreign key columns used in joins', 'a function wraps the column: WHERE EXTRACT(YEAR FROM sale_date) = 2025'],
        ['lookups by a unique value', "LIKE '%text' with a leading wildcard"],
      ]),
      text(
        `**The cost of indexes.** Every INSERT, UPDATE and DELETE must also update each index on the table, and indexes take disk space. So index the columns you search by — not every column.`,
        `**Indexes ki qeemat.** Har INSERT, UPDATE aur DELETE ko table ke har index ko bhi update karna parta hai, aur indexes disk ki jagah lete hain. Is liye sirf un columns par index lagayein jin se aap talash karte hain — har column par nahi.`,
      ),
      check(b('Which column gets an index automatically?', 'Kis column ka index khud banta hai?'), [b('Every foreign key', 'Har foreign key'), b('Every PRIMARY KEY and UNIQUE column', 'Har PRIMARY KEY aur UNIQUE column'), b('Every column used in WHERE', 'WHERE mein use hone wala har column'), b('None', 'Koi nahi')], 1, b('Foreign keys are NOT indexed automatically in PostgreSQL.', 'PostgreSQL mein foreign keys ka index khud NAHI banta.')),
    ],
  },
  {
    id: 'm10-l2',
    title: b('EXPLAIN: seeing the plan (Seq Scan vs Index Scan)', 'EXPLAIN: plan dekhna (Seq Scan vs Index Scan)'),
    blocks: [
      text(
        `\`EXPLAIN query\` shows **how** PostgreSQL plans to run a query, without running it. \`EXPLAIN ANALYZE query\` actually runs it and adds real times and row counts.

Read the plan from the **innermost (most indented) line** upward. Words to recognise:
- **Seq Scan** — reads the whole table.
- **Index Scan** — walks the index, then fetches each matching row.
- **Bitmap Index Scan + Bitmap Heap Scan** — collects matching locations from the index first, then reads those table pages in order; chosen when a moderate number of rows match.
- **cost=a..b** — the planner’s estimate (startup..total) in abstract units; lower is cheaper. **rows=** — estimated rows.

The practice tables have up-to-date statistics (ANALYZE was run), so the plans below are what PostgreSQL really chooses here.`,
        `\`EXPLAIN query\` dikhata hai ke PostgreSQL query **kaise** chalane ka plan banata hai, chalaye baghair. \`EXPLAIN ANALYZE query\` asal mein chalata hai aur asal waqt aur rows ki tadaad bhi deta hai.

Plan ko **sab se andar wali (sab se zyada indented) line** se upar ki taraf parhein. Pehchanne wale alfaaz:
- **Seq Scan** — poora table parhta hai.
- **Index Scan** — index par chalta hai, phir har milne wali row laata hai.
- **Bitmap Index Scan + Bitmap Heap Scan** — pehle index se milne wali jagahein jama karta hai, phir table ke woh pages tarteeb se parhta hai; jab darmiyani tadaad mein rows milein tab chuna jata hai.
- **cost=a..b** — planner ka andaza (shuru..kul) farzi units mein; kam = sasta. **rows=** — andazan rows.

Practice tables ki statistics taaza hain (ANALYZE chalaya gaya), is liye neeche ke plans wahi hain jo PostgreSQL yahan waqai chunta hai.`,
      ),
      example({
        dataset: 'store',
        title: b('Before and after an index', 'Index se pehle aur baad'),
        problem: b('sales_log has 20,000 rows. Find the sales of one day, before and after indexing sale_date.', 'sales_log mein 20,000 rows hain. Ek din ki sales dhoondein, sale_date par index se pehle aur baad.'),
        sql: "EXPLAIN SELECT * FROM sales_log WHERE sale_date = '2025-03-01';\n\nCREATE INDEX idx_sales_date ON sales_log (sale_date);\n\nEXPLAIN SELECT * FROM sales_log WHERE sale_date = '2025-03-01';",
        lines: [
          ['first EXPLAIN', 'no index on sale_date → Seq Scan, cost about 378', 'sale_date par index nahi → Seq Scan, cost taqreeban 378'],
          ['CREATE INDEX …', 'build the B-tree', 'B-tree banana'],
          ['second EXPLAIN', 'Bitmap Index Scan on idx_sales_date, total cost about 76', 'idx_sales_date par Bitmap Index Scan, kul cost taqreeban 76'],
        ],
        why: b('Only 29 of 20,000 rows match, so the index wins: estimated cost drops from 378 to about 76. Each EXPLAIN result is shown separately; read the plan text in the QUERY PLAN column.', '20,000 mein se sirf 29 rows milti hain, is liye index jeet ta hai: andazan cost 378 se taqreeban 76 par aa jati hai. Har EXPLAIN ka result alag dikhta hai; plan QUERY PLAN column mein parhein.'),
      }),
      example({
        dataset: 'store',
        title: b('When the planner ignores your index', 'Jab planner aap ka index nazar andaz kare'),
        problem: b('Same index, but conditions that match almost everything or wrap the column in a function.', 'Wahi index, lekin aisi conditions jo taqreeban sab kuch milayein ya column ko function mein lapetein.'),
        sql: "CREATE INDEX idx_sales_date ON sales_log (sale_date);\n\nEXPLAIN SELECT * FROM sales_log WHERE sale_date > '2025-01-01';\n\nEXPLAIN SELECT * FROM sales_log WHERE EXTRACT(YEAR FROM sale_date) = 2025;\n\nEXPLAIN SELECT * FROM sales_log WHERE sale_id = 500;",
        lines: [
          ["sale_date > '2025-01-01'", '≈19,971 rows match → reading the whole table is cheaper → Seq Scan', '≈19,971 rows milti hain → poora table parhna sasta → Seq Scan'],
          ['EXTRACT(YEAR FROM sale_date)', 'the index stores sale_date, not its year → Seq Scan', 'index sale_date rakhta hai, us ka saal nahi → Seq Scan'],
          ['sale_id = 500', 'primary key index → Index Scan using sales_log_pkey', 'primary key index → Index Scan using sales_log_pkey'],
        ],
        why: b('Seq Scan, Seq Scan, Index Scan. Having an index does not force its use; the planner picks the cheapest plan. To make the year query indexable, write a range: sale_date >= \'2025-01-01\' AND sale_date < \'2026-01-01\'.', 'Seq Scan, Seq Scan, Index Scan. Index hone se us ka istemal lazmi nahi; planner sab se sasta plan chunta hai. Saal wali query ko index ke qabil banane ke liye range likhein: sale_date >= \'2025-01-01\' AND sale_date < \'2026-01-01\'.'),
      }),
      note('supp', 'Supplementary: costs and timings depend on the machine and data; the structure of the plan (Seq Scan vs Index/Bitmap scan) is what matters for the exam.', 'Izafi maloomat: costs aur timings machine aur data par munhasir hain; exam ke liye plan ka dhancha (Seq Scan vs Index/Bitmap scan) ahem hai.'),
      check(b('EXPLAIN shows "Seq Scan on students" for a 20-row table even though city is indexed. Why?', '20 rows wale table par city ka index hone ke bawajood EXPLAIN "Seq Scan on students" dikhata hai. Kyun?'), [b('The index is broken', 'Index kharab hai'), b('For a tiny table, reading everything is cheaper than using the index', 'Chhote table ke liye sab parhna index se sasta hai'), b('EXPLAIN never shows indexes', 'EXPLAIN kabhi index nahi dikhata'), b('You must ANALYZE the index name', 'Index ka naam ANALYZE karna parta hai')], 1, b('The planner is cost-based.', 'Planner cost ki bunyaad par chalta hai.')),
    ],
  },
  {
    id: 'm10-l3',
    title: b('Transactions and ACID', 'Transactions aur ACID'),
    blocks: [
      text(
        `A **transaction** is a logical unit of work that must be **either entirely completed or entirely undone** (ch. 10 of the course material). A bank transfer is the classic example: subtracting from Jack and adding to Jill are two UPDATEs, but they must succeed or fail **together**.

**ACID** — the four properties of a transaction:
- **Atomicity** — all operations complete, or none do.
- **Consistency** — the database moves from one consistent state (all constraints satisfied) to another.
- **Isolation** — data used by one transaction cannot be used by another until the first completes (concurrent transactions do not see each other’s unfinished work).
- **Durability** — once committed, changes are permanent, even after a crash.

The course material also lists **serializability**: running transactions concurrently must give the same result as running them one after another.`,
        `**Transaction** kaam ki ek mantiqi ikai hai jo **ya to poori mukammal ho ya poori wapas** (course material ka ch. 10). Bank transfer mashhoor misaal hai: Jack se minus aur Jill mein plus do UPDATE hain, lekin dono ko **ek saath** kamyab ya nakaam hona chahiye.

**ACID** — transaction ki chaar khoobiyan:
- **Atomicity** — saare operations mukammal hon, ya koi bhi nahi.
- **Consistency** — database ek durust halat (tamam constraints poore) se doosri durust halat mein jata hai.
- **Isolation** — ek transaction ka istemal shuda data doosra transaction tab tak use nahi kar sakta jab tak pehla mukammal na ho (concurrent transactions ek doosre ka adhoora kaam nahi dekhte).
- **Durability** — commit hone ke baad tabdeeliyan pakki hain, crash ke baad bhi.

Course material **serializability** bhi batata hai: transactions ko saath saath chalane ka nateeja wahi ho jo ek ke baad ek chalane ka.`,
      ),
      note('instructor', `From the course slides (ch. 10, "The Lost Update Problem"): balance $1000; Jill deposits $100, Jack withdraws $50. Run one after the other (in any order) the result is **$1050**. Interleaved without concurrency control (see the timeline table below), both read 1000 before either writes.

Jill computed from the stale value 1000, so **Jack’s update is lost** (1100 instead of 1050). Isolation (locking) prevents this.`, `Course slides se (ch. 10, "The Lost Update Problem"): balance $1000; Jill $100 jama karti hai, Jack $50 nikalta hai. Ek ke baad ek (kisi bhi tarteeb se) chalayein to nateeja **$1050**. Concurrency control ke baghair aapas mein mile hue (neeche timeline table dekhein), dono kisi ke likhne se pehle 1000 parh lete hain.

Jill ne purani value 1000 se hisaab lagaya, is liye **Jack ka update zaya ho gaya** (1050 ki jagah 1100). Isolation (locking) isay rokta hai.`),
      table(b('The lost update (from the slides)', 'Lost update (slides se)'), ['Time', 'Jack', 'Jill', 'Bal'], [
        ['t1', 'read Bal', '…', 1000],
        ['t2', '…', 'read Bal', 1000],
        ['t3', 'Bal = Bal − 50', '…', 1000],
        ['t4', 'write Bal', '…', 950],
        ['t5', '…', 'Bal = Bal + 100', 950],
        ['t6', '…', 'write Bal', 1100],
      ]),
      note('warn', '**Engine limitation:** this portal runs PostgreSQL inside your browser with a single session, so two truly concurrent transactions (and locking between them) cannot be demonstrated here. Everything else in this module — BEGIN, COMMIT, ROLLBACK, SAVEPOINT, aborted transactions — runs for real. In PostgreSQL, writing `UPDATE accounts SET balance = balance - 50 …` in one statement avoids this lost update, because the second UPDATE waits for the first one’s row lock.', '**Engine ki hudood:** yeh portal PostgreSQL ko aap ke browser mein ek hi session ke saath chalata hai, is liye do waqai concurrent transactions (aur un ke darmiyan locking) yahan nahi dikhaye ja sakte. Is module ka baqi sab — BEGIN, COMMIT, ROLLBACK, SAVEPOINT, aborted transactions — asal mein chalta hai. PostgreSQL mein `UPDATE accounts SET balance = balance - 50 …` ek statement mein likhne se yeh lost update nahi hota, kyunke doosra UPDATE pehle ke row lock ka intezar karta hai.'),
      check(b('A transfer debits Jack but the credit to Jill fails, and the debit is undone too. Which property?', 'Transfer mein Jack se paise kat te hain lekin Jill ko credit fail hota hai, aur kati hui raqam bhi wapas hoti hai. Kaunsi khoobi?'), [b('Atomicity', 'Atomicity'), b('Durability', 'Durability'), b('Isolation', 'Isolation'), b('Indexing', 'Indexing')], 0, b('All or nothing.', 'Sab ya kuch nahi.')),
      check(b('In the slides’ lost-update example, what balance does serial execution give?', 'Slides ki lost-update misaal mein serial execution kya balance deta hai?'), [b('950', '950'), b('1100', '1100'), b('1050', '1050'), b('1000', '1000')], 2, b('1000 − 50 + 100.', '1000 − 50 + 100.')),
    ],
  },
  {
    id: 'm10-l4',
    title: b('BEGIN, COMMIT, ROLLBACK, SAVEPOINT', 'BEGIN, COMMIT, ROLLBACK, SAVEPOINT'),
    blocks: [
      syntax("BEGIN;                                   -- start a transaction\nUPDATE accounts SET balance = balance - 200 WHERE account_id = 1;\nSAVEPOINT after_debit;                   -- a named point inside the transaction\nUPDATE accounts SET balance = balance + 200 WHERE account_id = 2;\nROLLBACK TO SAVEPOINT after_debit;       -- undo only what came after the savepoint\nRELEASE SAVEPOINT after_debit;           -- forget the savepoint (keeps the work)\nCOMMIT;                                  -- make everything permanent\n-- ROLLBACK;                             -- or: undo everything since BEGIN", [
        ['BEGIN', 'without BEGIN every statement is its own transaction (autocommit)', 'BEGIN ke baghair har statement apna transaction hai (autocommit)'],
        ['COMMIT', 'end the transaction and keep its changes (durability)', 'transaction khatam aur tabdeeliyan pakki (durability)'],
        ['ROLLBACK', 'end the transaction and undo all its changes', 'transaction khatam aur saari tabdeeliyan wapas'],
        ['SAVEPOINT s / ROLLBACK TO s', 'partial undo back to s; the transaction stays open', 's tak juzvi wapsi; transaction khula rehta hai'],
        ['RELEASE SAVEPOINT s', 'removes the savepoint name; changes stay', 'savepoint ka naam hat ta hai; tabdeeliyan rehti hain'],
      ]),
      visual('tx-timeline'),
      example({
        dataset: 'bank',
        title: b('A complete transfer', 'Mukammal transfer'),
        problem: b('Move 200 from Jack (1) to Jill (2) and log both sides.', 'Jack (1) se Jill (2) ko 200 bhejein aur dono taraf log karein.'),
        sql: "BEGIN;\nUPDATE accounts SET balance = balance - 200 WHERE account_id = 1;\nUPDATE accounts SET balance = balance + 200 WHERE account_id = 2;\nINSERT INTO transactions_log VALUES\n  (6, 1, 'TRANSFER_OUT', 200, '2026-12-20 10:00'),\n  (7, 2, 'TRANSFER_IN',  200, '2026-12-20 10:00');\nCOMMIT;\n\nSELECT holder, balance FROM accounts WHERE account_id IN (1, 2);",
        lines: [
          ['BEGIN … COMMIT', 'four statements become one unit', 'chaar statements ek ikai ban jate hain'],
        ],
        why: b('Jack 800, Jill 1200, and two log rows. The total money (2000) is unchanged — consistency.', 'Jack 800, Jill 1200, aur do log rows. Kul raqam (2000) waisi hi — consistency.'),
      }),
      example({
        dataset: 'bank',
        title: b('ROLLBACK undoes everything', 'ROLLBACK sab kuch wapas karta hai'),
        problem: b('Delete the whole log inside a transaction, then change your mind.', 'Transaction ke andar poora log delete karein, phir iraada badlein.'),
        sql: 'BEGIN;\nDELETE FROM transactions_log;\nSELECT COUNT(*) AS inside_tx FROM transactions_log;\nROLLBACK;\nSELECT COUNT(*) AS after_rollback FROM transactions_log;',
        lines: [
          ['SELECT … inside_tx', 'your own transaction sees its uncommitted delete: 0', 'aap ka apna transaction apna uncommitted delete dekhta hai: 0'],
          ['ROLLBACK', 'the delete never happened', 'delete hua hi nahi'],
        ],
        why: b('inside_tx = 0, after_rollback = 5.', 'inside_tx = 0, after_rollback = 5.'),
      }),
      example({
        dataset: 'bank',
        title: b('An error aborts the transaction', 'Error transaction ko abort kar deta hai'),
        problem: b('Jack has 1000. Try to withdraw 1500 inside a transaction, then run another statement.', 'Jack ke paas 1000 hain. Transaction ke andar 1500 nikalne ki koshish, phir ek aur statement.'),
        sql: 'BEGIN;\nUPDATE accounts SET balance = balance - 1500 WHERE account_id = 1;\nSELECT balance FROM accounts WHERE account_id = 1;\nROLLBACK;',
        lines: [
          ['UPDATE … - 1500', 'CHECK (balance >= 0) fails → ERROR 23514', 'CHECK (balance >= 0) fail → ERROR 23514'],
          ['SELECT …', 'would fail with 25P02: current transaction is aborted', '25P02 deta: current transaction is aborted'],
        ],
        why: b('The lab stops at the first error, so only the 23514 error is shown and the transaction is left aborted; this example’s copy is then thrown away. In your own Lab session you would now have to type ROLLBACK — any other statement gives 25P02.', 'Lab pehle error par ruk jata hai, is liye sirf 23514 dikhta hai aur transaction aborted reh jata hai; is misaal ki copy phir phenk di jati hai. Apne Lab session mein ab aap ko ROLLBACK likhna hoga — koi aur statement 25P02 dega.'),
      }),
      mistake('BEGIN;\nUPDATE accounts SET balance = balance - 1500 WHERE account_id = 1;\n-- ERROR 23514\nUPDATE accounts SET balance = balance + 100 WHERE account_id = 1;\n-- ERROR 25P02 …\nCOMMIT;', '-- after the 23514 error: end the failed transaction first\nROLLBACK;\n-- then start again with a valid amount\nBEGIN;\nUPDATE accounts SET balance = balance - 500 WHERE account_id = 1;\nCOMMIT;', 'After any error inside a transaction, PostgreSQL ignores all commands until the transaction ends. COMMIT on an aborted transaction actually performs a ROLLBACK.', 'Transaction ke andar kisi bhi error ke baad PostgreSQL transaction khatam hone tak har command nazar andaz karta hai. Aborted transaction par COMMIT dar asal ROLLBACK karta hai.'),
      example({
        dataset: 'bank',
        title: b('SAVEPOINT: undo part of the work', 'SAVEPOINT: kaam ka kuch hissa wapas'),
        problem: b('Deposit to Jack, save a point, make a wrong deposit to Jill, undo only that, commit.', 'Jack ko jama, point mehfooz, Jill ko ghalat jama, sirf woh wapas, commit.'),
        sql: "BEGIN;\nUPDATE accounts SET balance = balance + 100 WHERE account_id = 1;\nSAVEPOINT jack_done;\nUPDATE accounts SET balance = balance + 999 WHERE account_id = 2;  -- mistake\nROLLBACK TO SAVEPOINT jack_done;\nCOMMIT;\n\nSELECT holder, balance FROM accounts WHERE account_id IN (1, 2);",
        lines: [
          ['ROLLBACK TO SAVEPOINT jack_done', 'undoes Jill’s +999 only; the transaction is still open', 'sirf Jill ka +999 wapas; transaction abhi khula'],
          ['COMMIT', 'keeps Jack’s +100', 'Jack ka +100 pakka'],
        ],
        why: b('Jack 1100, Jill 1000.', 'Jack 1100, Jill 1000.'),
      }),
      check(b('After `BEGIN; UPDATE …; SAVEPOINT s; DELETE …; ROLLBACK TO s; COMMIT;` what is kept?', '`BEGIN; UPDATE …; SAVEPOINT s; DELETE …; ROLLBACK TO s; COMMIT;` ke baad kya bachta hai?'), [b('Nothing', 'Kuch nahi'), b('The UPDATE only', 'Sirf UPDATE'), b('The DELETE only', 'Sirf DELETE'), b('Both', 'Dono')], 1, b('ROLLBACK TO s undid the DELETE; COMMIT kept the UPDATE.', 'ROLLBACK TO s ne DELETE wapas kiya; COMMIT ne UPDATE rakha.')),
    ],
  },
]

const exercises: Exercise[] = [
  ex({
    id: 'm10-e1', module: 10, level: 1, type: 'build', dataset: 'university', tables: ['students'],
    title: b('Index on city', 'City par index'),
    prompt: b('Create an index on the `city` column of **students** (any name).', '**students** ke `city` column par index banayein (koi bhi naam).'),
    hint: b('CREATE INDEX idx_students_city ON students (city);', 'CREATE INDEX idx_students_city ON students (city);'),
    solution: 'CREATE INDEX idx_students_city ON students (city);',
    explanation: b('The checker lists the columns of non-unique indexes on students.', 'Checker students par non-unique indexes ke columns dekhta hai.'),
    verify: [{ sql: idxCols(['students']) }],
  }),
  ex({
    id: 'm10-e2', module: 10, level: 3, type: 'build', dataset: 'store', tables: ['sales_log'],
    title: b('Composite index', 'Composite index'),
    prompt: b('Reports often filter sales_log by **product_id** and then by **sale_date**. Create one composite index for that (product_id first).', 'Reports aksar sales_log ko **product_id** aur phir **sale_date** se filter karti hain. Is ke liye ek composite index banayein (product_id pehle).'),
    hint: b('CREATE INDEX … ON sales_log (product_id, sale_date);', 'CREATE INDEX … ON sales_log (product_id, sale_date);'),
    solution: 'CREATE INDEX idx_sales_prod_date ON sales_log (product_id, sale_date);',
    explanation: b('Column order matters: (product_id, sale_date) is not the same index as (sale_date, product_id).', 'Columns ki tarteeb ahem hai: (product_id, sale_date) aur (sale_date, product_id) ek index nahi.'),
    verify: [{ sql: idxCols(['sales_log']) }],
  }),
  ex({
    id: 'm10-e3', module: 10, level: 3, type: 'predict', dataset: 'store',
    title: b('Predict the plan', 'Plan ka andaza'),
    prompt: b('An index on sale_date exists. About 19,971 of 20,000 rows are after 2025-01-01. Which scan does EXPLAIN show?', 'sale_date par index mojood hai. 20,000 mein se taqreeban 19,971 rows 2025-01-01 ke baad hain. EXPLAIN kaunsa scan dikhayega?'),
    starter: "CREATE INDEX idx_sales_date ON sales_log (sale_date);\nEXPLAIN SELECT * FROM sales_log WHERE sale_date > '2025-01-01';",
    options: [b('Index Scan using idx_sales_date', 'Index Scan using idx_sales_date'), b('Seq Scan on sales_log', 'Seq Scan on sales_log'), b('Bitmap Index Scan', 'Bitmap Index Scan'), b('An error', 'Error')], answer: 1,
    hint: b('What fraction of the table matches?', 'Table ka kitna hissa milta hai?'),
    solution: "CREATE INDEX idx_sales_date ON sales_log (sale_date);\nEXPLAIN SELECT * FROM sales_log WHERE sale_date > '2025-01-01';",
    explanation: b('Almost every row matches, so a sequential scan is cheaper. Open it in the Lab to see the real plan.', 'Taqreeban har row milti hai, is liye sequential scan sasta hai. Asal plan dekhne ke liye Lab mein kholein.'),
  }),
  ex({
    id: 'm10-e4', module: 10, level: 3, type: 'explain', dataset: 'store',
    title: b('Why is the index not used?', 'Index kyun use nahi hota?'),
    prompt: b('With an index on sale_date, this query still uses a Seq Scan. Why, and what is the fix?', 'sale_date par index ke bawajood yeh query Seq Scan use karti hai. Kyun, aur ilaaj kya hai?'),
    starter: "EXPLAIN SELECT * FROM sales_log\nWHERE EXTRACT(YEAR FROM sale_date) = 2025;",
    options: [b('Indexes do not work on DATE columns', 'DATE columns par index kaam nahi karte'), b('The function hides the column from the index; rewrite as a range sale_date >= \'2025-01-01\' AND sale_date < \'2026-01-01\'', 'Function column ko index se chhupa deta hai; range likhein sale_date >= \'2025-01-01\' AND sale_date < \'2026-01-01\''), b('EXPLAIN must be EXPLAIN ANALYZE', 'EXPLAIN ko EXPLAIN ANALYZE hona chahiye'), b('The table needs a primary key', 'Table ko primary key chahiye')], answer: 1,
    hint: b('The index stores sale_date values, not years.', 'Index sale_date ki values rakhta hai, saal nahi.'),
    solution: "CREATE INDEX idx_sales_date ON sales_log (sale_date);\nEXPLAIN SELECT * FROM sales_log WHERE EXTRACT(YEAR FROM sale_date) = 2025;",
    explanation: b('(Here most rows are in 2025, so even the range may scan sequentially — but only the range form CAN use the index.)', '(Yahan zyada rows 2025 mein hain, is liye range bhi sequential scan kar sakti hai — lekin index sirf range wali shakal hi use KAR sakti hai.)'),
  }),
  ex({
    id: 'm10-e5', module: 10, level: 2, type: 'build', dataset: 'bank', tables: ['accounts', 'transactions_log'],
    title: b('Transfer in a transaction', 'Transaction mein transfer'),
    prompt: b("Inside **BEGIN … COMMIT**, transfer **300** from Ali Raza (account 3) to Sana Khan (account 4), and log it: log_id 6 = account 3 TRANSFER_OUT 300, log_id 7 = account 4 TRANSFER_IN 300, both at '2026-12-20 10:00'.", "**BEGIN … COMMIT** ke andar Ali Raza (account 3) se Sana Khan (account 4) ko **300** transfer karein, aur log karein: log_id 6 = account 3 TRANSFER_OUT 300, log_id 7 = account 4 TRANSFER_IN 300, dono '2026-12-20 10:00' par."),
    hint: b('Two UPDATEs and one INSERT with two rows between BEGIN and COMMIT.', 'BEGIN aur COMMIT ke darmiyan do UPDATE aur do rows wala ek INSERT.'),
    solution: "BEGIN;\nUPDATE accounts SET balance = balance - 300 WHERE account_id = 3;\nUPDATE accounts SET balance = balance + 300 WHERE account_id = 4;\nINSERT INTO transactions_log VALUES (6, 3, 'TRANSFER_OUT', 300, '2026-12-20 10:00'), (7, 4, 'TRANSFER_IN', 300, '2026-12-20 10:00');\nCOMMIT;",
    explanation: b('Ali 24700, Sana 5300. The checker compares balances and the log; a missing COMMIT is reported as an open transaction.', 'Ali 24700, Sana 5300. Checker balances aur log compare karta hai; COMMIT na ho to khula transaction bataya jata hai.'),
    verify: [{ sql: 'SELECT account_id, balance FROM accounts;' }, { sql: 'SELECT log_id, account_id, txn_type, amount, txn_time FROM transactions_log;' }],
  }),
  ex({
    id: 'm10-e6', module: 10, level: 3, type: 'fix', dataset: 'bank', tables: ['accounts'],
    title: b('Fix: broken transfer', 'Theek karein: toota hua transfer'),
    prompt: b('This should move **200** from Jack (1) to Jill (2) and make it permanent. It has two bugs.', 'Is ko Jack (1) se Jill (2) ko **200** bhej kar pakka karna chahiye. Is mein do ghaltiyan hain.'),
    starter: 'BEGIN;\nUPDATE accounts SET balance = balance - 200 WHERE account_id = 1;\nUPDATE accounts SET balance = balance - 200 WHERE account_id = 2;',
    hint: b('Look at the sign of the second UPDATE, and how the transaction ends.', 'Doosre UPDATE ka nishan dekhein, aur transaction kaise khatam hota hai.'),
    solution: 'BEGIN;\nUPDATE accounts SET balance = balance - 200 WHERE account_id = 1;\nUPDATE accounts SET balance = balance + 200 WHERE account_id = 2;\nCOMMIT;',
    explanation: b('Jill must be credited (+), and COMMIT is required; without it the changes would be lost when the session ends.', 'Jill ko credit (+) chahiye, aur COMMIT zaroori hai; is ke baghair session khatam hone par tabdeeliyan zaya ho jatin.'),
    verify: [{ sql: 'SELECT account_id, balance FROM accounts;' }],
  }),
  ex({
    id: 'm10-e7', module: 10, level: 3, type: 'build', dataset: 'bank', tables: ['accounts'],
    title: b('Savepoint', 'Savepoint'),
    prompt: b('In one transaction: deposit **500** into Hamid Mir (5); create a savepoint; deposit **500** into Sana Khan (4); then roll back **to the savepoint** (Sana’s deposit was a mistake) and commit.', 'Ek transaction mein: Hamid Mir (5) mein **500** jama; savepoint banayein; Sana Khan (4) mein **500** jama; phir **savepoint tak** rollback (Sana ka jama ghalti tha) aur commit.'),
    hint: b('BEGIN; UPDATE …; SAVEPOINT s; UPDATE …; ROLLBACK TO SAVEPOINT s; COMMIT;', 'BEGIN; UPDATE …; SAVEPOINT s; UPDATE …; ROLLBACK TO SAVEPOINT s; COMMIT;'),
    solution: 'BEGIN;\nUPDATE accounts SET balance = balance + 500 WHERE account_id = 5;\nSAVEPOINT before_sana;\nUPDATE accounts SET balance = balance + 500 WHERE account_id = 4;\nROLLBACK TO SAVEPOINT before_sana;\nCOMMIT;',
    explanation: b('Hamid 800, Sana unchanged at 5000. (The checker can only see the final balances.)', 'Hamid 800, Sana 5000 par waisi hi. (Checker sirf aakhri balances dekh sakta hai.)'),
    verify: [{ sql: 'SELECT account_id, balance FROM accounts;' }],
  }),
  ex({
    id: 'm10-e8', module: 10, level: 2, type: 'predict', dataset: 'bank',
    title: b('Predict: after ROLLBACK', 'Andaza: ROLLBACK ke baad'),
    prompt: b('Jill starts with 1000. What does the final SELECT return?', 'Jill 1000 se shuru karti hai. Aakhri SELECT kya dega?'),
    starter: 'BEGIN;\nUPDATE accounts SET balance = balance + 100 WHERE account_id = 2;\nUPDATE accounts SET balance = balance + 100 WHERE account_id = 2;\nROLLBACK;\nSELECT balance FROM accounts WHERE account_id = 2;',
    options: [b('1200', '1200'), b('1100', '1100'), b('1000', '1000'), b('Error', 'Error')], answer: 2,
    hint: b('ROLLBACK undoes everything since BEGIN.', 'ROLLBACK, BEGIN ke baad sab wapas karta hai.'),
    solution: 'BEGIN;\nUPDATE accounts SET balance = balance + 100 WHERE account_id = 2;\nUPDATE accounts SET balance = balance + 100 WHERE account_id = 2;\nROLLBACK;\nSELECT balance FROM accounts WHERE account_id = 2;',
    explanation: b('1000.', '1000.'),
  }),
  ex({
    id: 'm10-e9', module: 10, level: 3, type: 'predict', dataset: 'bank',
    title: b('Predict: aborted transaction', 'Andaza: aborted transaction'),
    prompt: b('Jack has 1000 and balance has CHECK (balance >= 0). What happens to the third statement?', 'Jack ke 1000 hain aur balance par CHECK (balance >= 0) hai. Teesre statement ka kya hoga?'),
    starter: 'BEGIN;\nUPDATE accounts SET balance = balance - 1500 WHERE account_id = 1;\nUPDATE accounts SET balance = balance - 100 WHERE account_id = 1;',
    options: [b('It runs; Jack ends with 900', 'Chalta hai; Jack 900'), b('ERROR 25P02: current transaction is aborted, commands ignored until end of transaction block', 'ERROR 25P02: current transaction is aborted, commands ignored until end of transaction block'), b('It runs after an automatic ROLLBACK', 'Khud ROLLBACK ke baad chalta hai'), b('Jack ends with -500', 'Jack -500')], answer: 1,
    hint: b('After an error, only ROLLBACK (or ROLLBACK TO SAVEPOINT) is accepted.', 'Error ke baad sirf ROLLBACK (ya ROLLBACK TO SAVEPOINT) qabool hai.'),
    solution: 'BEGIN;\nUPDATE accounts SET balance = balance - 1500 WHERE account_id = 1;',
    explanation: b('The second statement fails with 23514 and the transaction is aborted; the third would give 25P02.', 'Doosra statement 23514 deta hai aur transaction abort ho jata hai; teesra 25P02 deta.'),
  }),
  ex({
    id: 'm10-e10', module: 10, level: 2, type: 'explain', dataset: 'bank',
    title: b('Which ACID property?', 'Kaunsi ACID khoobi?'),
    prompt: b('After COMMIT, the server loses power. When it restarts, the transfer is still there. Which property guarantees this?', 'COMMIT ke baad server ki bijli chali jati hai. Dobara chalne par transfer mojood hai. Kaunsi khoobi is ki zamanat deti hai?'),
    options: [b('Atomicity', 'Atomicity'), b('Consistency', 'Consistency'), b('Isolation', 'Isolation'), b('Durability', 'Durability')], answer: 3,
    hint: b('Committed = permanent.', 'Committed = pakka.'),
    solution: 'SELECT * FROM accounts;',
    explanation: b('Durability: once committed, changes survive crashes (PostgreSQL writes them to its write-ahead log first).', 'Durability: commit ke baad tabdeeliyan crash ke baad bhi bachti hain (PostgreSQL pehle unhein write-ahead log mein likhta hai).'),
  }),
  ex({
    id: 'm10-e11', module: 10, level: 4, type: 'explain', dataset: 'bank',
    title: b('Lost update', 'Lost update'),
    prompt: b('Slides’ example: balance 1000; Jack reads 1000, Jill reads 1000, Jack writes 950, Jill writes 1000 + 100. Final balance and the name of the problem?', 'Slides ki misaal: balance 1000; Jack 1000 parhta hai, Jill 1000 parhti hai, Jack 950 likhta hai, Jill 1000 + 100 likhti hai. Aakhri balance aur masle ka naam?'),
    options: [b('1050 — no problem', '1050 — koi masla nahi'), b('1100 — lost update (Jack’s withdrawal is lost)', '1100 — lost update (Jack ki nikasi zaya)'), b('950 — dirty read', '950 — dirty read'), b('1000 — deadlock', '1000 — deadlock')], answer: 1,
    hint: b('Jill’s write is based on a stale read.', 'Jill ka likhna purani parhai par mabni hai.'),
    solution: 'SELECT * FROM accounts;',
    explanation: b('Serially the answer is 1050. Isolation through locking prevents the lost update.', 'Ek ke baad ek jawab 1050 hai. Locking ke zariye isolation lost update ko rokta hai.'),
  }),
]

const quiz = [
  q(b('An index mainly speeds up…', 'Index zyada tar kis ko tez karta hai…'), [b('INSERTs', 'INSERTs'), b('finding rows by a selective condition', 'selective condition se rows dhoondna'), b('DROP TABLE', 'DROP TABLE'), b('COMMIT', 'COMMIT')], 1, b('Writes get slightly slower because indexes must be maintained.', 'Writes thore dheeme hote hain kyunke indexes bhi update hote hain.')),
  q(b('"Seq Scan" in EXPLAIN means…', 'EXPLAIN mein "Seq Scan" ka matlab…'), [b('the index is used', 'index use hua'), b('every row of the table is read', 'table ki har row parhi gayi'), b('the query failed', 'query fail'), b('rows are sorted', 'rows sort hui')], 1, b('Full table scan.', 'Poore table ka scan.')),
  q(b('EXPLAIN vs EXPLAIN ANALYZE:', 'EXPLAIN vs EXPLAIN ANALYZE:'), [b('identical', 'ek jaise'), b('ANALYZE actually runs the query and shows real times', 'ANALYZE query asal mein chala kar asal waqt dikhata hai'), b('EXPLAIN runs the query twice', 'EXPLAIN query do dafa chalata hai'), b('ANALYZE creates an index', 'ANALYZE index banata hai')], 1, b('Careful: EXPLAIN ANALYZE on an UPDATE really updates.', 'Ehtiyat: UPDATE par EXPLAIN ANALYZE waqai update karta hai.')),
  q(b('Which ends a transaction and undoes its changes?', 'Kaunsa transaction khatam karke tabdeeliyan wapas karta hai?'), [b('COMMIT', 'COMMIT'), b('ROLLBACK', 'ROLLBACK'), b('RELEASE SAVEPOINT', 'RELEASE SAVEPOINT'), b('SAVEPOINT', 'SAVEPOINT')], 1, b('ROLLBACK.', 'ROLLBACK.')),
  q(b('ROLLBACK TO SAVEPOINT s…', 'ROLLBACK TO SAVEPOINT s…'), [b('ends the transaction', 'transaction khatam'), b('undoes work after s and keeps the transaction open', 's ke baad ka kaam wapas aur transaction khula'), b('commits up to s', 's tak commit'), b('deletes the savepoint and keeps changes', 'savepoint hata kar tabdeeliyan rakhta hai')], 1, b('RELEASE is the one that just forgets the savepoint.', 'RELEASE woh hai jo sirf savepoint bhoolta hai.')),
  q(b('"Data used by one transaction cannot be used by a second until the first completes" is…', '"Ek transaction ka data doosra tab tak use na kare jab tak pehla mukammal na ho" kya hai…'), [b('Atomicity', 'Atomicity'), b('Consistency', 'Consistency'), b('Isolation', 'Isolation'), b('Durability', 'Durability')], 2, b('Definition from the course slides.', 'Course slides ki tareef.')),
  q(b('After an error inside BEGIN, the next UPDATE gives…', 'BEGIN ke andar error ke baad agla UPDATE kya deta hai…'), [b('success', 'kamyabi'), b('25P02: current transaction is aborted', '25P02: current transaction is aborted'), b('23514 again', 'phir 23514'), b('an automatic commit', 'khud commit')], 1, b('Issue ROLLBACK first.', 'Pehle ROLLBACK.')),
]

export const examOnly: Exercise[] = [
  ex({
    id: 'x10-1', module: 10, level: 4, type: 'build', dataset: 'bank', tables: ['accounts', 'transactions_log'],
    title: b('Safe withdrawal', 'Mehfooz nikasi'),
    prompt: b("In a transaction, withdraw **250** from Hamid Mir (5) and log it as log_id 6, type WITHDRAW, time '2026-12-20 12:00'. Commit.", "Transaction mein Hamid Mir (5) se **250** nikalein aur log_id 6, type WITHDRAW, waqt '2026-12-20 12:00' ke saath log karein. Commit karein."),
    hint: b('BEGIN; UPDATE …; INSERT …; COMMIT;', 'BEGIN; UPDATE …; INSERT …; COMMIT;'),
    solution: "BEGIN;\nUPDATE accounts SET balance = balance - 250 WHERE account_id = 5;\nINSERT INTO transactions_log VALUES (6, 5, 'WITHDRAW', 250, '2026-12-20 12:00');\nCOMMIT;",
    explanation: b('Hamid 300 → 50.', 'Hamid 300 → 50.'),
    verify: [{ sql: 'SELECT account_id, balance FROM accounts;' }, { sql: 'SELECT log_id, account_id, txn_type, amount, txn_time FROM transactions_log;' }],
  }),
  ex({
    id: 'x10-2', module: 10, level: 3, type: 'build', dataset: 'university', tables: ['enrollments'],
    title: b('Index the foreign key', 'Foreign key ka index'),
    prompt: b('Joins from courses to enrollments use `enrollments.course_id`, which PostgreSQL does not index automatically. Create that index.', 'Courses se enrollments ke joins `enrollments.course_id` use karte hain, jis ka index PostgreSQL khud nahi banata. Woh index banayein.'),
    hint: b('CREATE INDEX … ON enrollments (course_id);', 'CREATE INDEX … ON enrollments (course_id);'),
    solution: 'CREATE INDEX idx_enrollments_course ON enrollments (course_id);',
    explanation: b('Foreign keys are good index candidates.', 'Foreign keys index ke liye achay umeedwar hain.'),
    verify: [{ sql: idxCols(['enrollments']) }],
  }),
]

export const m10: Module = {
  id: 10,
  slug: 'indexes-transactions',
  title: b('Indexes and Transactions', 'Indexes aur Transactions'),
  summary: b('Make lookups fast with indexes and read EXPLAIN plans (Seq Scan vs Index Scan); keep data correct with transactions: ACID, BEGIN, COMMIT, ROLLBACK, SAVEPOINT, ROLLBACK TO and RELEASE.', 'Indexes se talash tez karna aur EXPLAIN plans parhna (Seq Scan vs Index Scan); transactions se data durust rakhna: ACID, BEGIN, COMMIT, ROLLBACK, SAVEPOINT, ROLLBACK TO aur RELEASE.'),
  prerequisites: b('Modules 01–08.', 'Modules 01–08.'),
  dataset: 'bank',
  lessons,
  exercises,
  quiz,
}

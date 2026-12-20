import type { T } from '../data/types'
import type { DbErrorInfo, ScriptResult } from './db'
import { lineCol, stripComments } from './splitSql'

export interface Explanation {
  title: T
  what: T
  why: T
  fix: T
  example?: string
}

const m1 = (re: RegExp, s: string) => re.exec(s)?.[1] ?? ''

/**
 * Turns a real PostgreSQL error into a beginner explanation.
 * It only explains what PostgreSQL actually reported — the raw message is always shown next to it.
 */
export function explainError(err: DbErrorInfo, stmt: string): Explanation {
  const msg = err.message
  const s = stripComments(stmt)
  const up = s.toUpperCase()
  const code = err.code ?? ''

  // ---- grouping / aggregates ----
  if (code === '42803' && /must appear in the GROUP BY clause/.test(msg)) {
    const col = m1(/column "([^"]+)"/, msg)
    return {
      title: { en: 'GROUP BY golden rule broken', ur: 'GROUP BY ka golden rule toota hai' },
      what: {
        en: `PostgreSQL says column "${col}" is in your SELECT list (or ORDER BY/HAVING) but it is neither in GROUP BY nor inside an aggregate function.`,
        ur: `PostgreSQL keh raha hai ke column "${col}" aap ki SELECT list (ya ORDER BY/HAVING) mein hai, lekin na woh GROUP BY mein hai aur na kisi aggregate function ke andar.`,
      },
      why: {
        en: `When you group (or use an aggregate like COUNT/SUM), many rows collapse into ONE row per group. A group can have many different values of "${col}", so PostgreSQL cannot choose which one to show. Golden rule: every column in SELECT must either appear in GROUP BY or be wrapped in an aggregate.`,
        ur: `Jab aap group karte hain (ya COUNT/SUM jaisa aggregate lagate hain) to bohat si rows mil kar har group ki SIRF EK row ban jati hain. Ek group mein "${col}" ki kai mukhtalif values ho sakti hain, is liye PostgreSQL faisla nahi kar sakta ke kaunsi dikhaye. Golden rule: SELECT ka har column ya to GROUP BY mein ho ya kisi aggregate ke andar.`,
      },
      fix: {
        en: `Either add ${col} to the GROUP BY clause (if you want one row per ${col}), or wrap it in an aggregate such as MAX(${col}) / COUNT(${col}), or remove it from SELECT.`,
        ur: `Ya to ${col} ko GROUP BY mein add karein (agar har ${col} ki alag row chahiye), ya use MAX(${col}) / COUNT(${col}) jaise aggregate mein rakhein, ya SELECT se hata dein.`,
      },
      example: `SELECT dept_id, COUNT(*)\nFROM students\nGROUP BY dept_id;   -- dept_id is grouped, COUNT(*) is an aggregate`,
    }
  }
  if (code === '42803' && /aggregate functions are not allowed in WHERE/.test(msg)) {
    return {
      title: { en: 'Aggregate used in WHERE — use HAVING', ur: 'WHERE mein aggregate — HAVING use karein' },
      what: {
        en: 'You used an aggregate function (COUNT, SUM, AVG, MIN, MAX) inside WHERE.',
        ur: 'Aap ne WHERE ke andar aggregate function (COUNT, SUM, AVG, MIN, MAX) use kiya hai.',
      },
      why: {
        en: 'WHERE runs BEFORE grouping: it looks at one row at a time, so group totals do not exist yet. Aggregates are calculated after GROUP BY, and groups are filtered with HAVING. Order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.',
        ur: 'WHERE grouping se PEHLE chalta hai: woh ek waqt mein ek row dekhta hai, is liye group ke totals abhi bane hi nahi. Aggregates GROUP BY ke baad calculate hote hain, aur groups ko HAVING se filter kiya jata hai. Tarteeb: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.',
      },
      fix: {
        en: 'Move the aggregate condition to a HAVING clause after GROUP BY. Keep plain row conditions (like city = \'Karachi\') in WHERE.',
        ur: 'Aggregate wali condition ko GROUP BY ke baad HAVING mein le jayein. Simple row conditions (jaise city = \'Karachi\') WHERE mein hi rehne dein.',
      },
      example: `SELECT dept_id, COUNT(*)\nFROM students\nGROUP BY dept_id\nHAVING COUNT(*) > 3;`,
    }
  }
  if (code === '42803' && /aggregate function calls cannot be nested/.test(msg)) {
    return {
      title: { en: 'Nested aggregate', ur: 'Aggregate ke andar aggregate' },
      what: { en: 'You put one aggregate inside another, e.g. MAX(COUNT(*)).', ur: 'Aap ne ek aggregate ke andar doosra aggregate rakha hai, jaise MAX(COUNT(*)).' },
      why: { en: 'PostgreSQL computes one level of aggregation per query level. To aggregate the results of a GROUP BY again you need a subquery.', ur: 'PostgreSQL har query level par sirf ek dafa aggregate karta hai. GROUP BY ke results par dobara aggregate ke liye subquery chahiye.' },
      fix: { en: 'Compute the inner aggregate in a subquery in FROM, then aggregate its column outside.', ur: 'Andar wala aggregate FROM ki subquery mein nikalein, phir bahar us column par aggregate lagayein.' },
      example: `SELECT MAX(total) FROM (\n  SELECT dept_id, COUNT(*) AS total FROM students GROUP BY dept_id\n) AS t;`,
    }
  }
  if (code === '42803') {
    return generic(err, { en: 'Grouping error', ur: 'Grouping ki ghalti' })
  }

  // ---- subqueries ----
  if (code === '21000' && /more than one row returned by a subquery/.test(msg)) {
    return {
      title: { en: 'Subquery returned more than one value', ur: 'Subquery ne ek se zyada value di' },
      what: {
        en: 'A subquery used as a single value (after =, <, >, or inside SELECT) returned several rows.',
        ur: 'Jo subquery ek single value ki jagah use hui (=, <, > ke baad ya SELECT ke andar) us ne kai rows return kar di.',
      },
      why: {
        en: 'Operators like = compare against ONE value (a scalar subquery). If the inner query can return many rows, PostgreSQL does not know which one to compare with.',
        ur: '= jaise operators sirf EK value se compare karte hain (scalar subquery). Agar andar wali query kai rows de sakti ho to PostgreSQL ko nahi pata kis se compare kare.',
      },
      fix: {
        en: 'Use IN (or = ANY) when the subquery can return many rows, or make it return exactly one value (aggregate like MAX/AVG, or a WHERE on a unique key).',
        ur: 'Jab subquery kai rows de sakti ho to IN (ya = ANY) use karein, ya use sirf ek value dene wala banayein (MAX/AVG jaisa aggregate, ya unique key par WHERE).',
      },
      example: `SELECT * FROM students\nWHERE dept_id IN (SELECT dept_id FROM departments WHERE building = 'Block C');`,
    }
  }
  if (code === '42601' && /subquery in FROM must have an alias/.test(msg)) {
    return {
      title: { en: 'Subquery in FROM needs an alias', ur: 'FROM wali subquery ko alias chahiye' },
      what: { en: 'A subquery used as a table (derived table) has no name.', ur: 'Jo subquery table ki tarah use hui (derived table) us ka koi naam nahi.' },
      why: { en: 'Every table in FROM must have a name so its columns can be referenced. (PostgreSQL 16+ relaxed this, but most lab versions and exams still require it.)', ur: 'FROM mein har table ka naam hona chahiye taake us ke columns refer ho sakein.' },
      fix: { en: 'Add AS name after the closing parenthesis.', ur: 'Closing bracket ke baad AS naam likhein.' },
      example: `SELECT * FROM (SELECT city, COUNT(*) AS n FROM students GROUP BY city) AS t;`,
    }
  }
  if (code === '42601' && /subquery must return only one column/.test(msg)) {
    return {
      title: { en: 'Subquery returns more than one column', ur: 'Subquery ek se zyada column de rahi hai' },
      what: { en: 'A subquery used with =, IN or in SELECT returned several columns.', ur: 'Jo subquery =, IN ya SELECT mein use hui us ne kai columns diye.' },
      why: { en: 'IN / = compare one value with a list of single values, so the inner SELECT must list exactly one column.', ur: 'IN / = ek value ko single values ki list se compare karte hain, is liye andar wale SELECT mein sirf ek column hona chahiye.' },
      fix: { en: 'Keep only the one column you are comparing in the inner SELECT.', ur: 'Andar wale SELECT mein sirf woh ek column rakhein jis se compare kar rahe hain.' },
    }
  }

  // ---- names ----
  if (code === '42703') {
    const col = m1(/column "?([^"\s]+)"? does not exist/, msg)
    const hint = err.hint ? { en: ` PostgreSQL hint: ${err.hint}`, ur: ` PostgreSQL ka hint: ${err.hint}` } : { en: '', ur: '' }
    const quoted = /"[^"]+"/.test(s) && /'/.test(s) === false
    return {
      title: { en: 'Column does not exist', ur: 'Column mojood nahi' },
      what: { en: `PostgreSQL cannot find a column named ${col}.${hint.en}`, ur: `PostgreSQL ko ${col} naam ka column nahi mila.${hint.ur}` },
      why: {
        en: 'Common causes: a typo; using a column from a table that is not in FROM/JOIN; using a SELECT alias inside WHERE (WHERE runs before SELECT, so the alias does not exist yet); or writing text in "double quotes" — in SQL double quotes mean a column NAME, single quotes mean a text VALUE.' + (quoted ? ' Your query contains double quotes.' : ''),
        ur: 'Aam wajah: spelling ki ghalti; aise table ka column jo FROM/JOIN mein nahi; WHERE mein SELECT ka alias use karna (WHERE, SELECT se pehle chalta hai is liye alias abhi bana hi nahi); ya text ko "double quotes" mein likhna — SQL mein double quotes column ka NAAM hote hain, single quotes text ki VALUE.' + (quoted ? ' Aap ki query mein double quotes hain.' : ''),
      },
      fix: {
        en: 'Check the column name in the Schema Explorer, make sure its table is in FROM/JOIN (with the right alias), repeat the expression instead of the alias in WHERE, and use single quotes for text: WHERE city = \'Karachi\'.',
        ur: 'Schema Explorer mein column ka naam check karein, us ka table FROM/JOIN mein ho (sahi alias ke saath), WHERE mein alias ki jagah poora expression likhein, aur text ke liye single quotes: WHERE city = \'Karachi\'.',
      },
    }
  }
  if (code === '42P01') {
    const t = m1(/relation "([^"]+)" does not exist/, msg)
    const missingFrom = /missing FROM-clause entry for table "([^"]+)"/.exec(msg)
    if (missingFrom) {
      return {
        title: { en: 'Alias/table not in FROM', ur: 'Alias/table FROM mein nahi' },
        what: { en: `You referenced "${missingFrom[1]}.something" but "${missingFrom[1]}" is not a table or alias in FROM/JOIN.`, ur: `Aap ne "${missingFrom[1]}.kuch" likha lekin "${missingFrom[1]}" FROM/JOIN mein koi table ya alias nahi.` },
        why: { en: 'Once you give a table an alias (FROM students s), you must use that alias. Prefixes must match a table that is actually part of the query.', ur: 'Jab table ko alias de diya (FROM students s) to wohi alias use karna hoga. Prefix usi table ka hona chahiye jo query mein shamil ho.' },
        fix: { en: 'Add the missing table with a JOIN, or correct the alias prefix.', ur: 'Missing table ko JOIN se add karein, ya alias prefix theek karein.' },
      }
    }
    return {
      title: { en: 'Table does not exist', ur: 'Table mojood nahi' },
      what: { en: `There is no table or view named "${t}" in this database.`, ur: `Is database mein "${t}" naam ka koi table ya view nahi.` },
      why: { en: 'It may be misspelled, it may belong to a different dataset, it may have been dropped, or it was created in a transaction that was rolled back. Unquoted names are folded to lower case.', ur: 'Ho sakta hai spelling ghalat ho, table kisi aur dataset ka ho, drop ho chuka ho, ya kisi aisi transaction mein bana ho jo rollback ho gayi. Bina quotes ke naam lower case ho jate hain.' },
      fix: { en: 'Check the table list in the Schema Explorer and the selected dataset. Use Reset database if you dropped it by mistake.', ur: 'Schema Explorer mein tables ki list aur selected dataset check karein. Ghalti se drop kiya ho to Reset database karein.' },
    }
  }
  if (code === '42702') {
    const col = m1(/column reference "([^"]+)" is ambiguous/, msg)
    return {
      title: { en: 'Ambiguous column', ur: 'Column ka naam mubham (ambiguous) hai' },
      what: { en: `Column "${col}" exists in more than one table of your query.`, ur: `Column "${col}" aap ki query ke ek se zyada tables mein mojood hai.` },
      why: { en: 'After a JOIN, PostgreSQL sees all columns of all joined tables. If two tables both have dept_id, it cannot guess which one you mean.', ur: 'JOIN ke baad PostgreSQL ko sab tables ke columns nazar aate hain. Agar do tables mein dept_id ho to woh andaza nahi laga sakta ke aap kaunsa chahte hain.' },
      fix: { en: `Prefix it with the table alias, e.g. s.${col} or d.${col}.`, ur: `Table alias ke saath likhein, jaise s.${col} ya d.${col}.` },
    }
  }
  if (code === '42883') {
    const fn = m1(/function ([^\s]+) does not exist/, msg) || m1(/operator does not exist: ([^\n]+)/, msg)
    return {
      title: { en: 'Function/operator not found for these types', ur: 'In types ke liye function/operator nahi mila' },
      what: { en: `PostgreSQL has no ${fn} that accepts the data types you passed.`, ur: `PostgreSQL ke paas aisa ${fn} nahi jo aap ki di hui data types le sake.` },
      why: {
        en: 'Either the function name is wrong (e.g. Oracle NVL — PostgreSQL uses COALESCE; ROUND(x, n) needs a NUMERIC, not double precision), or you compared incompatible types (e.g. text with a number).',
        ur: 'Ya function ka naam ghalat hai (jaise Oracle ka NVL — PostgreSQL mein COALESCE hai; ROUND(x, n) ko NUMERIC chahiye, double precision nahi), ya aap ne aisi types compare ki jo match nahi karti (jaise text aur number).',
      },
      fix: { en: 'Use the PostgreSQL function name, or cast the value: ROUND(AVG(x)::numeric, 2), col::text, \'5\'::int.', ur: 'PostgreSQL wala function naam use karein, ya value cast karein: ROUND(AVG(x)::numeric, 2), col::text, \'5\'::int.' },
    }
  }

  // ---- syntax ----
  if (code === '42601') {
    const near = m1(/at or near "([^"]*)"/, msg)
    const oracle = /\(\+\)|VARCHAR2|NUMBER\s*\(|\bNVL\s*\(|\bROWNUM\b|SYSDATE|\bMINUS\b/i.test(s)
    const endOfInput = /at end of input/.test(msg)
    return {
      title: { en: 'Syntax error', ur: 'Syntax ki ghalti' },
      what: {
        en: endOfInput ? 'The statement ended before PostgreSQL expected it to — something is missing at the end (a closing bracket, a value, a keyword).' : `PostgreSQL could not understand the query at or just before "${near}". The marked position shows where it gave up.`,
        ur: endOfInput ? 'Statement PostgreSQL ki tawaqqo se pehle khatam ho gaya — aakhir mein kuch missing hai (closing bracket, koi value, koi keyword).' : `PostgreSQL ko query "${near}" par ya us se zara pehle samajh nahi aayi. Nishaan wali jagah dikhati hai ke woh kahan ruka.`,
      },
      why: {
        en: 'Typical causes: misspelled keyword (SELCT, FORM), missing comma between columns, extra comma before FROM, clauses in the wrong order (WHERE must come before GROUP BY, ORDER BY near the end), unclosed quote or bracket, or a reserved word used as a name.' + (oracle ? ' Your query also contains Oracle-only syntax ((+), VARCHAR2, NUMBER, NVL, ROWNUM, SYSDATE, MINUS) — PostgreSQL uses LEFT JOIN, VARCHAR, NUMERIC, COALESCE, LIMIT, CURRENT_DATE and EXCEPT.' : ''),
        ur: 'Aam wajah: keyword ki spelling ghalat (SELCT, FORM), columns ke beech comma missing, FROM se pehle faltu comma, clauses ki tarteeb ghalat (WHERE, GROUP BY se pehle; ORDER BY aakhir mein), quote ya bracket band nahi, ya reserved word ko naam ki tarah use kiya.' + (oracle ? ' Aap ki query mein Oracle wala syntax bhi hai ((+), VARCHAR2, NUMBER, NVL, ROWNUM, SYSDATE, MINUS) — PostgreSQL mein LEFT JOIN, VARCHAR, NUMERIC, COALESCE, LIMIT, CURRENT_DATE aur EXCEPT use hote hain.' : ''),
      },
      fix: {
        en: 'Look at the marked spot and the word just before it. Check commas, brackets, quotes and the clause order: SELECT … FROM … JOIN … ON … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT.',
        ur: 'Nishaan wali jagah aur us se pehle wala lafz dekhein. Commas, brackets, quotes aur clauses ki tarteeb check karein: SELECT … FROM … JOIN … ON … WHERE … GROUP BY … HAVING … ORDER BY … LIMIT.',
      },
    }
  }

  // ---- constraints ----
  if (code === '23505') {
    return {
      title: { en: 'UNIQUE / PRIMARY KEY violated', ur: 'UNIQUE / PRIMARY KEY ki khilaf warzi' },
      what: { en: `${err.detail ?? 'A value you inserted/updated already exists.'} (constraint: ${m1(/constraint "([^"]+)"/, msg)})`, ur: `${err.detail ?? 'Jo value aap ne insert/update ki woh pehle se mojood hai.'} (constraint: ${m1(/constraint "([^"]+)"/, msg)})` },
      why: { en: 'A PRIMARY KEY or UNIQUE column cannot contain the same value twice. This is how the database guarantees every row can be identified (entity integrity).', ur: 'PRIMARY KEY ya UNIQUE column mein ek hi value do dafa nahi aa sakti. Isi tarah database yaqeeni banata hai ke har row pehchani ja sake (entity integrity).' },
      fix: { en: 'Use a different key value, or UPDATE the existing row instead of inserting a new one.', ur: 'Doosri key value use karein, ya nayi row insert karne ke bajaye mojooda row ko UPDATE karein.' },
    }
  }
  if (code === '23503' || code === '23001') {
    const isDelete = code === '23001' || /update or delete on table/.test(msg)
    return {
      title: { en: 'FOREIGN KEY violated', ur: 'FOREIGN KEY ki khilaf warzi' },
      what: { en: `${msg}. ${err.detail ?? ''}`, ur: `${msg}. ${err.detail ?? ''}` },
      why: isDelete
        ? { en: 'You tried to delete (or change the key of) a parent row that child rows still point to. The foreign key uses ON DELETE RESTRICT (error 23001) or NO ACTION (error 23503, the default), so PostgreSQL blocks it to avoid orphan rows (referential integrity).', ur: 'Aap ne aisi parent row delete (ya us ki key change) karne ki koshish ki jis ko child rows abhi bhi point kar rahi hain. Foreign key ON DELETE RESTRICT (error 23001) ya NO ACTION (error 23503, default) hai, is liye PostgreSQL orphan rows se bachne ke liye rok deta hai (referential integrity).' }
        : { en: 'You inserted/updated a child row whose foreign key value does not exist in the parent table. A foreign key may only contain values that exist in the referenced primary key (or NULL).', ur: 'Aap ne aisi child row insert/update ki jis ki foreign key value parent table mein mojood hi nahi. Foreign key mein sirf wohi values ho sakti hain jo referenced primary key mein hon (ya NULL).' },
      fix: isDelete
        ? { en: 'Delete or re-assign the child rows first, or define the foreign key with ON DELETE CASCADE / SET NULL if that is the business rule.', ur: 'Pehle child rows delete ya re-assign karein, ya agar business rule yahi ho to foreign key ON DELETE CASCADE / SET NULL ke saath banayein.' }
        : { en: 'Insert the parent row first, or use a value that exists in the parent table (check it with SELECT).', ur: 'Pehle parent row insert karein, ya aisi value use karein jo parent table mein ho (SELECT se check karein).' },
    }
  }
  if (code === '23502') {
    const col = m1(/column "([^"]+)"/, msg)
    return {
      title: { en: 'NOT NULL violated', ur: 'NOT NULL ki khilaf warzi' },
      what: { en: `Column "${col}" received NULL (or no value) but it is declared NOT NULL.`, ur: `Column "${col}" ko NULL (ya koi value nahi) mili, lekin woh NOT NULL hai.` },
      why: { en: 'NOT NULL means the value is mandatory. If you leave a column out of INSERT and it has no DEFAULT, it becomes NULL — which is rejected.', ur: 'NOT NULL ka matlab hai value lazmi hai. Agar INSERT mein column chhor dein aur us ka DEFAULT na ho to woh NULL ho jata hai — jo reject ho jata hai.' },
      fix: { en: `Provide a value for ${col}, list the columns explicitly in INSERT, or give the column a DEFAULT.`, ur: `${col} ki value dein, INSERT mein columns ke naam saaf likhein, ya column ka DEFAULT rakhein.` },
    }
  }
  if (code === '23514') {
    return {
      title: { en: 'CHECK constraint violated', ur: 'CHECK constraint ki khilaf warzi' },
      what: { en: `${msg}. ${err.detail ?? ''}`, ur: `${msg}. ${err.detail ?? ''}` },
      why: { en: 'A CHECK constraint is a rule every row must satisfy (e.g. balance >= 0, cgpa BETWEEN 0 AND 4). The new value breaks that rule, so the whole statement is rejected and nothing changes (domain integrity).', ur: 'CHECK constraint ek rule hai jo har row ko poora karna hota hai (jaise balance >= 0, cgpa BETWEEN 0 AND 4). Nayi value ne woh rule toda, is liye poora statement reject hua aur kuch nahi badla (domain integrity).' },
      fix: { en: 'Look up the constraint definition in the Schema Explorer and use a value that satisfies it.', ur: 'Schema Explorer mein constraint ki definition dekhein aur aisi value use karein jo us rule ko poora kare.' },
    }
  }
  if (code === '44000') {
    return {
      title: { en: 'WITH CHECK OPTION violated', ur: 'WITH CHECK OPTION ki khilaf warzi' },
      what: { en: `${msg}. ${err.detail ?? ''}`, ur: `${msg}. ${err.detail ?? ''}` },
      why: { en: 'The view was created WITH CHECK OPTION, so any row inserted or updated through the view must still satisfy the view\'s WHERE condition. Your row would "disappear" from the view, so PostgreSQL refuses it. (CASCADED also checks the conditions of underlying views; LOCAL checks only this view\'s own condition.)', ur: 'View WITH CHECK OPTION ke saath bana hai, is liye view ke zariye insert/update hone wali har row ko view ki WHERE condition poori karni hogi. Aap ki row view se "gaib" ho jati, is liye PostgreSQL ne mana kar diya. (CASCADED neeche wale views ki conditions bhi check karta hai; LOCAL sirf isi view ki apni condition.)' },
      fix: { en: 'Insert/update values that satisfy the view condition, or modify the base table directly if this row really should exist.', ur: 'Aisi values insert/update karein jo view ki condition poori karein, ya agar row waqai honi chahiye to base table mein seedha change karein.' },
    }
  }

  // ---- data / types ----
  if (code === '22P02' || code === '22007' || code === '22008') {
    return {
      title: { en: 'Invalid value for this data type', ur: 'Is data type ke liye ghalat value' },
      what: { en: msg, ur: msg },
      why: { en: 'The value cannot be converted to the column\'s type — e.g. text where a number is expected, or a date not in YYYY-MM-DD form. Remember: numbers are written without quotes, text and dates with single quotes.', ur: 'Value column ki type mein convert nahi ho saki — jaise number ki jagah text, ya date YYYY-MM-DD form mein nahi. Yaad rakhein: numbers bina quotes ke, text aur dates single quotes mein.' },
      fix: { en: 'Fix the literal: 3.5 (number), \'Karachi\' (text), \'2026-12-21\' (date).', ur: 'Value theek karein: 3.5 (number), \'Karachi\' (text), \'2026-12-21\' (date).' },
    }
  }
  if (code === '22001') {
    return {
      title: { en: 'Value too long', ur: 'Value bohat lambi hai' },
      what: { en: msg, ur: msg },
      why: { en: 'VARCHAR(n) / CHAR(n) store at most n characters. Longer text is rejected rather than silently cut.', ur: 'VARCHAR(n) / CHAR(n) zyada se zyada n characters rakhte hain. Lamba text chupke se kaata nahi jata balke reject hota hai.' },
      fix: { en: 'Shorten the value or increase the column size with ALTER TABLE … ALTER COLUMN … TYPE VARCHAR(bigger).', ur: 'Value chhoti karein ya ALTER TABLE … ALTER COLUMN … TYPE VARCHAR(bara) se column bara karein.' },
    }
  }
  if (code === '22003') {
    return {
      title: { en: 'Number out of range', ur: 'Number had se bahar' },
      what: { en: msg, ur: msg },
      why: { en: 'NUMERIC(p,s) allows p digits in total with s after the decimal point, so NUMERIC(3,2) can store at most 9.99.', ur: 'NUMERIC(p,s) mein kul p digits hote hain jin mein s decimal ke baad, is liye NUMERIC(3,2) zyada se zyada 9.99 rakh sakta hai.' },
      fix: { en: 'Use a smaller value or a wider NUMERIC precision.', ur: 'Chhoti value use karein ya NUMERIC ki precision barhayein.' },
    }
  }
  if (code === '22012') {
    return {
      title: { en: 'Division by zero', ur: 'Zero se taqseem' },
      what: { en: msg, ur: msg },
      why: { en: 'Some row has 0 in the divisor.', ur: 'Kisi row mein divisor 0 hai.' },
      fix: { en: 'Use NULLIF(divisor, 0) so the result becomes NULL instead of an error.', ur: 'NULLIF(divisor, 0) use karein taake error ki jagah result NULL ho jaye.' },
    }
  }
  if (code === '42804') {
    return {
      title: { en: 'Data type mismatch', ur: 'Data type match nahi' },
      what: { en: msg, ur: msg },
      why: { en: 'An expression has a different type from what is required (e.g. a WHERE condition that is not boolean, or a column of one type receiving another).', ur: 'Expression ki type woh nahi jo chahiye (jaise WHERE condition jo boolean nahi, ya ek type ke column mein doosri type).' },
      fix: { en: 'Check the column types and add an explicit cast (::type) if needed.', ur: 'Column types check karein aur zaroorat ho to cast (::type) lagayein.' },
    }
  }

  // ---- DDL / objects ----
  if (code === '42P07') {
    return {
      title: { en: 'Object already exists', ur: 'Object pehle se mojood hai' },
      what: { en: msg, ur: msg },
      why: { en: 'A table/view/index with this name already exists in the database (maybe you ran CREATE twice).', ur: 'Is naam ka table/view/index pehle se database mein hai (shayad CREATE do dafa chala diya).' },
      fix: { en: 'Use a different name, DROP the old one first, use CREATE TABLE IF NOT EXISTS, or CREATE OR REPLACE VIEW for views. Reset database restores the original state.', ur: 'Doosra naam use karein, pehle purana DROP karein, CREATE TABLE IF NOT EXISTS use karein, ya views ke liye CREATE OR REPLACE VIEW. Reset database original halat wapas laata hai.' },
    }
  }
  if (code === '2BP01') {
    return {
      title: { en: 'Other objects depend on this', ur: 'Doosre objects is par depend karte hain' },
      what: { en: `${msg}. ${err.detail ?? ''}`, ur: `${msg}. ${err.detail ?? ''}` },
      why: { en: 'A view or a foreign key of another table refers to the object you are dropping. PostgreSQL refuses so nothing is left broken.', ur: 'Koi view ya kisi doosre table ki foreign key is object ko refer kar rahi hai. PostgreSQL mana karta hai taake kuch toota hua na reh jaye.' },
      fix: { en: 'Drop the dependent objects first, or add CASCADE (DROP TABLE x CASCADE) — but CASCADE also drops those views/constraints.', ur: 'Pehle dependent objects drop karein, ya CASCADE lagayein (DROP TABLE x CASCADE) — lekin CASCADE un views/constraints ko bhi khatam kar deta hai.' },
    }
  }
  if (code === '42P16' || code === '42809' || code === '55000' || (code === '0A000' && /view/i.test(msg))) {
    return {
      title: { en: 'This view cannot be changed that way', ur: 'Yeh view is tarah change nahi ho sakta' },
      what: { en: `${msg}${err.detail ? '. ' + err.detail : ''}${err.hint ? '. Hint: ' + err.hint : ''}`, ur: `${msg}${err.detail ? '. ' + err.detail : ''}${err.hint ? '. Hint: ' + err.hint : ''}` },
      why: { en: 'Only simple views (one base table, no GROUP BY, DISTINCT, aggregates, LIMIT, UNION…) are automatically updatable. Also, CREATE OR REPLACE VIEW can add columns at the end but cannot remove/rename existing columns or change their types.', ur: 'Sirf simple views (ek base table, koi GROUP BY, DISTINCT, aggregate, LIMIT, UNION nahi…) khud ba khud updatable hote hain. Aur CREATE OR REPLACE VIEW aakhir mein columns add kar sakta hai lekin mojooda columns hata/rename nahi kar sakta, na un ki type badal sakta hai.' },
      fix: { en: 'Change the base table directly, or DROP VIEW and CREATE VIEW again with the new definition.', ur: 'Base table ko seedha change karein, ya DROP VIEW karke naye definition ke saath dobara CREATE VIEW karein.' },
    }
  }

  // ---- transactions ----
  if (code === '25P02') {
    return {
      title: { en: 'Transaction is in an aborted state', ur: 'Transaction aborted halat mein hai' },
      what: { en: 'An earlier statement inside this transaction failed, so PostgreSQL ignores every command until the transaction ends.', ur: 'Is transaction ke andar pehle ek statement fail hua tha, is liye PostgreSQL transaction khatam hone tak har command ignore karega.' },
      why: { en: 'Atomicity: a transaction is all-or-nothing. After an error, the only valid next steps are ROLLBACK (or ROLLBACK TO SAVEPOINT if you created one before the error).', ur: 'Atomicity: transaction ya poori hogi ya bilkul nahi. Error ke baad sirf ROLLBACK (ya agar error se pehle savepoint banaya tha to ROLLBACK TO SAVEPOINT) chal sakta hai.' },
      fix: { en: 'Run ROLLBACK; (or ROLLBACK TO SAVEPOINT name;) and then try again.', ur: 'ROLLBACK; (ya ROLLBACK TO SAVEPOINT naam;) chalayein aur phir dobara koshish karein.' },
    }
  }
  if (code === '3B001') {
    return {
      title: { en: 'Savepoint does not exist', ur: 'Savepoint mojood nahi' },
      what: { en: msg, ur: msg },
      why: { en: 'Savepoints only exist inside the current transaction (after BEGIN). They disappear on COMMIT/ROLLBACK, after RELEASE, or if the name is misspelled.', ur: 'Savepoints sirf mojooda transaction (BEGIN ke baad) ke andar hote hain. COMMIT/ROLLBACK ya RELEASE ke baad khatam ho jate hain, ya naam ghalat likha hai.' },
      fix: { en: 'Start with BEGIN; then SAVEPOINT name; and use the same name in ROLLBACK TO SAVEPOINT name;', ur: 'Pehle BEGIN; phir SAVEPOINT naam; aur ROLLBACK TO SAVEPOINT naam; mein wohi naam likhein.' },
    }
  }
  if (code === '25001' || code === '25P01') {
    return {
      title: { en: 'Transaction command in the wrong place', ur: 'Transaction command ghalat jagah' },
      what: { en: msg, ur: msg },
      why: { en: 'SAVEPOINT / ROLLBACK TO / RELEASE only work inside a transaction block started with BEGIN.', ur: 'SAVEPOINT / ROLLBACK TO / RELEASE sirf BEGIN se shuru hone wale transaction block ke andar kaam karte hain.' },
      fix: { en: 'Run BEGIN; first.', ur: 'Pehle BEGIN; chalayein.' },
    }
  }
  if (code === '42P10' || code === '42P18') return generic(err, { en: 'Query structure error', ur: 'Query ke dhanche ki ghalti' })
  void up
  return generic(err, { en: 'PostgreSQL error', ur: 'PostgreSQL error' })
}

function generic(err: DbErrorInfo, title: T): Explanation {
  return {
    title,
    what: { en: err.message + (err.detail ? '. ' + err.detail : ''), ur: err.message + (err.detail ? '. ' + err.detail : '') },
    why: { en: err.hint ? `PostgreSQL hint: ${err.hint}` : 'Read the message carefully: it names the object or value that caused the problem.', ur: err.hint ? `PostgreSQL ka hint: ${err.hint}` : 'Message ghaur se parhein: is mein us object ya value ka naam hota hai jis se masla hua.' },
    fix: { en: 'Fix the part named in the message and run again. Check the Quick Reference for the correct syntax.', ur: 'Message mein bataya gaya hissa theek karke dobara chalayein. Sahi syntax ke liye Quick Reference dekhein.' },
  }
}

/** Shows the line where PostgreSQL reported the error with a caret under the position. */
export function errorLocation(fullSql: string, err: DbErrorInfo): { line: number; col: number; lineText: string } | undefined {
  if (err.position == null) return undefined
  const { line, col } = lineCol(fullSql, err.position)
  const lineText = fullSql.split('\n')[line - 1] ?? ''
  return { line, col, lineText }
}

/** Educational notes for queries that ran successfully but show a common pitfall. Purely advisory; never claims an error. */
export function insights(script: ScriptResult): T[] {
  const out: T[] = []
  for (const r of script.results) {
    if (!r.ok) continue
    const s = stripComments(r.stmt)
    const up = s.toUpperCase().replace(/\s+/g, ' ')
    if (/(=|<>|!=)\s*NULL\b/i.test(s)) {
      out.push({
        en: 'You compared with "= NULL" / "<> NULL". In SQL, comparing anything with NULL gives UNKNOWN (never TRUE), so such a condition matches no rows. Use IS NULL / IS NOT NULL.',
        ur: 'Aap ne "= NULL" / "<> NULL" se compare kiya. SQL mein NULL se koi bhi comparison UNKNOWN deta hai (kabhi TRUE nahi), is liye aisi condition kisi row se match nahi karti. IS NULL / IS NOT NULL use karein.',
      })
    }
    if (/NOT IN\s*\(\s*SELECT/i.test(s) && r.fields.length > 0 && r.rows.length === 0) {
      out.push({
        en: 'Your NOT IN (subquery) returned no rows. If the subquery returns even one NULL, "x NOT IN (…)" can never be TRUE, so the result is empty. Add WHERE col IS NOT NULL inside the subquery, or use NOT EXISTS.',
        ur: 'Aap ki NOT IN (subquery) ne koi row nahi di. Agar subquery ek bhi NULL de to "x NOT IN (…)" kabhi TRUE nahi ho sakta, is liye result khali aata hai. Subquery ke andar WHERE col IS NOT NULL lagayein, ya NOT EXISTS use karein.',
      })
    }
    if (/\bJOIN\b/.test(up) && r.rows.length > 1 && !/\bDISTINCT\b|\bGROUP BY\b/.test(up)) {
      const keys = r.rows.map((x) => JSON.stringify(x))
      const dupes = keys.length - new Set(keys).size
      if (dupes > 0) {
        out.push({
          en: `${dupes} row(s) in this result are exact duplicates. This usually happens in a JOIN when one row matches several rows on the other side (one-to-many), or when you select only some columns of those matches. It is not an error — check whether you need DISTINCT, GROUP BY or an extra join condition.`,
          ur: `Is result ki ${dupes} row(s) bilkul duplicate hain. Yeh aksar JOIN mein hota hai jab ek row doosri taraf ki kai rows se match kare (one-to-many), ya jab aap un matches ke sirf kuch columns select karein. Yeh error nahi — dekhein ke DISTINCT, GROUP BY ya ek aur join condition ki zaroorat to nahi.`,
        })
      }
    }
    if (/\bFROM\s+\w+(\s+\w+)?\s*,\s*\w+/i.test(s) && !/\bWHERE\b/i.test(s) && r.fields.length > 0) {
      out.push({
        en: 'You listed several tables separated by commas without a WHERE join condition. That produces a CROSS JOIN (every row × every row). Use JOIN … ON … to match related rows.',
        ur: 'Aap ne kai tables commas se likhe lekin WHERE mein join condition nahi di. Is se CROSS JOIN banta hai (har row × har row). Related rows milane ke liye JOIN … ON … use karein.',
      })
    }
    if (/^(UPDATE|DELETE)\b/.test(up.trim()) && !/\bWHERE\b/.test(up)) {
      out.push({
        en: `${r.command ?? 'This statement'} had no WHERE clause, so it affected EVERY row (${r.affectedRows ?? 0}). In the lab you can press "Reset database" to undo; on a real server this would be permanent after COMMIT.`,
        ur: `${r.command ?? 'Is statement'} mein WHERE nahi tha, is liye is ne HAR row ko badal diya (${r.affectedRows ?? 0}). Lab mein "Reset database" se wapas la sakte hain; asli server par COMMIT ke baad yeh hamesha ke liye hota.`,
      })
    }
    if (/\bLIMIT\b/.test(up) && !/\bORDER BY\b/.test(up) && r.fields.length > 0) {
      out.push({
        en: 'LIMIT without ORDER BY returns an arbitrary set of rows — the "first" rows are not guaranteed. Add ORDER BY to decide which rows come first.',
        ur: 'ORDER BY ke baghair LIMIT koi bhi rows de sakta hai — "pehli" rows ki koi guarantee nahi. Kaunsi rows pehle aayein, yeh ORDER BY se tay karein.',
      })
    }
  }
  return out
}

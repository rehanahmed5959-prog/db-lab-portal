# Development checklist

Legend: ✅ built and tested · 🟡 built, only partly tested · ⛔ not possible / not done.
"Tested" means checked by `npm run validate` (content on real PostgreSQL), by `npm run test:ui` (browser), or by
looking at the screen in a browser, as stated.

## Engine and grading
- ✅ Real PostgreSQL 17 (PGlite) in the browser; results and errors come from the engine (validate + UI test)
- ✅ Isolated, resettable databases: template per dataset, cloned for the Lab, examples, grading and exams (UI test: DELETE, then reset restores 39 rows)
- ✅ Result-based grading that accepts equivalent queries (UI test: a NOT EXISTS answer is accepted)
- ✅ DDL/DML grading by inspecting final state and probing constraints; probes are rolled back (validate: every state-checked DDL/DML task passes with the model answer and fails when nothing is run)
- ✅ Uncommitted transactions in a submission are reported instead of passing
- ✅ Student queries are never rewritten; errors are shown as PostgreSQL reports them, with what / why / where / fix

## Content (all 10 syllabus modules)
- ✅ 39 lessons, 116 practice exercises (levels 1–5, six formats), 65 assessment questions, 20 exam-only questions, 49 reference cards
- ✅ Every exercise solution passes the grader; every broken starter fails (validate)
- ✅ Every worked example and mistake block was run, and each explanation compared with the real output (validate output reviewed by hand)
- ✅ Ordered exercises checked for ties in their sort keys (one tie found and fixed: x4-1)
- ✅ Roman Urdu for every lesson text, note, exercise, option and quiz question (validate reports missing translations: none)
- ✅ Instructor material marked separately: Oracle `(+)` outer join (EMPMAIN example) and the ch. 10 lost-update / ACID slides
- ⛔ The course zip contained no SQL lab handouts or past papers, so exercises follow the syllabus you listed plus the instructor examples that exist

## Sections
- ✅ Dashboard, Learn, Lesson checks completing lessons, SQL Lab, Playground ER diagrams, Practice, Exam (start → submit → results), Reference search, language and theme switch, progress after reload, mobile layout (UI test, 19/19)
- ✅ Exam "Database schema" panel on every question: tables to use, columns, types, PK/FK, NOT NULL/UNIQUE/CHECK, ON DELETE, foreign-key relationships, tables to be created, other tables on request; collapsible; English and Roman Urdu; phone layout (`npm run test:exam-schema`: a random 14-question exam plus a fixed set covering SELECT, GROUP BY, JOINs, subqueries, CREATE TABLE and multiple choice, compared column by column with the real exam database)
- ✅ Every question's table list exists in its database and covers every table its model answer uses (`npm run validate`)
- 🟡 Exam timer auto-submit at zero: implemented, not waited out in a test
- 🟡 Saved queries, Format, Copy, Run selection, mark-for-review, Revision page: implemented, checked by eye, not covered by the automated test
- ⛔ Concurrent transactions / locking cannot be demonstrated (single in-browser session); explained with a timeline instead

## Build and deploy
- ✅ `npm run build` passes type-checking; output fits Cloudflare Pages Free limits (docs/AUDIT.md)
- ✅ SPA fallback (`_redirects`) and asset caching (`_headers`)
- ⛔ Not deployed from here: deploying needs your Cloudflare login (see README)

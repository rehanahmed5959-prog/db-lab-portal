# DB Lab Final — PostgreSQL exam preparation portal

An interactive study portal for the Database Systems lab final (CS-202, PostgreSQL). Every query runs on a
**real PostgreSQL 17 engine** compiled to WebAssembly ([PGlite](https://pglite.dev)) inside the student's
browser. There is no server, no database account and no API: nothing a student types ever leaves their device.

## What is inside

| Section | What it does |
|---|---|
| Dashboard | Evidence-based progress, exam countdown, suggested next step, recent mistakes, Continue button |
| Learn | 10 modules / 39 lessons: concept → visual → syntax → worked examples run on real PostgreSQL → understanding checks |
| SQL Laboratory | CodeMirror editor (line numbers, highlighting, Ctrl/⌘+Enter), run / run selection / format / copy / save / clear, reset DB, timing, results, schema explorer, sample queries, quick reference, explained errors |
| Database Playground | 4 datasets (University, Store, Company, Bank) with ER diagrams, keys, relationships and data previews |
| Practice Arena | 116 exercises (write, fix, complete, predict, explain, build), 5 difficulty levels, graded by comparing **results**, not text |
| Exam Simulator | Configurable mock exam with timer, navigation, mark-for-review, auto-submit, solutions and topic analysis after submission (20 exam-only questions + the practice pool) |
| Quick Reference | Searchable syntax cards, also available inside the Lab |
| Revision | Weak modules, failed exercises to retry, repeated mistakes, past mock exams |

English / Roman Urdu switch for all UI and course content. Light and dark themes (the SQL editor is always dark).

## Run locally

```bash
npm install
```

```bash
npm run dev
```

## Checks

```bash
npm run build          # type-check + production build into dist/
```

```bash
npm run validate       # runs every exercise solution, example and mistake block on real PostgreSQL
```

```bash
npx vite preview --port 4173   # then, in a second terminal:
```

```bash
npm run test:ui            # browser smoke test (Playwright + Chromium must be available)
npm run test:exam-schema   # exam schema panel acceptance test (needs the preview server too)
```

## Deploy to Cloudflare Pages (free)

The build output is a fully static site (`dist/`). `public/_redirects` sends every route to `index.html`
(single-page app) and `public/_headers` caches the hashed assets.

**Option A — direct upload with Wrangler**

```bash
npm run build
```

```bash
npx wrangler login
```

```bash
npx wrangler pages deploy dist --project-name db-lab-portal
```

**Option B — Git integration:** push this folder to a GitHub repository, then in the Cloudflare dashboard choose
Workers & Pages → Create → Pages → Connect to Git, and set *Build command* `npm run build`,
*Build output directory* `dist`. Every push then rebuilds the site (500 builds/month on the Free plan).

See [docs/AUDIT.md](docs/AUDIT.md) for the cost and dependency audit and [docs/CHECKLIST.md](docs/CHECKLIST.md)
for what was built and how it was tested.

## Engine notes and limitations

- The engine is PostgreSQL 17 (PGlite 0.6.3), single-user, in the browser. Behaviour and error codes are real
  PostgreSQL, but **two concurrent sessions cannot be simulated**, so locking / lost-update scenarios are explained
  with timelines rather than run live.
- The Lab database lives in memory: changes persist while you move around the site, **Reset database** restores the
  original data, and **reloading the page also resets it**. Drafts, saved queries and progress are kept in
  `localStorage`.
- First load downloads about 16 MB of engine files (cached afterwards).
- Lesson examples, exercise grading and exam grading always run on a throw-away copy, never on your Lab database.

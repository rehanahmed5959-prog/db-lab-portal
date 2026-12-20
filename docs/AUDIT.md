# Dependency and cost audit

Date: 2026-12-20. Budget: **PKR 0, a hard requirement**. Result: **running this portal costs nothing**, assuming it is deployed as a static site on the
Cloudflare Pages Free plan as described below. Nothing in it calls a paid API or service.

## 1. What runs where

| Part | Where it runs | Cost |
|---|---|---|
| React app, grader, error explainer | Student's browser | none |
| PostgreSQL 17 engine (PGlite, WebAssembly) | Student's browser | none |
| Progress, drafts, saved queries | Browser `localStorage` | none |
| Static files (HTML, JS, CSS, fonts, `.wasm`, `.data`) | Cloudflare Pages (static assets only, no Functions) | Free plan |

The source contains no `fetch` calls, analytics, trackers, external fonts, CDNs or API keys. Fonts are
self-hosted from npm packages. No database credentials exist anywhere, and the portal cannot connect to any
external database.

## 2. Cloudflare Pages Free plan limits checked against this build

Sources, checked 2026-12-20 through Cloudflare's own documentation search:
https://developers.cloudflare.com/pages/platform/limits/ ,
https://developers.cloudflare.com/pages/functions/pricing/ ,
https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ ,
https://developers.cloudflare.com/workers/platform/limits/ ,
https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/

| Limit (Free plan) | Cloudflare’s figure | This build |
|---|---|---|
| Max size of one file | 25 MiB | largest is `pglite-*.wasm` at 9.0 MiB |
| Files per site | 20,000 | 79 |
| Builds per month (Git integration) | 500 | 1 per push; direct upload via Wrangler uses none |
| Static asset requests | "free and unlimited" when no Functions are invoked | the site has no Functions |
| `_headers` rules | 100 | 1 |
| `_redirects` rules | 2,100 | 1 |
| Custom domains per project | 100 | 0 needed (`*.pages.dev` is free) |

If Cloudflare's dashboard creates the site as a **Worker with static assets** instead of a Pages project, the
result is the same: "Requests to static assets are free and unlimited", storing assets costs nothing, the Free plan
allows 20,000 files of up to 25 MiB, and Workers Builds gives 3,000 build minutes a month on the Free plan. This
project has no Worker script and no Functions, so the 100,000 requests/day Worker limit never applies.

On the Free plan, hitting a limit makes requests or builds fail; it does not bill you. Charges such as
"+$0.005 per build minute" apply only to the paid plans.

**What could create a cost:** only actions outside this project, e.g. buying a custom domain, upgrading the
Cloudflare plan, or adding Pages Functions / Workers that exceed the free daily request quota. None are needed.

## 3. Runtime dependencies (shipped to the browser)

| Package | Version | Licence | Purpose |
|---|---|---|---|
| @electric-sql/pglite | 0.6.3 | Apache-2.0 | PostgreSQL 17 in WebAssembly |
| react, react-dom | 19.3.1 | MIT | UI |
| react-router-dom | 7.18.8 | MIT | routing |
| @uiw/react-codemirror | 4.25.15 | MIT | editor component |
| @codemirror/lang-sql, state, view, theme-one-dark | 6.x | MIT | SQL highlighting, editor core, dark theme |
| sql-formatter | 15.10.1 | MIT | Format button |
| lucide-react | 1.94.0 | ISC | icons |
| @fontsource/ibm-plex-sans, @fontsource/jetbrains-mono | 5.3.1 | OFL-1.1 | self-hosted fonts |

All are free, open-source licences that allow commercial and non-commercial use.

## 4. Development-only dependencies (not shipped)

vite 8, @vitejs/plugin-react, tailwindcss 4 + @tailwindcss/vite, typescript, tsx, oxlint, @types/*.
Playwright (used by `scripts/ui-test.mjs`) is not a project dependency; it was used from the test machine.
`wrangler` is run with `npx` only when deploying; it needs a free Cloudflare account.

## 5. Zero-budget checklist

| Question | Answer for this project |
|---|---|
| Paid API, metered AI API (OpenAI, Anthropic, …)? | None. Lessons, feedback and error explanations are bundled text and deterministic rules; no API key exists or is needed |
| Paid database or SQL execution server? | None. PostgreSQL runs in the student's browser (PGlite) |
| Paid authentication? | None. There are no accounts; progress stays in the browser |
| Paid hosting, domain, templates or UI kits? | None. Free `*.pages.dev` address; UI written for this project; MIT/ISC/OFL libraries only |
| Credit card, trial that turns paid, usage-based billing? | None needed. Static assets are free and unlimited on the Free plan; limits make requests fail rather than bill |
| Dependency that can add a cost later? | None. All dependencies are open-source packages installed from npm; nothing calls a network service |

**Local persistence:** the portal saves progress, drafts and settings in `localStorage` (a few kB). It is free
and works offline, like IndexedDB; it was chosen because the data is small. Switching to IndexedDB is possible but not
needed for cost.

**Not checked here:** whether Cloudflare asks for a card when signing up. Its documentation does not state it, and
this audit could not read account billing settings. If any Cloudflare screen asks for payment details, stop: the
Free plan does not need them for this site.

## 6. Notes

- The build prints warnings that PGlite uses direct `eval`; this is inside the upstream library and does not affect
  cost or function.
- The main JS bundle is about 2.1 MB (625 kB gzipped) plus about 16 MB of engine files, downloaded once and then
  cached by the browser.

# InterPass: project handoff

**As of:** 12 Dec 2026.
**Repo:** `krittinrj-del/interpass` on GitHub, branch `master`.
**Owner / news reviewer:** Krittin.

InterPass is a study-abroad news and tools site for Thai international-school students (IGCSE / IB / A-Level / AP) and their parents. It covers the UK, US, Singapore, New Zealand, Australia and China. The UI is English-only (brief §15). The original spec is `PROJECT_BRIEF.md`, written in Thai, dated 20 Nov 2026. This file says where the build stands now. `README.md` § Status is older than this file.

---

## 1. Deploy status and next steps

| Step | Status |
|---|---|
| Code ready for Cloudflare Workers (OpenNext) | Done. Tested locally in the Workers runtime. |
| Supabase storage for stories and photos | Done. Tested against a local mock of the Supabase API, under Node and Workers. Not yet run against a real project. |
| Push to GitHub | Done (`master`). |
| Create the Supabase project and run `supabase/schema.sql` | To do (owner). |
| Import the repo in Cloudflare, set variables and secrets | To do (owner). |
| First save in `/admin` to copy the stories into Supabase | To do. |
| Custom domain | Not decided. |

The full deploy steps are in **`DEPLOY.md`**.

### Settings

| Name | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Cloudflare **build** variable | Baked in at build time. Used for canonical URLs, the sitemap and share links. |
| `ADMIN_PASSWORD` | Secret | Turns `/admin` on. |
| `ADMIN_SECRET` | Secret | Signs the admin cookie. Change it to log everyone out. |
| `SUPABASE_URL` | Secret | `https://<ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | Secret | `sb_secret_…` or the legacy service_role key. Server only. |
| `DRIVE_*`, `GOOGLE_*` | Optional | Old Google Drive storage mode. Not needed once Supabase is set. |

`web/.env.local` holds a local `ADMIN_PASSWORD`. It is gitignored and must never be committed.

---

## 2. Stack and layout

- **Web app:** `web/`, built with Next.js **15.5.29** (App Router), React 19 and TypeScript. Styling is hand-written CSS in `web/src/app/globals.css`, about 1,170 lines. Tailwind is installed but barely used. The "Style refresh" block near the end of that file overrides older rules.
- **Hosting:** Cloudflare Workers, via `@opennextjs/cloudflare` 1.21 and `wrangler` 4.173.
  - Settings: `web/wrangler.jsonc` (Worker `interpass`, `nodejs_compat`, R2 bucket `interpass-opennext-cache`, self-reference service binding) and `web/open-next.config.ts` (R2 incremental cache, memory queue, no tag cache).
  - Scripts: `npm run cf:build`, `cf:preview` (local, port 8787) and `cf:deploy`.
- **Content:** `data/*.json`, outside `web/`, imported at build time (`experimental.externalDir`). The host must build from the whole repo with root directory `web`.
- **Other folders:** `prototype/index.html` (the original single-file prototype, a UI reference), `assets/` (logos), `supabase/schema.sql`.

### Where data lives

| Data | Where | Code |
|---|---|---|
| News stories | **Supabase** `posts` table: whole post as `jsonb`, plus `id`, `slug`, `status` and `d` columns. Falls back to bundled `data/posts.json` while the table is empty. | `web/src/lib/posts-store.ts`, `web/src/lib/supabase.ts` |
| Story photos | **Supabase** public bucket `post-images`. Always served from our own domain at `/api/img/<name>`. | `web/src/app/api/img/[id]/route.ts` |
| Everything else (careers, camps, events, tests, reading list, glossary, cost presets, quizzes and so on) | `data/*.json`, built into the site | `web/src/lib/*.ts` |
| Each visitor's own state (stamps, saved items, follows, tools, child profiles, timeline, notes) | Browser `localStorage` only. There are no accounts yet. | `web/src/lib/store.ts` (`ip-state-en-v1`) |
| A parent's received plans | `localStorage` `ip-parent-v1` | `web/src/lib/family.ts` |
| Theme, reading-list covers and similar | `ip-theme-v2`, `ip-covers-v1`, `ip-path`, `ip-entry` | |

The storage mode is chosen automatically in `posts-store.ts`, in this order:

1. **supabase**, when `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are set;
2. **drive**, when the `DRIVE_*` and Google credentials are set;
3. **repo**: writes `data/posts.json` and `data/uploads/`. Local only.

The `/admin` header shows which mode is active.

**Caching:** the home, news and country pages, and the published-posts cache, revalidate every **5 minutes**. Workers has no shared tag cache, so `revalidateTag` from `/admin` does not reach other Worker instances, and edits appear within 5 minutes. Adding the D1 tag cache (`d1NextTagCache`) would make updates instant, at the cost of creating one more Cloudflare resource.

---

## 3. Routes

| Route | What |
|---|---|
| `/` | News home: countdown ticker, country tabs, year-group filter, lead, side and rows. Sidebar: picks, next deadline, passport stamps, missions, weekly quiz. A student who has a profile sees `StudentHome` (greeting, daily reminder). |
| `/news/[slug]` | Story: fact-checked date, glossary, Listen (Web Speech), 30-second summary, sources, share (LINE, Facebook, copy), stamp on read, NewsArticle JSON-LD. |
| `/country/[k]` | `uk`, `us`, `sg`, `nz`, `au`, `cn`: country news plus an "at a glance" box. |
| `/explore` | Calendar with follow buttons and application-window bars. Summer camps from `data/camps.json`. |
| `/tools`, `/tools/[tool]` | 14 tools (list in `web/src/lib/tools-meta.ts`), including the Statement planner (`StatementPlanner.tsx`, `tools.ps` for the three UCAS answers with 350/4,000-character checks and `tools.essay` for one Common App essay of 250–650 words; it pulls notes from the Activity log) and the Activity log (`ActivityLog.tsx`, saved as `tools.acts`: views for UCAS notes and a Common App Activities list with its character limits, and import of books marked read on `/reading`). The hub follows the application timeline of the chosen route (UK A-Level, US, IB Diploma; `web/src/lib/tool-routes.ts`): each step has when, what to do, links to `/reading` and `/explore#competitions|camps|scholarships`, official dates from `data/events.json` placed on the student's own year, and the tools for that step. The route defaults from the child profile and is remembered in `ip-tools-route-v1`. |
| `/careers`, `/careers/[id]`, `/careers/quiz` | Careers explorer: pay chart, videos, subjects, activity plan, interest quiz. |
| `/reading` | Reading list with Open Library covers. |
| `/parents` | Cost in baht (`CostCalc`), English score vs visa rules, dates for parents, received child plans. |
| `/parents/plan` | A parent opens a child's plan from a share link (`#p=…`): Coming up schedule, read-only timeline, reactions and notes, and a reply link back to the child (`/my#notes=…`). `noindex`. |
| `/my` | Student page. Imports parent notes from `#notes=…`. Family card with "Share with parents". |
| `/profile`, `/me` | Child profiles and the profile calendar; `/me` is the older "my" view. |
| `/editorial-policy`, `/install`, `/book` | Policy page; PWA install help; consultation holding page (sends no data). |
| `/(stub)/seniors` | Phase-3 placeholder for alumni stories. |
| `/admin` | Password login. Post list, + New post, edit form (status, text, sources, photo with alt, credit and licence). Google Drive connect routes (old mode). |
| `/api/img/[id]` | Photo proxy (Supabase, Drive or disk). |
| `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` | SEO and PWA. |

**Parent share link** (`web/src/lib/family.ts`): the child's plan snapshot is deflate-compressed, base64url-encoded and put in the URL **hash**, so it never reaches the server. Size is capped at 200 KB. Everything is validated on read (`cleanSnap`, `cleanNotes`). Notes come back the same way.

**Main shared components:**
- `Schedule` (month-grouped list with countdowns);
- `Eyebrow` (the small "Section / Mon YYYY" label above titles);
- `SiteNav`, which switches between two logo files for light and dark;
- `ThemeToggle`, `Reveal` and the motion helpers in `web/src/lib/motion.tsx`.

---

## 4. Rules to keep (from the brief and the owner)

- **Official sources only** for facts. Every story needs at least one source link; `/admin` refuses to publish without one. Specialist media (The PIE News, ICEF Monitor, THE) can be used to find stories, but each fact must be confirmed on an official site (GOV.UK, UCAS, College Board, Study in the States, Home Affairs, ENZ, NUS/NTU, IBO, Cambridge International and so on). Full list: brief §6.
- **Rewrite in our own words.** Never copy sentences from a source.
- **Do not republish university-ranking databases.**
- **Audience is secondary-school international students and parents.** Undergraduate or postgraduate news is out of scope; see the CSC scholarship lesson in brief §6.
- **News workflow (brief §13.2):** the AI drafts 1 story a day from `data/news-keywords.json`, and Krittin checks every link, number and date before publishing and sets the `checked` date.
- **Photos** need alt text, a credit and a licence. No news-agency photos.
- **PDPA:** no form may collect contact details until it actually delivers them and says who receives them. `/book` stays a holding page until then.
- **No LINE Official Account and no ads for now** (brief §13.4). LINE *share links* are fine.
- **Camps** (brief §13.3): official pages only, prices in the source currency, and the baht figure is only an estimate for filtering. Re-check every January to March.
- **Motion** must switch off under `prefers-reduced-motion`.
- **Look:** white header, royal-blue accent (`--blue` / `--coral` = `#1f4fd8`), navy ink `#0f1b3d`, IBM Plex Sans Thai (400/500/600/700), and an eyebrow label plus a bold title with one word in `<em>` (blue) on every page header. Light and dark themes both work.

---

## 5. Working on it

```bash
cd web && npm install
```

```bash
npm run dev
```

```bash
npm run build
```

```bash
npm run cf:preview
```

- `npm run dev` serves on port 3000. `npm run build` also runs lint and type checks. `cf:preview` serves the Workers build on port 8787 and reads local secrets from `web/.dev.vars`, which is gitignored.
- **Tests:** none are in the repo. Features were checked with throwaway Playwright scripts (share-to-parent flow, schedule card, dark mode, admin with Supabase against a mock API). Adding a small Playwright suite under `web/tests/` would be the next step if tests are wanted.
- **Commits** are plain, descriptive messages on `master`.

---

## 6. Known issues and gaps

1. **Story 12** ("IGCSE, IB or A Level: how to choose your path") is published with **no source links**, so `/admin` won't save it again until a source is added.
2. **Free Workers plan:** 10 ms CPU per request. Pages are mostly served from the R2 cache. If the logs show error 1102 ("Exceeded CPU time limit"), move to Workers Paid ($5/month). The Worker is about 1.5 MB gzipped, under the 3 MB free limit.
3. **Edits take up to 5 minutes** to appear on Cloudflare (see Caching in section 2).
4. **Two lint warnings** about `<img>` in the admin pages appeared after the eslint-config upgrade. They are harmless.
5. **`README.md` § Status is out of date.** Use this file.
6. **The Google Drive mode** (`gdrive.ts`, `/admin/google/*`) is now unused. Keep it or remove it.
7. **Some numbers change often and need re-checking:** UK visa money rules, AU visa fee, F-1 rule, NUS 2027 dates, Cambridge June 2027 timetable, and exchange rates (`data/cost-presets.json`, checked 6 Dec 2026, from EXIM Thailand). The rates are fixed values, not a live API.

## 7. Not built yet (needs a backend or a decision)

- **Accounts:** Google or email sign-in, with each student's state stored per account. This would mean moving `store.ts` from localStorage to Supabase tables (brief §5 has the proposed data model). Parent plans could then be shared without long links.
- **Email deadline reminders** (phase 2).
- **Forms that send data:** booking, camp advice, ask a counsellor. These need a recipient and PDPA wording.
- **Operator statement** on the editorial policy page (brief §13.1). The owner has not chosen the wording yet.
- **Alumni stories** (`/seniors`), boarding schools, and a full offline PWA.
- **Reuse `Schedule`** on `/my` or the home calendar (offered, not started).

## My goal painting (`/tools/goal`)
- `lib/goal.ts`: parts and checks per route (UK, IB, US). Checks tick themselves from the tools where possible; the rest are ticked by hand into `tools.dream.ticks` ("part.check").
- `lib/goal-scene.ts`: an original pen-and-watercolour scene drawn in code. It is a stand-in until commissioned paintings arrive (one per university, in layers). Each activity kind in the log adds one detail; the student picks the sky.
- `components/tools/GoalPainting.tsx`: canvas reveal from the ground up in a per-student seeded pattern; new progress since the last visit (`ip-goal-seen-v1`, per device) paints in wet, then dries. Respects reduced motion.
- `lib/goal-art.ts`: list of commissioned paintings (one finished square watercolour per university, optional transparent detail layers per activity kind). The pencil stage is generated from the painting in the browser. Only add art InterPass owns or has a licence for. Prompts for generating the paintings and detail layers: `docs/goal-art-prompts.md`. Where each image came from, and its terms: `docs/goal-art-sources.md` (Oxford is in; made with ChatGPT).
- Fairness: every check counts the same, a free activity earns the same detail as a paid one, no leaderboard.

## Timeline calendar (`/tools/timeline`)
- `components/tools/TimelineCalendar.tsx` is the default view (Week / Month); `Year plan` opens the existing editable grid (`PlanGrid` in `TimelineTool.tsx`). The choice is remembered in `ip-tl-view-v1` and `ip-tl-cal-v1`.
- It shows official dates that fit the student (`relevance()` in `lib/official.ts`), fixed yearly deadlines for their Year 13 (UCAS 15 Oct, US early/regular/1 May), timeline blocks, My week to-dos and Activity log entries.
- Side panel: selected item (with UCAS 18:00 UK time converted to Thai time, calendar reminder, add to plan), Coming up, busy weeks (big dates within 7 days), ideas for the month.

## Course requirements (`/tools/requirements`)
- Data: `data/course-requirements.json` (30 courses at Oxford, Cambridge, Imperial, LSE, UCL, KCL, Edinburgh, Warwick; checked 22 Dec 2026 for 2027 entry from each course page). Each has the A-Level offer with subject needs (`n` = how many of the list, `ifTaken`/`ifOffered` = advisory), an optional four-A-Level `alt` offer, an optional `top` for offer ranges (Edinburgh), `ib.total: 0` when no IB offer is listed, a `testNote`, an `en` English requirement (`o` overall, `e` each skill, optional `label` and `note`; sources per university in `enSrc`; the IELTS score comes from the profile and a low score makes a course "Close" at best), the IB total and HL pattern, the admissions test id (from `admissions-tests.json`) and the course URL.
- Component: `components/tools/RequirementChecker.tsx`, grades in `tools.req` (prefilled from the profile subjects and the Grade checker). Re-check the data every summer when universities publish the next cycle.

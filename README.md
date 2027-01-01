# Study OS

A personal study website for one first-year accounting student: today's plan, flashcards, practice, lessons, calendar and grades.
Live site: https://cheetos9250.github.io/study-os/ (GitHub Pages, deployed from `main`). Works offline and as a home-screen app.

## Where things are

| Place | What it holds |
| --- | --- |
| `index.html` | Today, the start page. Stays at the root. |
| `pages/` | App pages: Lessons (`hub.html`), Calendar, Grades, Stats, Archive, Gemini, Sign in, Classroom, Feedback, Desk, backup and restore. |
| `study/` | Study modes: Flashcards, Practice, Mock exam, Mistakes, Formulas, My PDF sets. |
| `subjects/` | Subject pages: `acc`, `eco`, `math`, `iacc`, `bmath`, `eng`, `zh` (one shared course engine), Excel, JE Drill, Cycle problem, and the old Textbook address (`accounting-textbook.html`, redirect only). |
| `404.html` | Sends old root addresses (bookmarks, the old Desk Home Screen app) to the new folder, keeping `?query` and `#part`. |
| `assets/` | Styles (`study-bento.css` is the current look), icons, images. |
| `scripts/` | Page scripts and shared helpers (nav, theme, sync, course engine), plus build scripts. |
| `data/` | Course content and question banks. See `data/README.md`. |
| `language-os/` | Language OS (vocabulary app). `vocabloom/` is its old address and only redirects here; storage keys still say `vocabloom` on purpose. |
| `workers/`, `experiments/` | Cloudflare Workers (live services; deploy only through their workflows). |
| `tests/` | Node and Playwright tests. |
| `changelog.d/` | One small file per change; folded into `CHANGELOG.md` later. |
| `docs/` | Reference docs. `docs/agents-reference.md` lists every page and storage key. `docs/history/` keeps old notes. |
| `sw.js`, `manifest.webmanifest`, `desk.webmanifest` | Offline support and home-screen app settings. Must stay at the root. |

## Main pages

Today `index.html` · Flashcards `study/flashcards.html` · Practice `study/practice.html` · Lessons `pages/hub.html` · Grades `pages/grades.html` · Calendar `pages/calendar.html` · Formulas `study/formulas.html` · Archive `pages/archive.html`.
Course pages: `subjects/acc.html`, `eco.html`, `math.html`, `iacc.html`, `bmath.html`, `eng.html`, `zh.html`. Full list: `docs/agents-reference.md`.

Pages in the three folders use `<base href="../">`, so their links and files are written from the site root. Where each page lives is listed once in `scripts/study-pages.js`.
`today.html` (root) and `subjects/accounting-textbook.html` are only redirects that keep old links working.

## Docs at the root

- `AGENTS.md` (also `CLAUDE.md`): rules for AI agents working on this repo. Read first.
- `HANDOFF.md`: latest status for the next session (Thai).
- `TASKS.md`: numbered task queue.
- `DESIGN.md`, `PRODUCT.md`: the look and who the site is for (read by the design tooling at this path).
- `CHANGELOG.md`: what changed.

## Tests

```
node --test tests/*.test.cjs language-os/tests/*.test.cjs
```

Personal data (timetable, grades, progress) never goes in this repo; it is stored in the browser and can sync through Cloud sync when enabled.

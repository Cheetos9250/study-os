# Study OS

A personal study website for one first-year accounting student: today's plan, flashcards, practice, lessons, calendar and grades.
Live site: https://cheetos9250.github.io/study-os/ (GitHub Pages, deployed from `main`). Works offline and as a home-screen app.

## Where things are

| Place | What it holds |
| --- | --- |
| `*.html` (root) | The pages of the site. They stay at the root on purpose: the live URLs, the home-screen app, `sw.js` and the manifests all point at these paths. |
| `assets/` | Styles (`study-bento.css` is the current look), icons, images. |
| `scripts/` | Page scripts and shared helpers (nav, theme, sync, course engine), plus build scripts. |
| `data/` | Course content and question banks. See `data/README.md`. |
| `vocabloom/` | Language OS (vocabulary app; the folder keeps its old name). |
| `workers/`, `experiments/` | Cloudflare Workers (live services; deploy only through their workflows). |
| `tests/` | Node and Playwright tests. |
| `changelog.d/` | One small file per change; folded into `CHANGELOG.md` later. |
| `docs/` | Reference docs. `docs/agents-reference.md` lists every page and storage key. `docs/history/` keeps old notes. |
| `sw.js`, `manifest.webmanifest`, `desk.webmanifest` | Offline support and home-screen app settings. Must stay at the root. |

## Main pages

Today `index.html` · Flashcards `flashcards.html` · Practice `practice.html` · Lessons `hub.html` · Grades `grades.html` · Calendar `calendar.html` · Formulas `formulas.html` · Archive `archive.html`.
Course pages: `acc.html`, `eco.html`, `math.html`, `eng.html`, `zh.html`. Full list: `docs/agents-reference.md`.

`today.html` and `accounting-textbook.html` are only redirects that keep old links working.

## Docs at the root

- `AGENTS.md` (also `CLAUDE.md`): rules for AI agents working on this repo. Read first.
- `HANDOFF.md`: latest status for the next session (Thai).
- `TASKS.md`: numbered task queue.
- `DESIGN.md`, `PRODUCT.md`: the look and who the site is for (read by the design tooling at this path).
- `CHANGELOG.md`: what changed.

## Tests

```
node --test tests/*.test.cjs vocabloom/tests/*.test.cjs
```

Personal data (timetable, grades, progress) never goes in this repo; it lives only in the browser.

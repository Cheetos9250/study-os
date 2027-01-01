# AGENTS.md — handoff guide for AI agents working on Study OS

Study OS is a personal, static study website for one first-year accounting student (the owner, GitHub `cheetos9250`).
Live site: https://cheetos9250.github.io/study-os/ (GitHub Pages, deployed from `main`).
The owner mostly uses it on an **iPad** (Safari, and as a home-screen app), sometimes on a desktop PC.
The owner reads **Thai**. Write replies to the owner in short, plain Thai. Keep the site UI in **English**.

## Who, goal, limits, done (read first)

- **Who it is for:** one first-year accounting student (the owner), mostly on an iPad. More in `PRODUCT.md`.
- **Goal:** open it, know within seconds what to study next, and start studying without hunting.
- **Never:** put personal data or secrets in this public repo; lose or reset saved study progress; do anything that rules 4 and 5 below say to ask about without asking.
- **Before you say a task is done:** open the app in a real browser, click through what you changed for real, and type wrong input on purpose (here: an empty answer, letters where a number goes, a broken import link or backup file). Check that the message is clear and nothing already saved is lost. Tests passing is not enough. If you could not do this, say so; never claim it works.
- **Open it:** `python3 -m http.server 8000` in the repo root, then http://localhost:8000/ (service worker and data files need a server, not `file://`).
- **Skills** (Claude Code and Codex share one set): `design-principles` before choosing how to build, `project-goals` to define success, `empirical-research` when unsure which idea is better. Edit them only in `.agents/skills/`; `.claude/skills/` links there. This file is the only rule file; `CLAUDE.md` links to it.

## Rules (read first)

1. **No personal data in this public repo.** That covers the timetable, grades and scores, student ID, email, rooms, and private Notion/Drive content.
   - Personal data lives only in the browser (localStorage).
   - To load it, give the owner a one-time import link that carries the data in the URL fragment: `calendar.html#timetable=<base64url JSON>` or `grades.html#grades=<base64url JSON>`.
   - The home-screen app has separate storage from Safari, so both pages also have an **Import from link** button.
2. **Never lose study progress.** Any change to storage, backup, restore or sync must keep existing localStorage data. Every new key must:
   - be added to `scripts/study-progress-backup.js` (`KEYS`) and its label;
   - get validation in `scripts/study-progress-restore.js`;
   - get the same label in `progress-restore.html`.
3. **Avoid merge conflicts.**
   - Put new tests in a **new test file**. Appending to the same file from two PRs conflicts.
   - Do not edit `CHANGELOG.md`.
   - Add a fragment `changelog.d/YYYYMMDD-short-name.md` instead.
   - Do not stack PRs. If an open PR already touches the same files, add to that PR.
4. **Merging:** the owner allows the agent to merge its own PRs. Merge only when all CI checks pass and the PR is mergeable. After a merge, check the `main` CI and the Pages deploy, and fix any breakage right away.
5. **Deploying** (owner, 30 Nov 2026): the agent may deploy on its own, through the repo's deploy workflow only, when ALL tests pass, the change only adds behaviour (no change to stored data formats) and it tells the owner afterwards what it deployed. **Ask the owner first** for: changing data formats, moving or deleting real data, D1 migrations on production, secrets or keys, config that points at live services, or anything that cannot be undone.
   Here that covers the Workers in `workers/` and `experiments/prod-progress-cas/` and `data/config.json` (`api` / `progress_api`) is config that needs asking.
   Never put tokens or keys in the repo or in chat.
6. **Verify before claiming success.** Run the tests. For UI work, check screenshots at 1440×900 (computer), 1180×820 (iPad landscape), 820×1180 and 390×844, in both dark and light mode. Check that there is no horizontal overflow and no page errors.
7. Commit trailer used so far: `Co-Authored-By: <model> <noreply@anthropic.com>`. PR bodies end with a generated-by line.
8. **Update docs when you finish.** After every task, update the docs your change made out of date (`docs/agents-reference.md`, `DESIGN.md`, `data/README.md`, this file), then tell the owner which files you changed.

## Design principle (owner, 1 Dec 2026, every app)

Easy to use, clean, easy on the eyes, friendly. Look (owner approved, 18 Dec 2026): Raycast colours in `assets/study-bento.css`: matte ground, no frames or divider lines, 12-22px corners, so short buttons read as pills (owner 31 Dec 2026: less boxy; Language OS follows the same, with its own frames), the device font, one coral accent for the main action (Language OS: the sky blue of its icon, owner 25 Dec 2026); light + dark. No decorations or clutter, fewer buttons, plain words. When unsure, hide rather than add. Check new UI against this before merging.

## Work queue

`TASKS.md` lists numbered tasks the owner hands to agents ("ทำข้อ 3 ใน TASKS.md" = do task 3). Follow its "How to work a task" section and change only your own task's status line.

## Directory map (pages moved into folders, 1 Dec 2026)

```
index.html            Today (must stay at the root: GitHub Pages start page, Home Screen app start_url)
pages/                app pages: hub (Lessons), calendar, grades, stats, archive, gemini, classroom,
                      feedback, desk, progress-backup, progress-restore
study/                study modes: flashcards, practice, mock, mistakes, formulas, pdf-sets
subjects/             subject pages: acc, eco, math, iacc, bmath, eng, zh (course engine), textbook (read-only lessons and slides), excel, je-drill, cycle,
                      accounting-textbook (old redirect to study/pdf-sets.html, moved here 5 Dec 2026)
today.html            old redirect, stays at the root
404.html              sends old root addresses (e.g. flashcards.html?x#y) to the new folder
sw.js, manifest.webmanifest, desk.webmanifest   must stay at the root (service worker scope)
assets/ scripts/ data/ language-os/ tests/ workers/ experiments/ docs/ changelog.d/
```

- **Put a new page in one of the three folders, never at the root.** Add it to `scripts/study-pages.js` (`FOLDERS`) and to the map in `404.html` (a test checks they match); add it to `CORE` in `sw.js` if it should open offline.
- Every page in a folder starts with `<meta charset="utf-8"><base href="../"><script src="scripts/study-folder.js"></script>`. Because of the base, write every link, script, style and data path **from the site root** (`assets/…`, `data/…`, `study/practice.html`), exactly as on `index.html`. `scripts/study-folder.js` keeps in-page `#part` links on the page; for `history.replaceState` use `location.pathname+location.search+'#…'`, never a bare `'#…'`.
- Shared scripts link to pages with the folder (`subjects/acc.html?tab=prac`). `studyos.last.v1` still stores plain names (`acc.html?…`); `StudyLast.path()` adds the folder.
- Tests: `tests/course-source.cjs` still finds course pages from an old root path; `tests/page-folders.test.cjs` checks the layout, links, `404.html`, `sw.js` and the Desk manifest.

## Where things are (details: `docs/agents-reference.md`)

Read the matching section of **`docs/agents-reference.md`** before you change a page, a storage key or sync. It has the full page table, every localStorage key, the sync/Worker status and the open items.

- Pages: `index.html` Today (root) · `study/`: `flashcards.html` · `practice.html` · `mock.html` · `mistakes.html` · `formulas.html` · `pdf-sets.html` · `pages/`: `hub.html` Lessons · `calendar.html` · `grades.html` · `stats.html` · `archive.html` · `gemini.html` · `classroom.html` · `feedback.html` · `desk.html` · `progress-backup.html` / `progress-restore.html` · `subjects/`: `acc` `eco` `math` `iacc` `bmath` `eng` `zh` `excel` `je-drill` `cycle` `textbook` (lessons for the whole accounting book; `?book=bmath` shows the Maths midterm chapters; stores nothing) `accounting-textbook` (redirect) (.html) · `language-os/` Language OS (was WordNest; the folder moved from `vocabloom/` on 10 Dec 2026, `vocabloom/index.html` only redirects; storage keys keep the `vocabloom` name on purpose, never rename them).
- Menu (18 Dec 2026): Home, Practice, Lessons, Flashcards; Workspace (More on phones): Calendar, Grades, Formulas, Archive. Other pages open by link only.
- Course pages `subjects/acc|eco|math|iacc|bmath|eng|zh.html` = small shell + one shared engine `scripts/study-course-engine.js`; data in `data/courses/<course>.js` as `const D = {...};` on one line (never rewrite it with regex; never reorder rows in `acc-extra.js`). Layout of `data/`: `data/README.md`.
- Lesson sections (`sum` rows) are drawn by `scripts/study-lesson.js`, for the course engine and `subjects/textbook.html`.
- Shared: `scripts/study-nav.js` (nav, loads search/usage/storage helpers), `scripts/study-theme.js` (theme + `sw.js`), `scripts/study-today.js` (`StudyToday`), `scripts/study-cloud.js` (cloud sync), `assets/study-bento.css` loaded last on every page (site theme, see `DESIGN.md`; older `study-world.css` / `study-eink-*.css` still load underneath).
- Every localStorage key that holds progress is in `scripts/study-progress-backup.js` `KEYS` (rule 2). Key list with meanings: `docs/agents-reference.md`.
- Workers (`workers/`, `experiments/prod-progress-cas/`) are live services: deploy only through their workflows and only after the owner says yes (rule 5).
- Notion is retired (15 Nov 2026): do not re-add Notion loading.

## Tests

```
node --test tests/*.test.cjs language-os/tests/*.test.cjs   # main suite (~1,060 tests)
node tests/study-basic-browser.cjs                        # Playwright, Chromium + WebKit (CI)
node tests/study-course-storage-browser.cjs
node tests/auto-sync-browser.cjs
```

- CI workflows live in `.github/workflows/`.
- Some browser tests need WebKit, which may be missing locally. CI runs them.
- Browser tests reach English and Chinese course pages directly, because the home page links languages to Language OS.

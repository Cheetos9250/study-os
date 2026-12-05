# New term checklist

Written 5 Dec 2026, after the first term (Accounting, Economics, Math finals 16 Nov to 1 Dec 2026).
Rule zero: **never reset, clear or migrate saved progress** (localStorage, cloud sync, progress Worker). Last term's courses stay in Archive with all their data.

## What already rolls over by itself

- A course whose final is past and has no exam ahead moves to **Archive** (`StudyToday.archivedKeys`). It leaves Today, Practice, Flashcards and Lessons; its data is kept and the page still opens.
- Today shows "No exams coming up · Add one in Calendar" when nothing is ahead.
- Adding a future exam for a course in Calendar brings that course back from Archive.
- Old built-in exam dates (`DEFAULT_EXAMS` in `scripts/study-today.js`) are all in the past, so they only feed Archive. Leave them: removing them would put last term's courses back on Today on a fresh device.
- English and Chinese (Language OS) are not tied to a term.
- Tests: `tests/new-term-rollover.test.cjs`.

## What the owner does (no code)

1. **Timetable:** Calendar → Timetable → delete old classes, or use Import from link with a new `#timetable=` link (an import link replaces the whole timetable). Do it in Safari and in the home-screen app (separate storage).
2. **Exams:** Calendar → Exam schedule → + Add exam for each new exam (title with "final" for finals, so Archive works later).
3. **Grades:** Grades keeps last term's courses. New courses are added next to them (an import link adds or replaces by course id). There is no term filter yet (see below).
4. Back up once before the term starts (`pages/progress-backup.html`, or the weekly prompt).

## What needs code, and the facts an agent needs first

Do not guess any of these; ask the owner.

| Need | Ask the owner for |
|---|---|
| A new subject with practice, lessons and flashcards | Course name and code, chapter list, exam dates and which chapters each exam covers, and the question source (textbook PDF, slides, past papers) |
| A continuing subject (e.g. Accounting 2) | Whether it should be a new course page or reuse an existing one (reusing mixes old and new progress) |
| A term label on grades (GPA per term) | Yes or no. It adds a field to stored grades, so it is a data-format change: owner approval needed (AGENTS.md rule 5) |

Adding a course touches many files today, since the course list is hard-coded in each place: `scripts/study-today.js` (`COURSES`), `scripts/study-course-storage.js`, `scripts/study-course-engine.js`, `scripts/study-course-mode.js`, `scripts/study-search.js`, `scripts/study-last.js`, `scripts/study-pins.js`, `scripts/study-today-extras.js`, `scripts/study-inbox.js`, `scripts/study-pages.js`, `scripts/study-progress-backup.js` + `study-progress-restore.js` + `pages/progress-restore.html` (rule 2: new keys), `index.html`, `study/practice.html`, `study/flashcards.html`, `study/pdf-sets.html`, `pages/grades.html`, `404.html`, `sw.js`, plus a shell page in `subjects/` and data in `data/courses/<key>.js`. Copy how `math` is wired; it is the smallest.

## Old CSS layers (checked 5 Dec 2026)

`study-world.css`, `study-eink-base.css`, `study-eink.css`, `study-eink-course.css`, `study-unify.css` and `vocabloom/wordnest-ink.css` still load under `study-bento.css`. Each was removed on its own and all pages were compared at 1180×820, 820×1180 and 390×844 in light and dark. **Every one changed something**, so all stay for now:

- `study-world.css`: accent colours and spacing on most pages, Language OS layout.
- `study-eink-base.css`: Excel and JE Drill pages.
- `study-eink.css`: Today (the big clock and hero tile shrink).
- `study-eink-course.css` and `study-unify.css`: Math and Chinese course pages.
- `wordnest-ink.css`: Language OS.

To remove one later, first move the rules Bento still relies on into `assets/study-bento.css`, then compare screenshots again.

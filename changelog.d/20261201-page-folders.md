### Changed
- Pages moved from the repo root into three folders: `pages/` (Lessons, Calendar, Grades, Stats, Archive, Desk, backup/restore, …), `study/` (Flashcards, Practice, Mock exam, Mistakes, Formulas, My PDF sets) and `subjects/` (course pages, Excel, JE Drill, Cycle). Only `index.html` and the two old redirects stay at the root.
- Pages in a folder use `<base href="../">`, so links, scripts and data still resolve from the site root; `scripts/study-folder.js` keeps in-page `#` links on the page.
- Old addresses keep working: `404.html` and the service worker (cache `studyos-v2`) send e.g. `flashcards.html?x#y` to `study/flashcards.html?x#y`, also offline. The Desk Home Screen app now starts at `pages/desk.html` (same app id).
- No stored data changed. `studyos.last.v1` keeps plain page names; `StudyLast.path()` adds the folder.

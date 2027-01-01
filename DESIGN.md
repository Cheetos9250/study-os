---
name: Study OS
description: A quiet study app with Raycast colours, soft rounded corners, no frames and one coral accent, in light and dark.
colors:
  ground: "#f6f6f7"
  tile: "#ffffff"
  tile-2: "#ececef"
  text: "#17171a"
  muted: "#62626a"
  line: "rgba(0,0,0,.09)"
  line-soft: "rgba(0,0,0,.06)"
  line-strong: "rgba(0,0,0,.16)"
  accent: "#d93a40"
  accent-ink: "#ffffff"
  accent-text: "#c12f35"
  accent-soft: "#fde8e8"
  blue: "#3f7fc0"
  blue-soft: "#e6e6e9"
  link: "#2f6fb0"
  focus: "#3f7fc0"
  night-ground: "#101012"
  night-tile: "#1a1a1e"
  night-tile-2: "#27272d"
  night-text: "#f2f2f4"
  night-muted: "#9b9ba3"
  night-line: "rgba(255,255,255,.09)"
  night-line-soft: "rgba(255,255,255,.06)"
  night-line-strong: "rgba(255,255,255,.17)"
  night-accent: "#ff6363"
  night-accent-ink: "#16080a"
  night-accent-text: "#ff7b7b"
  night-accent-soft: "#33191b"
  night-blue: "#8fbdf0"
  night-blue-soft: "#2d2d33"
  night-link: "#8fbdf0"
  night-focus: "#8fbdf0"
typography:
  ui:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Sukhumvit Set, Noto Sans Thai, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.5
  tile-number:
    fontFamily: "{typography.ui.fontFamily}"
    fontSize: "34px"
    fontWeight: 800
    letterSpacing: "-0.03em"
    lineHeight: 1
  tile-label:
    fontFamily: "{typography.ui.fontFamily}"
    fontSize: "12px"
    fontWeight: 600
  heading:
    fontFamily: "{typography.ui.fontFamily}"
    fontWeight: 700
    letterSpacing: "-0.02em"
rounded:
  tile: "16px"
  control: "12px"
  pill: "99px"
spacing:
  gap: "12px"
  gap-phone: "10px"
  tile-pad: "16px 18px"
  hero-pad: "22px 24px"
  section: "36px"
components:
  tile:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.text}"
    rounded: "{rounded.tile}"
    padding: "{spacing.tile-pad}"
  tile-hero:
    background: "linear-gradient(140deg, {colors.blue-soft}, {colors.accent-soft})"
    rounded: "{rounded.tile}"
    padding: "{spacing.hero-pad}"
  button-main:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.pill}"
    minHeight: "44px"
  button-selected:
    backgroundColor: "{colors.blue-soft}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
  control:
    borderColor: "{colors.line}"
    rounded: "{rounded.control}"
---

# Design System: Study OS

Updated 31 Dec 2026. **Owner, 31 Dec 2026: the sharp, framed look felt too boxy. Study OS now has no card frames or divider lines, 12-22px corners (short buttons read as pills); fields, tables, the calendar grid, journal-entry totals and answer states keep their borders. This replaces every "6-8px corners" and "hairlines" line below for Study OS (Language OS loads the same stylesheet and follows it).** **The owner approved the look on 18 Dec 2026: Raycast colours (matte ground, coral accent), soft rounded corners, mostly flat surfaces, and a flat sidebar with a Workspace group. Gradients remain only on existing hero and cover treatments.** The file is still called `study-bento.css`. The look lives in **`assets/study-bento.css`**, loaded **last** on every page (27 of 29 HTML files; `today.html` and `subjects/accounting-textbook.html`, both redirects, do not load it). It re-tokens the older stylesheets (`study-world.css`, `study-eink-*.css`, `study-unify.css`), which are still loaded underneath, so older rules keep working while the Bento layer paints over them. The Today grid is built by `scripts/study-bento-today.js`.

History: Study OS used an "ink manga" look (until 22 Nov 2026) and then an "e-ink desk display" look (22 Nov – 30 Nov 2026). On 1 Dec 2026 the owner chose "D · Bento pastel white" (#285, #286) and then asked for it to be as clean as possible (#287–#293). The old ink/e-ink rules in this file are gone; git history has them.

## Owner's principle (1 Dec 2026, every app)

Easy to use, clean, easy on the eyes, friendly. When unsure, **hide rather than add**. Fewer buttons, plain words, no decoration.

## Overview

- Matte grey ground (`--bg`), white tiles (`--panel`), 16px tile corners and no card frames or divider lines. Core tiles have no shadows.
- **One app, one style** (owner, 24 Dec 2026): Language OS uses the same shape tokens, line icons and device font as Study OS, with its own layouts and frame treatment; since 25 Dec 2026 it has its own accent colour too (see Language OS below). The coloured menu icons and the chunky green buttons it had before are gone.
- **One coral accent** (`--a10` / `--acc`) for the single main action on a screen and for progress bars. Selected chips, tabs and secondary buttons use neutral grey (`--blue-soft`).
- **Device font only** (`--ui`: San Francisco on iPad, Sukhumvit Set / Noto Sans Thai for Thai). No Google web fonts (#313).
- **Page title:** direct child of `.page` / `.container > main`, 30px from 1100px wide, first line at the same height (pages with a back link: one row lower; JE Drill, Cycle and Excel are centred without a side panel; Home sits 6px lower) (rules at the end of `assets/study-bento.css`). With the menu collapsed, keep the top 72px free: the account button, the menu pill and the "…" button float there.
- **Subject colours (`--sc`) are too light for small text.** Mix them with the text colour, as the subject tags do: `color-mix(in srgb,var(--sc) 60%,var(--text))`. Do not dim text with `opacity`; use `--muted`.
- **`--hi-t` is the paper colour.** Use it only as text on a `--hi` background; as plain text it is invisible.
- Light and dark: dark follows the system unless the theme menu sets `data-theme`. Theme choices are Auto / Dark / Light. **Warm paper was removed** (#293): a saved `warm` reads as Auto (`scripts/study-theme.js`).
- No cover image, no subject covers, no mascot, no keyboard hints, no hatching or halftone (#287, #288, #290). Saved cover/card images stay in storage; they are only hidden.

## Colors

Tokens are CSS custom properties on `:root` in `study-bento.css`; the frontmatter lists the light and dark values. Key names:

| Token | Use |
| --- | --- |
| `--bg`, `--paper` | page ground |
| `--panel`, `--panel-2` | tiles; recessed areas and empty bars |
| `--text`, `--muted` | text; labels and secondary text |
| `--line`, `--line-strong` | borders retained on controls and chart axes |
| `--a10`, `--acc`, `--acc-t`, `--acc-soft` | coral main action; coral text; soft coral fill |
| `--blue`, `--blue-soft` | second tone; selected states |
| `--hero-g` | flat panel colour for the Today hero tile |
| `--focus` | 3px focus outline |

Rules:
- Coral is for one main action per screen, progress and the "next" number. Do not use it for decoration.
- Do not hard-code colours in page CSS; use the tokens so dark mode works.
- `--acc-t` (darker coral) is the only coral allowed as text on light backgrounds.

## Typography

- One family everywhere (`--ui`), forced on all elements except code.
- Text sizes: 12px (labels, subtitles under side links), 14px (meta, side and group headings), 17px (body, card titles), 20px (main section headings), 30px (page title, all screen sizes). 16px stays where it was (inputs, a few card titles). 31 Dec 2026.
- Big numbers (timer, scores, tile numbers 34px / 800) are outside the scale. Headings have −0.02em tracking.
- No uppercase eyebrows or letter-spaced kickers.

## Layout

- **Today bento grid** (`.bento`): 4 columns on iPad/desktop, 2 columns under 700px; 12px gap (10px on phones); tiles at least 118px tall (104px on phones). The hero tile (`.bt-hero`, next exam) spans 2×2. A "Review due" tile is dark (`.bt-due`); a progress ring (`.bt-ring`) shows today's goal.
- **Three sizes by screen width**, switched automatically: phone (under 700px), iPad (700–1279px), computer (1280px and up). The computer block is at the end of `study-bento.css`: 1240px page width, Lessons cards four across, Formulas in two columns, and course practice with the question numbers in a sticky column on the right.  Home puts the top tiles in one row and the Pomodoro timer beside the lists. Calendar, Grades, Stats, Mock exam and Mistakes use two columns; course summaries are wider. An iPad Pro 13" held sideways counts as computer.
- Other pages keep their own structure; Bento only changes colour, corners, lines and font.
- Section headings sit 36px below the previous block.
- Must work at 1440×900, 1180×820, 820×1180 and 390×844, light and dark, with no horizontal overflow.

## Shapes and depth

- Tiles and cards use 16px corners (`--r`); buttons, inputs and selects use 12px (`--r-s`); tags, badges and the main button are pills.
- Core tiles have no shadows or card frames. Depth comes from the tile fill against the matte ground.

## Components

- **Main button**: coral pill, minimum height 44px (`.bt-go`, `.primary`, `#qnext`).
- **Other buttons**: usually borderless, 12px corners, bold label; selected = soft neutral fill.
- **Tiles** (`.sb`, `.box`, `.subj`, `.exam`, `.pomo`, `.card`): `--panel` fill, 16px corners, no shadow or card frame.
- **Navigation** (`scripts/study-nav.js`): flat sidebar; bottom tab bar on narrow screens. Tabs: Home, Practice, Lessons, Flashcards; Workspace (More on phones): Grades, Calendar, Formulas, Archive. Stats, Back up/Restore, AI tutor and other tools left the menu on 1 Dec 2026; their pages still open by link.
- **Flashcard and quiz cards**: 16px corners; borders follow the current component and answer-state treatment.
- **Motion** (17 Dec 2026, block "Motion" at the end of `study-bento.css`): buttons and tiles sink on press and spring back, Today tiles pop in and the goal ring fills, flashcards deal in and flip with a spring, a right answer pops and a wrong one shakes (only right after answering: `.qcard.just`), dialogs rise in. Folding the menu pops the new menu in with plain CSS (`html.sn-tog`), never a view transition: it crashed WebKit in tests (the new version was checked on the owner's iPad on 24 Dec 2026: no freeze). On a page change the menu stays still and the old page is held until the new one is built (at most 0.7 s). Scripts never pass `behavior:'smooth'`: the CSS does it and Reduce Motion turns it off. No entrance animations on lists that re-render with `innerHTML` (they would replay on every sync). All of it is off under `prefers-reduced-motion`.

## Hidden on purpose (owner, 1 Dec 2026)

These are hidden with CSS or removed from the menu; the data and pages stay:
- Cover image and subject cover images; mascot; keyboard hints.
- Ask AI and the AI tutor (removed 5 Dec 2026).
- Pinned formulas panel (the Formulas page has them all; pins stay saved).
- Today: + New word, the quick tools row, the separate Quiz review tile, the Archive row, the separate Exams list (#327).
- Pomodoro background sound and subject pickers.
- Practice: Cram Mode buttons (`?cram=1` still works).

## Do's and Don'ts

Do:
- Use the tokens; check light and dark.
- Keep one main (coral) action per screen.
- Hide before you add. Use plain words.
- Keep tap targets at least 44px on touch screens. iPad landscape is wider than the phone/iPad rules, so sizes for it go in the `@media(hover:none) and (pointer:coarse)` block at the end of `study-bento.css`. A small checkbox keeps its size and grows its tap area with `::before`.

Don't:
- Add shadows to core tiles, card frames, or decorative gradients; keep existing hero and cover gradients. Do not add decorations, emoji tiles or extra fonts. Pictures are real photographs, never emoji (textbook and maths slides: `assets/photos/`, owner, 27 Dec 2026).
- Bring back the ink-manga / e-ink look, Warm paper or Google web fonts.
- Change stored data to change the look.

## Open items

- `study-bento.css` still carries `.warm` tokens that nothing turns on; safe to remove in a cleanup.
- Older stylesheets (`study-world.css`, `study-eink*.css`) are still loaded under Bento; folding them in would make pages lighter but needs careful screenshot checks.

## Language OS (owner, 24 Dec 2026: one style; 25 Dec 2026: its own colour)

Replaces the 11 Dec 2026 exception (game-style look). Language OS has the shapes, lines and font of Study OS; do not bring back a second accent, 3D buttons, rounded fonts, coloured icons, decorative emoji or text heavier than 600.

- **Its one accent is the sky blue of its icon, not coral** (owner, 25 Dec 2026): `#38bdf8` with dark text in dark mode; `#0278b5` with white text in light mode, because white on `#38bdf8` is only 2.1:1. The tokens (`--a10`, `--acc`, `--blue`, `--link`, `--focus`, `--hi`) are set again at the top of `language-os/wordnest-bento.css`; write `var(--a10)` as everywhere else. Red is only for wrong answers and deleting.
- **Pomodoro** (28 Dec 2026): a menu item (a chip on Home on phones) and a small grey countdown in a lesson; "Time's up" is a plain window in the app's own colours, not the red panel of Study OS, because red means wrong here.
- **Loading screen**: `scripts/study-theme.js` shows the `apple-touch-icon` of the page and a ring in `--splash`, so Language OS (and the sign-in page opened from it) shows its own icon and blue.
- What stays its own is **layout and content**: Home as a one-chapter vertical timeline with round step icons, Read with a player fixed at the bottom, one question per screen with a progress bar, pick then Check, and an answer sheet at the bottom. Pictures are real photos, never emoji, and must match the word (25 Dec 2026). Picture choices are three cards side by side at every width, matching is a row of cards on top and a row below (English: six pairs, three cards in a row), and word tiles show their number key when there is a mouse (owner, 13 Dec 2026). Word pictures and the panda in lessons and the HSK 3 plan are content and stay.
- Green and red (`--ok`, `--no`, text `--ok-t`, `--no-t` in `language-os/wordnest-bento.css`, the values Practice uses) mean right / done and wrong only.
- On wide screens the pinyin switch and the theme button sit at the bottom of the side menu; on phones they are in the top bar.
- Files: `wordnest-bento.css` = the shared parts, `wordnest-duo.css` = lessons and games in both languages (the basic `.zg-*` styles are at the top of `wordnest-zh-games.js`). Use no other company's name, mascot or artwork.

## Clean lists (owner, 30 Dec 2026)

On phones a course in Lessons, Practice and Flashcards is one line. Flashcard settings sit behind Options (`details.cardopts`); a browser test must open it before using the buttons.

## Better layout (owner, 30 Dec 2026)

- **Home:** the next exam (`#continue.eb-mode`) is a card with progress and the page's only red button; it opens exactly the questions it counts. Below 1100px Goal, Review due and Streak are a slim row and the Pomodoro is one row.
- **Practice / Flashcards:** under the current course, `StudyToday.chapterRows()` lists chapters with a grey progress bar: next exam's chapters first, the rest behind "N more chapters". Lessons lists the same exam chapters.
- **Drill and Language OS rows** (`.pc.strip`): the whole row opens the page; no separate buttons.
- Check these pages with real-looking data (one live course, some answers): empty sample data hid an overlap once.

# Study OS MCP server for Gemini (read-only)

`study-os-gemini-mcp` lets Gemini (or any MCP client) read the owner's live Study OS progress.

- Reads the synced progress from `vocabloom-progress-cas-prod` through a service binding, **GET only**. It cannot write.
- Reads the public course data (`data/courses/*.js`) from GitHub Pages to name chapters and show question text.
- Data is as fresh as the last cloud sync from any device (the site syncs automatically).
- `GET /export` (Bearer token): every table for the Google Sheet **Study OS data** — Summary, Questions (the whole acc/eco/math bank from `bank.json`, with the student's answer and result), Notes, Tasks, Grades, Exams, Classes.
- `bank.json` is built at deploy by `node scripts/build-question-bank.cjs workers/gemini-mcp/bank.json` (same ids as the course engine; not committed). Redeploy after adding questions.
- `GET /plan` (Bearer token): **ecosystem/v1** open tasks, upcoming exams and the weekly timetable for Life OS (`ecosystem-v1.mjs`, contract in `docs/ecosystem.md`). `GET /digest` also carries `"v":1`.
- `GET /summary` (Bearer token): overview + Language OS progress and focus time (`language-summary.mjs`, 1 Jan 2027) + today's classes as one Markdown page, for the Google Doc script.
- Tools: `get_questions` (whole bank, filter by chapter / wrong / right / unanswered, paged), `get_overview` (exams, per-chapter answered / % right, weak chapters, last practice), `get_wrong_questions` (course, optional chapter, limit), `get_schedule` (exams and the classes on a date).
- Limits: a request over 100,000 characters is refused (413), and a batch may hold at most 10 calls (400).
- The sync key stays inside the Worker. Clients only hold `MCP_READ_TOKEN`. Change the GitHub secret `GEMINI_MCP_TOKEN` and redeploy to revoke every client.
- New clients should send `MCP_READ_TOKEN` as a ****** in the `Authorization` header. The token-in-path form (`/mcp/<token>`) is deprecated but remains enabled by default for existing clients. Set the Worker variable `DISABLE_LEGACY_TOKEN_PATH` to `true` after clients have moved to the header.

## Deploy (owner)

1. Make a random token of 40+ letters and digits (a password manager can generate one). Keep it private.
2. GitHub → repo **Settings → Secrets and variables → Actions → New repository secret**: name `GEMINI_MCP_TOKEN`, value = the token.
3. **Actions → Deploy Gemini MCP Worker (manual) → Run workflow**, type `DEPLOY`. The smoke test checks that it reads data and refuses requests without the token.

## Google Doc for the Gemini app (works in Thailand)

Custom MCP apps in the Gemini app are US + English only (Google Help, Nov 2026), so the Gemini app reads a Google Doc instead:
`study-os-doc.gs` is a Google Apps Script that runs in the owner's Google account. Every 15 minutes it fetches `GET /summary` and `GET /export` (Bearer token) and rewrites a Doc **Study OS live** and a Sheet **Study OS data**. In Gemini: "@Google Drive read my Study OS live doc …". Setup steps are at the top of the script. The token lives only in the script's properties.

## Source code for Gemini (Google Docs)

The same Apps Script can also copy the site's **source code** into Google Docs, once a day at 04:00 Bangkok (only when the repo or the script changed; only changed Docs are written, and a long copy continues by itself). The 15-minute refresh also starts it once a day, so no button has to be pressed; **stopCode** turns it off. It reads the public GitHub repo, so it needs no token.

1. Paste the latest `study-os-doc.gs` into the same Apps Script project (replace the old text) and save.
2. Choose the function **setupCode** and press **Run** (allow external requests if asked).
3. Drive now has **Study OS code – index** plus about 16 code Docs (pages, scripts, scripts (other), wordnest, styles/workers/CI, docs and service worker), each at most 100,000 characters and numbered (1/5), (2/5)… A very large file is split into pieces. Docs from an older layout go to the Drive trash.

**One folder:** the Doc, the Sheet and all code Docs are kept in a Drive folder **Study OS for Gemini**. After pasting this version, run **gatherFiles** once (allow Google Drive access) to move files made earlier; later refreshes keep new files there.

In Gemini: "@Google Drive read Study OS code – index, then open the Doc that has scripts/study-review.js and explain it". Course data, tests, images and the design-tool folder are not copied. Stop with **stopCode**.

## Add to Gemini as an MCP server (US + English accounts, Gemini CLI, other MCP clients)

For new setups, use the Worker endpoint ending in `/mcp` without a token in the URL, and configure the client to send a ****** in the `Authorization` header. The token-in-path URL below is the deprecated setup.

Server URL: `https://study-os-gemini-mcp.kasidit09022550.workers.dev/mcp/<your token>`

- **Gemini app** (only accounts in the US, English, 18+): gemini.google.com → Settings → Connected Apps → Custom apps → Add a custom app.
- **Gemini CLI / other MCP clients**: use the URL above as a Streamable HTTP server, or `https://…/mcp` with header `Authorization: Bearer <token>`.

Treat the URL like a password: anyone with it can read the progress (not change it).

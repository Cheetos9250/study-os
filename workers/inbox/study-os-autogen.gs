/* Study OS automatic questions — Google Apps Script, a second file in the SAME project as study-os-inbox.gs.
 *
 * What it does: once a day it asks Gemini for new multiple-choice questions for the next chapters in the list, checks them
 * with the inbox parser, and saves each good batch as a Markdown file in the Drive folder "Study OS Questions". The inbox
 * (study-os-inbox.gs) then serves them and the course pages add them to Practice. Nothing to do by hand after setup.
 *
 * The Gemini key stays in this project's Script properties (your Google account only). It is never put in GitHub or the site.
 *
 * Setup (once, after the inbox setup works):
 *  1. Open the inbox project on script.google.com → Files → + → Script → name it  autogen  → paste this whole file → Save.
 *  2. Project Settings (gear) → Time zone: (GMT+07:00) Bangkok.
 *     Script properties → Add: GEMINI_API_KEY = your key from aistudio.google.com/apikey.
 *     Optional: AUTOGEN_CHAPTERS = a list split by | to limit the chapters, e.g.  Accounting/06 Inventory|Economics/Macro · GDP
 *     Optional: AUTOGEN_PER_DAY (chapters per day, default 3) and AUTOGEN_N (questions per chapter, default 50).
 *  3. Pick the function  autogenNow  → Run once (allow "connect to an external service"). Check the log and the new file.
 *  4. Pick  setupAutogen  → Run. It starts the daily run at about 05:00. Run it again any time; it never makes two triggers.
 *  Stop: run  stopAutogen , or delete the trigger under Triggers (clock icon).
 */

var AUTOGEN_MODEL = 'gemini-flash-latest';
var AUTOGEN_HOUR = 5;
var AUTOGEN_MIN_ROWS = 5;      // a batch with fewer good questions than this is not saved
var AUTOGEN_AVOID = 60;        // up to this many earlier questions of the chapter are listed as "do not repeat"

/* Same text as docs/gemini-question-prompt.md (tests/inbox-autogen.test.cjs checks it). */
var AUTOGEN_PROMPT = "Write practice questions for my {SUBJECT} course, chapter \"{CHAPTER}\". Make {N} new multiple-choice questions in English.\n\nOutput ONLY a Markdown file in exactly this layout, with nothing before or after it:\n\nSubject: {SUBJECT}\nChapter: {CHAPTER}\n\n---\nQuestion: <the question, one paragraph; put any numbers it needs inside it>\nA) <option>\nB) <option>\nC) <option>\nD) <option>\nAnswer: <one letter, A to D>\nExplanation: <say why the right answer is right only; never explain the wrong options>\n\n---\nQuestion: ...\n\nRules:\n- Exactly 4 options per question, exactly one right. Spread the right answer over A, B, C and D.\n- Subject must be one of: Accounting, Economics, Math for Life, Intermediate Accounting, Business Math.\n- Chapter must be copied exactly from this list. Accounting: 01 Business, 02 Recording, 03 Adjusting, 04 Cycle, 05 Merchandising, 06 Inventory, 07 AIS, 08 Cash, 09 Receivables. Economics: Micro · 002 Economic Way of Thinking, Micro · 003 Demand & Supply, Macro · GDP, Macro · Inflation & CPI, Macro · Business Cycle, Macro · AD–AS, Macro · Growth & Development, Macro · Money & Banking, Macro · Fiscal Policy, Macro · Monetary Policy. Math for Life: 05 Financial Math, 06 Sets & Venn, 07 Prob & Stats. Intermediate Accounting: 01 Assets, 02 Cash, 03 Accounts receivable, 04 Notes receivable, 05 Inventories, 06 Investments, 07 Plant assets, 08 Natural resources, 09 Intangible assets, 10 Investment property (IFRS), 11 Borrowing costs (IFRS). Business Math: 01 Sets, 02 Logic, 03 Real numbers and polynomials, 04 Functions, 05 Exponential and logarithm, 06 Trigonometry, 07 Complex numbers, 08 Matrices, 09 Sequences and series, 10 Interest and annuities, 11 Analytic geometry, 12 Vectors in 3D, 13 Counting, 14 Probability, 15 Statistics, 16 Probability distributions, 17 Limits and continuity, 18 Derivatives, 19 Integrals.\n- Intermediate Accounting uses U.S. GAAP, except the two chapters marked IFRS.\n- A new Chapter line may appear before any question to change the chapter for the questions after it.\n- Do not repeat a question from earlier days; change the situation and the numbers, not just the wording.\n- No tables inside a question or option. Write amounts as plain numbers (for example 12,500).\n- Save the file as {SUBJECT}-{YYYY-MM-DD}.md.\n";

/* Every chapter the inbox accepts: this term first, then the finished subjects. */
var AUTOGEN_ALL = [
  'Intermediate Accounting/01 Assets', 'Intermediate Accounting/02 Cash', 'Intermediate Accounting/03 Accounts receivable', 'Intermediate Accounting/04 Notes receivable',
  'Intermediate Accounting/05 Inventories', 'Intermediate Accounting/06 Investments', 'Intermediate Accounting/07 Plant assets', 'Intermediate Accounting/08 Natural resources',
  'Intermediate Accounting/09 Intangible assets', 'Intermediate Accounting/10 Investment property (IFRS)', 'Intermediate Accounting/11 Borrowing costs (IFRS)',
  'Business Math/01 Sets', 'Business Math/02 Logic', 'Business Math/03 Real numbers and polynomials', 'Business Math/04 Functions',
  'Business Math/05 Exponential and logarithm', 'Business Math/06 Trigonometry', 'Business Math/07 Complex numbers', 'Business Math/08 Matrices',
  'Business Math/09 Sequences and series', 'Business Math/10 Interest and annuities', 'Business Math/11 Analytic geometry', 'Business Math/12 Vectors in 3D',
  'Business Math/13 Counting', 'Business Math/14 Probability', 'Business Math/15 Statistics', 'Business Math/16 Probability distributions',
  'Business Math/17 Limits and continuity', 'Business Math/18 Derivatives', 'Business Math/19 Integrals',
  'Accounting/05 Merchandising', 'Accounting/06 Inventory', 'Accounting/07 AIS', 'Accounting/08 Cash', 'Accounting/09 Receivables',
  'Economics/Macro · GDP', 'Economics/Macro · Inflation & CPI', 'Economics/Macro · Business Cycle', 'Economics/Macro · AD–AS',
  'Economics/Macro · Growth & Development', 'Economics/Macro · Money & Banking', 'Economics/Macro · Fiscal Policy', 'Economics/Macro · Monetary Policy',
  'Math for Life/05 Financial Math', 'Math for Life/06 Sets & Venn', 'Math for Life/07 Prob & Stats',
  'Accounting/01 Business', 'Accounting/02 Recording', 'Accounting/03 Adjusting', 'Accounting/04 Cycle',
  'Economics/Micro · 002 Economic Way of Thinking', 'Economics/Micro · 003 Demand & Supply'
];

function autogenProps_() { return PropertiesService.getScriptProperties(); }

function autogenList_() {
  var own = String(autogenProps_().getProperty('AUTOGEN_CHAPTERS') || '').split('|').map(function (s) { return s.trim(); }).filter(Boolean);
  var list = own.length ? own : AUTOGEN_ALL;
  return list.filter(function (s) { var p = s.split('/'); return p.length === 2 && subjectName(p[0]) && p[1].trim(); });
}

function autogenInt_(name, def, max) {
  var n = parseInt(autogenProps_().getProperty(name), 10);
  return n > 0 ? Math.min(n, max) : def;
}

function autogenDay_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }

function autogenSlug_(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

function autogenFileName_(subject, chapter, day) { return subject + '-' + day + '-' + autogenSlug_(chapter) + '.md'; }

/* Question lines from this chapter's earlier files (newest first), so Gemini can avoid them. */
function autogenEarlier_(dir, subject, chapter) {
  var tail = '-' + autogenSlug_(chapter) + '.md', files = [], it = dir.getFiles(), f, out = [];
  while (it.hasNext()) { f = it.next(); var n = f.getName(); if (n.indexOf(subject + '-') === 0 && n.slice(-tail.length) === tail) files.push(f); }
  files.sort(function (a, b) { return b.getLastUpdated().getTime() - a.getLastUpdated().getTime(); });
  for (var i = 0; i < files.length && out.length < AUTOGEN_AVOID; i++) {
    parse(readFile_(files[i]), {}).rows.forEach(function (r) { if (out.length < AUTOGEN_AVOID) out.push(r.Question); });
  }
  return out;
}

function autogenPrompt_(subject, chapter, n, earlier) {
  var p = AUTOGEN_PROMPT.split('{SUBJECT}').join(subject).split('{CHAPTER}').join(chapter).split('{N}').join(String(n));
  if (earlier.length) p += '\n\nThese questions already exist for this chapter. Do not repeat or reword them:\n' + earlier.map(function (q) { return '- ' + String(q).slice(0, 200); }).join('\n');
  return p;
}

function autogenAsk_(key, prompt) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + AUTOGEN_MODEL + ':generateContent';
  var body = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, maxOutputTokens: 32768 } });
  var last = '';
  for (var attempt = 0; attempt < 2; attempt++) {
    if (attempt) Utilities.sleep(20000);
    var res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: body, muteHttpExceptions: true });
    var code = res.getResponseCode();
    if (code === 200) {
      var j = JSON.parse(res.getContentText()), c = j.candidates && j.candidates[0], parts = (c && c.content && c.content.parts) || [];
      return parts.map(function (x) { return x.text || ''; }).join('');
    }
    last = 'Gemini HTTP ' + code;
    if (!(code === 429 || code >= 500)) break;
  }
  throw new Error(last);
}

/* Remove a ```markdown fence or chatter before the first Subject line. */
function autogenClean_(text) {
  var t = String(text || '').replace(/\r/g, '').replace(/^\s*```[a-z]*\s*\n/i, '').replace(/\n```\s*$/, '');
  var at = t.search(/^Subject:/m);
  return (at > 0 ? t.slice(at) : t).trim() + '\n';
}

/* One chapter: returns a short log line. Saves nothing when the answer does not parse well. */
function autogenOne_(key, dir, entry, n, day) {
  var p = entry.split('/'), subject = subjectName(p[0]), chapter = p[1].trim(), name = autogenFileName_(subject, chapter, day);
  if (dir.getFilesByName(name).hasNext()) return name + ': already there';
  var text = autogenClean_(autogenAsk_(key, autogenPrompt_(subject, chapter, n, autogenEarlier_(dir, subject, chapter))));
  var res = parse(text, { Subject: subject, Chapter: chapter });
  var good = res.rows.filter(function (r) { return r.Subject === subject; });
  if (good.length < AUTOGEN_MIN_ROWS) return name + ': skipped, only ' + good.length + ' good questions (' + res.errors.slice(0, 3).join('; ') + ')';
  dir.createFile(name, text, MimeType.PLAIN_TEXT);
  return name + ': saved ' + good.length + ' questions' + (res.errors.length ? ', ' + res.errors.length + ' dropped' : '');
}

/* The daily run (and the manual test). */
function autogenNow() {
  var key = autogenProps_().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('Add the script property GEMINI_API_KEY first (Project Settings → Script properties).');
  var list = autogenList_(), perDay = autogenInt_('AUTOGEN_PER_DAY', 3, 10), n = autogenInt_('AUTOGEN_N', 50, 60);
  if (!list.length) throw new Error('AUTOGEN_CHAPTERS has no valid Subject/Chapter entries.');
  var props = autogenProps_(), next = (parseInt(props.getProperty('AUTOGEN_NEXT'), 10) || 0) % list.length;
  var dir = folder_(), day = autogenDay_(), log = [], saved = 0;
  for (var i = 0; i < Math.min(perDay, list.length); i++) {
    var entry = list[(next + i) % list.length];
    try { var line = autogenOne_(key, dir, entry, n, day); if (/: saved /.test(line)) saved++; log.push(line); }
    catch (e) { log.push(entry + ': ' + String(e && e.message || e)); }
  }
  props.setProperty('AUTOGEN_NEXT', String((next + Math.min(perDay, list.length)) % list.length));
  if (saved) rebuild_();
  log.forEach(function (l) { Logger.log(l); });
  return log;
}

function stopAutogen() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'autogenNow') ScriptApp.deleteTrigger(t); });
}

function setupAutogen() {
  if (!autogenProps_().getProperty('GEMINI_API_KEY')) throw new Error('Add the script property GEMINI_API_KEY first.');
  stopAutogen();
  ScriptApp.newTrigger('autogenNow').timeBased().everyDays(1).atHour(AUTOGEN_HOUR).create();
  Logger.log('Daily questions start at about ' + AUTOGEN_HOUR + ':00 (' + Session.getScriptTimeZone() + '). Chapters: ' + autogenList_().length);
}

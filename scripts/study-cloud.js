/* Study OS cloud sync for the core pages (Today, Calendar, Practice, …).
   Syncs every course (quiz answers, review schedule, flashcards) and the planner settings
   (studyos.today.v1: exams, plan ticks, timetable) with the owner's own Progress Worker
   (data/config.json → progress_api). Compare-and-set: every write sends If-Match with the revision
   it read, retries on conflict, and merges item by item, so two devices never overwrite each other.
   Local data is always written first by the pages; this script only merges and fills in.
   Storage it adds (not backed up, like the other study-sync-* keys):
   - study-sync-today-base-v1: the planner settings as last synced, for a three-way merge;
   - study-sync-last-v1: time and result of the last sync. */
(function (root) {
  'use strict';
  var PROGRESS_LSK = 'study-sync-progress-key-v1', AUTOK = 'study-sync-auto-v1',
      BASEK = 'study-sync-today-base-v1', LASTK = 'study-sync-last-v1', TODAYK = 'studyos.today.v1', NOTESK = 'studyos.notes.v1',
      MAXB = 340000, HOMEK = 'studyos.home.v1', GRADESK = 'studyos.grades.v1', HBASEK = 'study-sync-home-base-v1', MAXH = 1850000,
      EXCELK = 'studyos.excel.v1', PDFK = 'studyos.pdfsets.v1', TBK = 'studyos.accounting.textbook.progress.v1', EBASEK = 'study-sync-extra-base-v1',
      POMOK = 'studyos.pomolog.v1', JDK = 'studyos.jedrill.v1', FORMK = 'studyos.formulas.v1', HSKK = 'studyos.hskplan.v1', DESKK = 'studyos.desk.v1', SCRATCHK = 'studyos.scratch.v1', SBASEK = 'study-sync-scratch-base-v1';
  var J = function (v) { return JSON.stringify(v === undefined ? null : v); };
  var obj = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };

  /* ---------- pure merges (exported for tests) ---------- */
  /* course progress: the same rules as the course pages' own sync engine, plus the review schedule */
  function mergeCourse(a, b) {
    var A = a.study || {}, B = b.study || {}, out = { study: { ans: {}, ats: {}, rst: 0, known: [], rv: {}, fsrs: {} }, srs: { s: {}, m: { day: 0, newDone: 0 } } };
    var rst = Math.max(A.rst || 0, B.rst || 0); out.study.rst = rst;
    var ids = {}; Object.keys(A.ans || {}).concat(Object.keys(B.ans || {})).forEach(function (id) { ids[id] = 1; });
    Object.keys(ids).forEach(function (id) {
      var ha = A.ans && A.ans[id] !== undefined, hb = B.ans && B.ans[id] !== undefined;
      var ta = (A.ats || {})[id] || 0, tb = (B.ats || {})[id] || 0;
      var useA = ha && (!hb || ta >= tb), t = useA ? ta : tb;
      if (rst && t < rst) return;
      out.study.ans[id] = useA ? A.ans[id] : B.ans[id]; out.study.ats[id] = t;
      var rv = useA ? (A.rv || {})[id] : (B.rv || {})[id]; if (rv) out.study.rv[id] = rv;
      var fs = useA ? (A.fsrs || {})[id] : (B.fsrs || {})[id]; if (fs) out.study.fsrs[id] = fs;
    });
    var known = {}; (A.known || []).concat(B.known || []).forEach(function (k) { known[k] = 1; });
    out.study.known = Object.keys(known);
    var SA = (a.srs || {}).s || {}, SB = (b.srs || {}).s || {};
    Object.keys(SA).concat(Object.keys(SB)).forEach(function (id) {
      var x = SA[id], y = SB[id];
      out.srs.s[id] = !x ? y : !y ? x : ((x.ts || 0) >= (y.ts || 0) ? x : y);
    });
    var MA = (a.srs || {}).m || { day: 0, newDone: 0 }, MB = (b.srs || {}).m || { day: 0, newDone: 0 };
    out.srs.m = MA.day > MB.day ? MA : MB.day > MA.day ? MB : { day: MA.day, newDone: Math.max(MA.newDone || 0, MB.newDone || 0) };
    return out;
  }
  /* three-way merge of one map: keep the side that changed since the last sync; if both changed, this device wins */
  function merge3map(base, local, remote) {
    var out = {}, seen = {}, keys = Object.keys(remote).concat(Object.keys(local));
    keys.forEach(function (k) {
      if (seen[k]) return; seen[k] = 1;
      var hasB = base && Object.prototype.hasOwnProperty.call(base, k), hasL = Object.prototype.hasOwnProperty.call(local, k), hasR = Object.prototype.hasOwnProperty.call(remote, k);
      var b = hasB ? J(base[k]) : null, l = hasL ? J(local[k]) : null, r = hasR ? J(remote[k]) : null;
      if (!hasB) { out[k] = hasL ? local[k] : remote[k]; return; }               // new on one side (or first sync)
      if (!hasL) { if (r !== b) out[k] = remote[k]; return; }                    // deleted here: keep only a remote edit
      if (!hasR) { if (l !== b) out[k] = local[k]; return; }                     // deleted there: keep only a local edit
      out[k] = l === b ? remote[k] : local[k];
    });
    return out;
  }
  /* notes ({key: {text, updated}}): three-way per note; if both devices edited the same note, the newer edit wins */
  function mergeNotes(base, local, remote) {
    var out = merge3map(base, local, remote);
    Object.keys(out).forEach(function (k) {
      var l = local[k], r = remote[k], b = base && base[k];
      if (l && r && J(l) !== J(r) && (!b || (J(l) !== J(b) && J(r) !== J(b))))
        out[k] = String(r.updated || '') > String(l.updated || '') ? r : l;
    });
    return out;
  }
  /* Excel lesson ({done, ans}): three-way per step and per answer */
  function mergeExcel(base, local, remote) {
    var b = obj(base) ? base : {}, out = Object.assign({}, remote, local);
    ['done', 'ans'].forEach(function (k) {
      if (obj(local[k]) || obj(remote[k])) out[k] = merge3map(obj(b[k]) ? b[k] : null, obj(local[k]) ? local[k] : {}, obj(remote[k]) ? remote[k] : {});
    });
    return out;
  }
  /* PDF sets ({sets: {id: {name, n, ans, key, notes, …}}}): per set, then per answer, key entry and page note */
  function mergePdfSets(base, local, remote) {
    var bs = obj(base) && obj(base.sets) ? base.sets : null, ls0 = obj(local.sets) ? local.sets : {}, rs = obj(remote.sets) ? remote.sets : {};
    var sets = merge3map(bs, ls0, rs);
    Object.keys(sets).forEach(function (id) {
      var l = ls0[id], r = rs[id], b = bs && bs[id];
      if (!obj(l) || !obj(r)) return;
      var rest = function (o) { var x = {}; Object.keys(o || {}).forEach(function (k) { if (k !== 'ans' && k !== 'key' && k !== 'notes') x[k] = o[k]; }); return x; };
      var s = merge3map(obj(b) ? rest(b) : null, rest(l), rest(r));
      ['ans', 'key', 'notes'].forEach(function (k) {
        if (obj(l[k]) || obj(r[k])) s[k] = merge3map(obj(b) && obj(b[k]) ? b[k] : null, obj(l[k]) ? l[k] : {}, obj(r[k]) ? r[k] : {});
      });
      sets[id] = s;
    });
    return Object.assign({}, remote, local, { sets: sets });
  }
  /* Textbook answers ({id: {status, notes, updated, je, fs}}): per exercise; if both devices edited it, the newer edit wins */
  function mergeTextbook(base, local, remote) { return mergeNotes(base, local, remote); }
  function byId(list) { var m = {}; (list || []).forEach(function (x) { if (x && x.id) m[x.id] = x; }); return m; }
  function values(m) { return Object.keys(m).map(function (k) { return m[k]; }); }
  /* planner settings: exams and timetable merge per entry id; plan ticks per day; reminders per key */
  function mergeToday(base, local, remote) {
    var b = base || null, out = {};
    ['exams', 'timetable'].forEach(function (k) {
      if (!Array.isArray(remote[k])) { out[k] = local[k]; return; }
      out[k] = values(merge3map(b && Array.isArray(b[k]) ? byId(b[k]) : null, byId(local[k]), byId(remote[k])));
    });
    ['done', 'tasks'].forEach(function (k) {
      out[k] = merge3map(b && obj(b[k]) ? b[k] : null, obj(local[k]) ? local[k] : {}, obj(remote[k]) ? remote[k] : {});
    });
    return out;
  }

  /* Today home (tasks by id, cover/icon, card images per course) and grades (courses by id) */
  function mergeHome(base, local, remote) {
    var b = obj(base) ? base : null, rest = function (o) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (k !== 'tasks' && k !== 'covers') r[k] = o[k]; }); return r; };
    var out = merge3map(b ? rest(b) : null, rest(local), rest(remote));
    if (Array.isArray(local.tasks) || Array.isArray(remote.tasks))
      out.tasks = values(merge3map(b && Array.isArray(b.tasks) ? byId(b.tasks) : null, byId(local.tasks), byId(remote.tasks)));
    if (obj(local.covers) || obj(remote.covers))
      out.covers = merge3map(b && obj(b.covers) ? b.covers : null, obj(local.covers) ? local.covers : {}, obj(remote.covers) ? remote.covers : {});
    return out;
  }
  /* Grades: three-way per course, per item and per field. The Grades page tidies old data when it saves (number text to
     numbers, blanks to defaults, missing ids to i0, i1…; see normItem / normCourse in study-grades.js), so values are
     compared the way the page reads them: tidying is not an edit. The values themselves are kept as they are. */
  function gradeNum(v) { return Number(String(v === undefined || v === null ? '' : v).replace(',', '.')); }
  var blank = function (v) { return v === undefined || v === null || v === ''; };
  var GRADE_READ = {
    weight: function (v) { var n = gradeNum(v); return n >= 0 && n <= 100 ? n : 0; },
    max: function (v) { var n = gradeNum(v); return n > 0 ? n : 100; },
    got: function (v) { var n = gradeNum(v); return !blank(v) && n >= 0 ? n : null; },
    credits: function (v) { var n = gradeNum(v); return n >= 0 && n <= 12 ? n : 3; },
    grade: function (v) { return blank(v) ? null : String(v).trim().toUpperCase(); }
  };
  /* rows by id, in order; a row without an id goes by its place, like on the page, and a repeated id is never dropped */
  function gradeRows(list, prefix) {
    var m = {};
    (Array.isArray(list) ? list : []).forEach(function (x, i) {
      if (!obj(x)) return;
      var k = '#' + (typeof x.id === 'string' && x.id ? x.id.slice(0, 40) : prefix + i);
      while (m[k]) k += '+';
      m[k] = x;
    });
    return m;
  }
  function sameGradeField(k, a, b) {
    if (k === 'items') {
      var x = gradeRows(a, 'i'), y = gradeRows(b, 'i'), ks = Object.keys(x);
      return ks.length === Object.keys(y).length && ks.every(function (id) { return !!y[id] && sameGradeRow(x[id], y[id]); });
    }
    var f = GRADE_READ[k];
    return J(f ? f(a) : a) === J(f ? f(b) : b);
  }
  function sameGradeRow(a, b) {
    return Object.keys(Object.assign({}, a, b)).every(function (k) { return k === 'id' || sameGradeField(k, a[k], b[k]); });
  }
  /* one course or item that both sides have; b is null when it was not in the last sync */
  function mergeGradeRow(b, l, r) {
    var out = {};
    Object.keys(Object.assign({}, r, l)).forEach(function (k) {
      var hasL = Object.prototype.hasOwnProperty.call(l, k), hasR = Object.prototype.hasOwnProperty.call(r, k), useL;
      if (k === 'items' && (Array.isArray(l.items) || Array.isArray(r.items))) { out.items = mergeGradeRows(b && b.items, l.items, r.items, 'i'); return; }
      if (sameGradeField(k, l[k], r[k])) useL = !hasR;
      else if (!b) useL = !blank(l[k]);                                          // no last sync to compare with: a filled field beats an empty one
      else if (sameGradeField(k, l[k], b[k])) useL = false;
      else useL = hasL || sameGradeField(k, r[k], b[k]);                         // both changed: this device wins; removed here: keep only a remote edit
      if (useL ? hasL : hasR) out[k] = useL ? l[k] : r[k];
    });
    return out;
  }
  function mergeGradeRows(base, local, remote, prefix) {
    var B = gradeRows(base, prefix), L = gradeRows(local, prefix), R = gradeRows(remote, prefix), out = [];
    Object.keys(Object.assign({}, R, L)).forEach(function (k) {
      var b = B[k] || null, l = L[k], r = R[k];
      if (l && r) out.push(mergeGradeRow(b, l, r));
      else if (!b || !sameGradeRow(l || r, b)) out.push(l || r);                 // new on one side, or removed on one and edited on the other
    });
    return out;
  }
  function mergeGrades(base, local, remote) {
    var out = Object.assign({}, remote, local);
    if (Array.isArray(local.courses) || Array.isArray(remote.courses))
      out.courses = mergeGradeRows(base && base.courses, local.courses, remote.courses, 'g');
    return out;
  }

  /* Pomodoro history and JE Drill score (18 Nov 2026) travel inside the 'home' document as home._pomolog / home._jedrill
     (the Worker accepts any fields in home, so no redeploy). Counts only grow on each device, so a count both sides
     raised since the last sync adds both gains (base + local gain + remote gain); with no base the larger one wins,
     so nothing is ever counted twice. */
  function addCount(b, l, r, cap) {
    l = Number(l) || 0; r = Number(r) || 0;
    var out = (typeof b === 'number' && l >= b && r >= b) ? l + r - b : Math.max(l, r);
    return cap ? Math.min(cap, out) : out;
  }
  function addMap(b, l, r, cap) {
    var out = {}; b = obj(b) ? b : {}; l = obj(l) ? l : {}; r = obj(r) ? r : {};
    Object.keys(l).concat(Object.keys(r)).forEach(function (k) { if (!(k in out)) out[k] = addCount(typeof b[k] === 'number' ? b[k] : undefined, l[k], r[k], cap); });
    return out;
  }
  function mergePomolog(base, local, remote) {
    var b = obj(base) ? base : {}, l = obj(local) ? local : {}, r = obj(remote) ? remote : {}, out = Object.assign({}, r, l);
    out.days = addMap(b.days, l.days, r.days, 1440);
    if (obj(l.bySub) || obj(r.bySub)) {
      var bs = obj(b.bySub) ? b.bySub : {}, ls2 = obj(l.bySub) ? l.bySub : {}, rs = obj(r.bySub) ? r.bySub : {};
      out.bySub = {};
      Object.keys(ls2).concat(Object.keys(rs)).forEach(function (d) { if (!out.bySub[d]) out.bySub[d] = addMap(bs[d], ls2[d], rs[d], 1440); });
    }
    if (obj(l.logs) || obj(r.logs)) {
      var ll = obj(l.logs) ? l.logs : {}, rl = obj(r.logs) ? r.logs : {};
      out.logs = {};
      Object.keys(ll).concat(Object.keys(rl)).forEach(function (d) {
        if (out.logs[d]) return; var seen = {}, list = [];
        (Array.isArray(ll[d]) ? ll[d] : []).concat(Array.isArray(rl[d]) ? rl[d] : []).forEach(function (x) { if (!obj(x)) return; var k = x.t + '|' + x.n; if (!seen[k]) { seen[k] = 1; list.push(x); } });
        out.logs[d] = list.sort(function (a, c) { return a.t - c.t; }).slice(-40);
      });
    }
    var le = Math.max(Number(l.lastEnd) || 0, Number(r.lastEnd) || 0); if (le) out.lastEnd = le; else delete out.lastEnd;
    return out;
  }
  function mergeJEDrill(base, local, remote) {
    var b = obj(base) ? base : {}, l = obj(local) ? local : {}, r = obj(remote) ? remote : {}, out = { days: {}, tpl: {} };
    var bd = obj(b.days) ? b.days : {}, ld = obj(l.days) ? l.days : {}, rd = obj(r.days) ? r.days : {};
    Object.keys(ld).concat(Object.keys(rd)).forEach(function (d) {
      if (out.days[d]) return; var x = bd[d] || {}, y = ld[d] || {}, z = rd[d] || {};
      var a = addCount(typeof x.a === 'number' ? x.a : undefined, y.a, z.a, 10000), c = addCount(typeof x.c === 'number' ? x.c : undefined, y.c, z.c, 10000);
      out.days[d] = { a: a, c: Math.min(a, c) };
    });
    var bt = obj(b.tpl) ? b.tpl : {}, lt = obj(l.tpl) ? l.tpl : {}, rt = obj(r.tpl) ? r.tpl : {};
    Object.keys(lt).concat(Object.keys(rt)).forEach(function (k) {
      if (out.tpl[k]) return; var x = Array.isArray(bt[k]) ? bt[k] : [], y = Array.isArray(lt[k]) ? lt[k] : [], z = Array.isArray(rt[k]) ? rt[k] : [];
      var n = addCount(typeof x[0] === 'number' ? x[0] : undefined, y[0], z[0]), ok = addCount(typeof x[1] === 'number' ? x[1] : undefined, y[1], z[1]);
      out.tpl[k] = [n, Math.min(n, ok)];
    });
    return out;
  }

  /* Own formulas, the HSK exam date and the Desk's own events (19 Dec 2026) also ride in the 'home' document
     (home._formulas / home._hskplan / home._desk = {events}); the Worker keeps any field in home, so no redeploy.
     Everything is merged item by item against the last synced copy, like tasks. Desk city, pages and options stay per device. */
  function mergeFormulas(base, local, remote) {
    var b = obj(base) ? base : null, l = obj(local) ? local : {}, r = obj(remote) ? remote : {}, out = {};
    Object.keys(l).concat(Object.keys(r)).forEach(function (k) {
      if (k in out) return;
      var bk = b && Array.isArray(b[k]) ? byId(b[k]) : null;
      out[k] = values(merge3map(bk, byId(Array.isArray(l[k]) ? l[k] : []), byId(Array.isArray(r[k]) ? r[k] : [])));
    });
    return out;
  }
  function mergeDeskEvents(base, local, remote) {
    return values(merge3map(Array.isArray(base) ? byId(base) : null, byId(local), byId(remote))).slice(0, 300);
  }
  function splitExtra(h) {
    var out = {}, x = obj(h) ? h : {};
    Object.keys(x).forEach(function (k) { if (k !== '_formulas' && k !== '_hskplan' && k !== '_desk') out[k] = x[k]; });
    return { rest: out, formulas: obj(x._formulas) ? x._formulas : null, hsk: obj(x._hskplan) ? x._hskplan : null, desk: obj(x._desk) ? x._desk : null };
  }

  /* home document → {home without the extra fields, pomolog, jedrill} */
  function splitHome(h) {
    var out = {}, x = obj(h) ? h : {};
    Object.keys(x).forEach(function (k) { if (k !== '_pomolog' && k !== '_jedrill') out[k] = x[k]; });
    return { home: out, pomolog: obj(x._pomolog) ? x._pomolog : null, jedrill: obj(x._jedrill) ? x._jedrill : null };
  }

  /* ---------- browser part ---------- */
  if (typeof window === 'undefined') { module.exports = { mergeCourse: mergeCourse, mergeToday: mergeToday, merge3map: merge3map, mergeNotes: mergeNotes, mergeHome: mergeHome, mergeGrades: mergeGrades, mergeExcel: mergeExcel, mergePdfSets: mergePdfSets, mergeTextbook: mergeTextbook, mergePomolog: mergePomolog, mergeFormulas: mergeFormulas, mergeDeskEvents: mergeDeskEvents, splitExtra: splitExtra, mergeJEDrill: mergeJEDrill, splitHome: splitHome }; return; }
  var T = root.StudyToday;
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };
  var api = '', ready = null, busy = false, dirtyTimer = null, status = null, listeners = [];
  function cfg() {
    if (ready) return ready;
    ready = fetch((root.STUDY_BASE || '') + 'data/config.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
      var original = String(j.api || '').replace(/\/+$/, ''), next = String(j.progress_api || '').replace(/\/+$/, '');
      api = next && next !== original ? next : '';                                  // never the legacy study-api Worker
      return api;
    }).catch(function () { return ''; });
    return ready;
  }
  function key() {
    try { var e = JSON.parse(ls.get(PROGRESS_LSK) || 'null'); return e && e.endpoint === api && typeof e.key === 'string' && !(e.exp && e.exp < Date.now()) ? e.key.trim() : ''; }
    catch (e) { return ''; }
  }
  /* a computer signed in with "Approve from iPad" holds a 12-hour session token (pst_…) instead of the key */
  function isSession() { return /^pst_/.test(key()); }
  function sessionEnd() { try { var e = JSON.parse(ls.get(PROGRESS_LSK) || 'null'); return e && e.exp || 0; } catch (x) { return 0; } }
  function post(path, hdr, body) {
    return fetch(api + path, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, hdr || {}), body: J(body || {}), cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); });
  }
  /* Sign in with Google (owner, 3 Dec 2026): the Worker says which Google app to use (GET /auth/google/config);
     the Google button gives an ID token, the Worker checks it is the owner's address and returns a 30-day session token. */
  var gcid = null;
  function googleCfg() { if (gcid !== null) return Promise.resolve(gcid); return fetch(api + '/auth/google/config', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { gcid = /\.apps\.googleusercontent\.com$/.test(j.clientId || '') ? j.clientId : ''; return gcid; }, function () { return ''; }); }
  function gsiLoad() { return new Promise(function (ok, no) { if (root.google && root.google.accounts && root.google.accounts.id) return ok(); var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = function () { ok(); }; s.onerror = no; document.head.appendChild(s); }); }
  /* name and picture from the Google sign-in, for the account button only (screen info, not study data; removed on Sign out) */
  var ACCT = 'studyos.account.v1';
  function acct() { try { var a = JSON.parse(localStorage.getItem(ACCT) || '{}') || {}; return { name: String(a.name || '').slice(0, 60), picture: /^https:\/\/lh\d\.googleusercontent\.com\//.test(a.picture || '') ? a.picture : '' }; } catch (e) { return { name: '', picture: '' }; } }
  function setAcct(a) { try { localStorage.setItem(ACCT, J({ name: String(a && a.name || '').slice(0, 60), picture: String(a && a.picture || '').slice(0, 400) })); } catch (e) {} }
  function googleSignIn(credential) {
    return cfg().then(function () { return post('/auth/google', {}, { credential: credential || '' }); }).then(function (j) {
      if (j.status === 200 && /^pst_[a-f0-9]{64}$/.test(j.token || '')) {
        ls.set(PROGRESS_LSK, J({ endpoint: api, key: j.token, exp: j.expires })); ls.set(AUTOK, '1');
        note(true, 'signed in with Google'); return { ok: true, sync: syncAll('google') };
      }
      note(false, j.error || 'Google sign-in failed'); return { ok: false, error: j.error || 'Google sign-in failed' };
    }, function () { note(false, 'offline'); return { ok: false, error: 'Offline. Try again.' }; });
  }
  function signinUrl() { return (root.STUDY_BASE || '') + 'pages/signin.html?next=' + encodeURIComponent((location.pathname.replace(/^.*\/study-os\//, '').replace(/^\//, '') || 'index.html') + location.search); }
  function googleClientId() { return cfg().then(function () { return api ? googleCfg() : ''; }); }
  function googleButton(el, done, ready) {
    ready = ready || function () {};
    if (!el) return;
    cfg().then(function () { return api ? googleCfg() : ''; }).then(function (id) {
      if (!id) return ready(false);
      return gsiLoad().then(function () {
        root.google.accounts.id.initialize({ client_id: id, auto_select: false, cancel_on_tap_outside: true, callback: function (resp) {
          post('/auth/google', {}, { credential: resp && resp.credential || '' }).then(function (j) {
            if (j.status === 200 && /^pst_[a-f0-9]{64}$/.test(j.token || '')) {
              ls.set(PROGRESS_LSK, J({ endpoint: api, key: j.token, exp: j.expires })); ls.set(AUTOK, '1');
              note(true, 'signed in with Google'); done(syncAll('google'));
            } else { note(false, j.error || 'Google sign-in failed'); done(null); }
          }, function () { note(false, 'offline'); done(null); });
        } });
        root.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.max(200, Math.min(400, el.clientWidth || 400)) });
        ready(true);
      });
    }).catch(function () { ready(false); });
  }
  var pairing = null;                                                         // {code, expires} while this computer waits
  function pairStart(onChange) {
    return post('/pair/start').then(function (j) {
      if (j.status !== 201) { note(false, j.error || 'could not start sign-in'); return null; }
      pairing = { code: j.code, expires: j.expires }; onChange();
      return new Promise(function (done) {
        (function poll() {
          if (!pairing || Date.now() > pairing.expires) { pairing = null; onChange(); return done(null); }
          post('/pair/poll', { 'X-Pair-Poll': j.poll }).then(function (r) {
            if (r.status === 200 && r.token) {
              pairing = null;
              ls.set(PROGRESS_LSK, J({ endpoint: api, key: r.token, exp: r.expires })); ls.set(AUTOK, '1');
              onChange(); done(syncAll('pair'));
            } else if (r.status === 202) setTimeout(poll, 2000);
            else { pairing = null; onChange(); done(null); }
          }, function () { setTimeout(poll, 4000); });
        })();
      });
    }, function () { note(false, 'offline'); return null; });
  }
  function approve(pre) {
    var c = '';
    try { c = (root.prompt('Type the 6-digit code shown on the computer.', pre || '') || '').replace(/\D/g, ''); } catch (e) {}
    if (!c) return Promise.resolve(null);
    return post('/pair/approve', { 'X-Sync-Key': key() }, { code: c }).then(function (j) {
      note(j.status === 200, j.status === 200 ? 'computer approved until ' + new Date(j.expires).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : (j.error || 'code not found'));
    });
  }
  function revoke() {
    return post('/pair/revoke', { 'X-Sync-Key': key() }).then(function (j) { note(j.status === 200, j.status === 200 ? 'signed out ' + (j.revoked || 0) + ' computer(s)' : (j.error || 'failed')); });
  }
  function logout() {
    var t = key();
    try { localStorage.removeItem(PROGRESS_LSK); localStorage.removeItem(ACCT); } catch (e) {}
    note(true, 'signed out of this computer');
    /* after Sign out, go straight to the sign-in page (owner, 3 Dec 2026) */
    var dl = document.getElementById('cloudDlg'); if (dl && dl.open) dl.close();
    var toLogin = function () { location.replace(signinUrl()); };
    return post('/pair/logout', { 'X-Sync-Key': t }).then(toLogin, toLogin);
  }
  var autoOn = function () { var v = ls.get(AUTOK); if (v === null && key()) { ls.set(AUTOK, '1'); return true; } return v === '1'; };
  function last() { try { return JSON.parse(ls.get(LASTK) || 'null'); } catch (e) { return null; } }
  function note(ok, msg) { status = { t: Date.now(), ok: ok, msg: msg || '' }; ls.set(LASTK, J(status)); listeners.forEach(function (f) { try { f(status); } catch (e) {} }); }
  function subjects() {
    var list = [{ id: 'today' }];
    (T ? T.COURSES.concat(T.LANGS) : []).forEach(function (c) { if (c.key && c.mark) list.push({ id: c.key, mark: c.mark }); });
    list.push({ id: 'home' });                                                // last: a server without it (404) is skipped
    list.push({ id: 'scratch' });                                             // Apple Pencil drawings (404 until the Worker has the subject)
    list.push({ id: 'extra' });                                               // Excel, PDF sets, textbook answers (404 until the Worker is redeployed)
    return list;
  }
  function readCourse(s) {
    var rs = ls.get('study-' + s.id), rf = ls.get(s.mark + '-srs'), st = {}, sr = {};
    try { st = JSON.parse(rs || '{}') || {}; } catch (e) {}
    try { sr = JSON.parse(rf || '{}') || {}; } catch (e) {}
    return { raw: J([rs, rf]), st: st, sr: sr,
      value: { study: { ans: st.ans || {}, ats: st.ats || {}, rst: st.rst || 0, known: st.known || [], rv: st.rv || {}, fsrs: st.fsrs || {} }, srs: { s: sr.s || {}, m: sr.m || { day: 0, newDone: 0 } } } };
  }
  /* a failed write stops the sync before the merge base moves on, or the missing items would read as deleted next time */
  function keep(k, v) { if (!ls.set(k, v)) throw Error('storage is full on this device'); }
  function writeCourse(s, cur, merged) {
    var st = Object.assign({}, cur.st, { ans: merged.study.ans, ats: merged.study.ats, rst: merged.study.rst, known: merged.study.known, rv: merged.study.rv, fsrs: merged.study.fsrs });
    var sr = Object.assign({}, cur.sr, { s: merged.srs.s, m: merged.srs.m });
    if (J(cur.value.study) !== J(merged.study)) keep('study-' + s.id, J(st));
    if (J(cur.value.srs) !== J(merged.srs) && (Object.keys(merged.srs.s).length || cur.sr.s)) keep(s.mark + '-srs', J(sr));
  }
  function syncOne(s) {
    var url = api + '/progress/' + s.id, hdr = { 'X-Sync-Key': key(), 'Content-Type': 'application/json' }, attempt = 0;
    function round() {
      if (++attempt > 6) throw Error('data kept changing; try again');
      return fetch(url, { headers: hdr, cache: 'no-store' }).then(function (r) {
        if (r.status === 401) { var e = Error('wrong sync key'); e.auth = true; throw e; }
        if (r.status === 404 && (s.id === 'home' || s.id === 'extra' || s.id === 'scratch')) return false; // Worker not updated yet: skip this subject
        if (r.status === 404 && (s.id === 'iacc' || s.id === 'bmath')) return false; // Term 2 courses (24 Dec 2026): progress stays on this device until the Worker has them
        if (!r.ok) throw Error('read failed (HTTP ' + r.status + ')');
        var rev = r.headers.get('X-Sync-Revision') || '';
        if (!/^"[0-9]+"$/.test(rev)) throw Error('server sent no revision; nothing was written');
        return r.json().then(function (remote) {
          if (!obj(remote)) throw Error('server data is invalid');
          var cur, body, after;
          if (s.id === 'scratch') {
            /* Pencil strokes per question: three-way merge by question id (the newer edit on this device wins a clash) */
            var sraw = ls.get(SCRATCHK), sl = {}, sb = null;
            try { var ps = JSON.parse(sraw || '{}'); if (obj(ps)) sl = ps; } catch (e) {}
            try { sb = JSON.parse(ls.get(SBASEK) || 'null'); } catch (e) {}
            var sm = merge3map(obj(sb) ? sb : null, sl, obj(remote.scratch) ? remote.scratch : {});
            body = { scratch: sm };
            if (new TextEncoder().encode(J(body)).length > MAXH) throw Error('Pencil drawings are over 1.8 MB, too large to sync');
            after = function () {
              if (ls.get(SCRATCHK) !== sraw) return 'retry';
              var ch = false;
              if (J(sl) !== J(sm)) { keep(SCRATCHK, J(sm)); ch = true; }
              keep(SBASEK, J(sm));
              return ch;
            };
          } else if (s.id === 'extra') {
            var raws = [EXCELK, PDFK, TBK].map(function (k) { return ls.get(k); }), lv = raws.map(function (x) { try { var p = JSON.parse(x || '{}'); return obj(p) ? p : {}; } catch (e) { return {}; } }), eb = null;
            try { eb = JSON.parse(ls.get(EBASEK) || 'null'); } catch (e) {}
            eb = obj(eb) ? eb : {};
            var mx = mergeExcel(eb.excel, lv[0], obj(remote.excel) ? remote.excel : {});
            var mp = mergePdfSets(eb.pdfsets, lv[1], obj(remote.pdfsets) ? remote.pdfsets : {});
            var mt = mergeTextbook(obj(eb.textbook) ? eb.textbook : null, lv[2], obj(remote.textbook) ? remote.textbook : {});
            body = { excel: mx, pdfsets: mp, textbook: mt };
            if (new TextEncoder().encode(J(body)).length > MAXH) throw Error('Excel, PDF set and textbook answers are over 1.8 MB, too large to sync');
            after = function () {
              if ([EXCELK, PDFK, TBK].some(function (k, i) { return ls.get(k) !== raws[i]; })) return 'retry';
              var ch = false;
              [[EXCELK, mx, 0], [PDFK, mp, 1], [TBK, mt, 2]].forEach(function (x) {
                if (J(lv[x[2]]) !== J(x[1]) && (raws[x[2]] || Object.keys(x[1]).length)) { keep(x[0], J(x[1])); ch = true; }
              });
              keep(EBASEK, J(body));
              return ch;
            };
          } else if (s.id === 'home') {
            var hraw = ls.get(HOMEK), graw = ls.get(GRADESK), praw = ls.get(POMOK), jraw = ls.get(JDK), fraw = ls.get(FORMK), kraw = ls.get(HSKK), draw = ls.get(DESKK), lh = {}, lg = {}, lp = {}, lj = {}, lf = {}, lk = {}, ld = {}, hb = null;
            try { var ph = JSON.parse(hraw || '{}'); if (obj(ph)) lh = ph; } catch (e) {}
            try { var pg = JSON.parse(graw || '{}'); if (obj(pg)) lg = pg; } catch (e) {}
            try { var pp = JSON.parse(praw || '{}'); if (obj(pp)) lp = pp; } catch (e) {}
            try { var pj = JSON.parse(jraw || '{}'); if (obj(pj)) lj = pj; } catch (e) {}
            try { var pf = JSON.parse(fraw || '{}'); if (obj(pf)) lf = pf; } catch (e) {}
            try { var pk = JSON.parse(kraw || '{}'); if (obj(pk)) lk = pk; } catch (e) {}
            try { var pd = JSON.parse(draw || '{}'); if (obj(pd)) ld = pd; } catch (e) {}
            try { hb = JSON.parse(ls.get(HBASEK) || 'null'); } catch (e) {}
            var bx = splitExtra(hb && hb.home), rx = splitExtra(remote.home);
            var bs = splitHome(bx.rest), rs = splitHome(rx.rest);
            var mh = mergeHome(hb && hb.home ? bs.home : null, splitHome(lh).home, rs.home);
            var mg = mergeGrades(hb && obj(hb.grades) ? hb.grades : null, lg, obj(remote.grades) ? remote.grades : {});
            var mpo = mergePomolog(bs.pomolog, lp, rs.pomolog), mjd = mergeJEDrill(bs.jedrill, lj, rs.jedrill);
            var mf = mergeFormulas(bx.formulas, lf, rx.formulas), mk = merge3map(bx.hsk, lk, rx.hsk || {}),
                mde = mergeDeskEvents(bx.desk && bx.desk.events, Array.isArray(ld.events) ? ld.events : [], rx.desk && Array.isArray(rx.desk.events) ? rx.desk.events : []);
            var hx = Object.assign({}, mh);
            if (fraw || rx.formulas) hx._formulas = mf;
            if (kraw || rx.hsk) hx._hskplan = mk;
            if ((ld.events && ld.events.length) || (rx.desk && rx.desk.events && rx.desk.events.length) || (bx.desk && bx.desk.events && bx.desk.events.length)) hx._desk = { events: mde };
            if (praw || rs.pomolog) hx._pomolog = mpo;
            if (jraw || rs.jedrill) hx._jedrill = mjd;
            body = { home: hx, grades: mg };
            if (new TextEncoder().encode(J(body)).length > MAXH) throw Error('cover and card images are too big to sync (over 1.8 MB); use an image link for big GIFs');
            after = function () {
              if (ls.get(HOMEK) !== hraw || ls.get(GRADESK) !== graw || ls.get(POMOK) !== praw || ls.get(JDK) !== jraw || ls.get(FORMK) !== fraw || ls.get(HSKK) !== kraw || ls.get(DESKK) !== draw) return 'retry';
              var ch = false;
              if (J(lh) !== J(mh)) { keep(HOMEK, J(mh)); ch = true; }
              if (hx._pomolog && J(lp) !== J(mpo)) { keep(POMOK, J(mpo)); ch = true; }
              if (hx._jedrill && J(lj) !== J(mjd)) { keep(JDK, J(mjd)); ch = true; }
              if (hx._formulas && J(lf) !== J(mf)) { keep(FORMK, J(mf)); ch = true; }
              if (hx._hskplan && J(lk) !== J(mk)) { keep(HSKK, J(mk)); ch = true; }
              if (hx._desk && J(ld.events || []) !== J(mde)) { keep(DESKK, J(Object.assign({}, ld, { events: mde }))); ch = true; }
              if (J(lg) !== J(mg) && (graw || Object.keys(mg).length)) { keep(GRADESK, J(mg)); ch = true; }
              keep(HBASEK, J(body));
              return ch;
            };
          } else if (s.id === 'today') {
            var raw = ls.get(TODAYK), local = T.loadSettings(raw), base = null, nraw = ls.get(NOTESK), lnotes = {};
            try { base = JSON.parse(ls.get(BASEK) || 'null'); } catch (e) {}
            try { var pn = JSON.parse(nraw || '{}'); if (obj(pn)) lnotes = pn; } catch (e) {}
            var rt = obj(remote.today) ? remote.today : {};
            var merged = mergeToday(base, local, rt);
            var notes = mergeNotes(base && obj(base.notes) ? base.notes : null, lnotes, obj(rt.notes) ? rt.notes : {});
            body = { today: Object.assign({}, merged, { notes: notes }) };
            if (new TextEncoder().encode(J(body)).length > MAXB) throw Error('planner and notes are over 340 KB, too large to sync');
            after = function () {
              if (ls.get(TODAYK) !== raw || ls.get(NOTESK) !== nraw) return 'retry';
              var ch = false;
              if (J(local) !== J(merged)) { keep(TODAYK, J(merged)); ch = true; }
              if (J(lnotes) !== J(notes)) { keep(NOTESK, J(notes)); ch = true; }
              keep(BASEK, J(body.today));
              return ch;
            };
          } else {
            cur = readCourse(s);
            var m2 = mergeCourse(cur.value, remote);
            body = m2;
            after = function () { if (readCourse(s).raw !== cur.raw) return 'retry'; writeCourse(s, cur, m2); return J(cur.value) !== J(m2); };
          }
          var same = J(remote) === J(body);
          var put = same ? Promise.resolve({ ok: true, status: 200 }) : fetch(url, { method: 'PUT', headers: Object.assign({ 'If-Match': rev }, hdr), body: J(body) });
          return put.then(function (p) {
            if (p.status === 409 || p.status === 412) return round();
            if (!p.ok) throw Error('write failed (HTTP ' + p.status + ')');
            var res = after();
            if (res === 'retry') return round();                               // this device changed meanwhile: merge again
            return res;
          });
        });
      });
    }
    return round();
  }
  function syncAll(why) {
    return cfg().then(function () {
      if (!api || !key() || busy || !T) return null;
      busy = true;
      var list = subjects(), changed = [], i = 0;
      function step() {
        if (i >= list.length) return null;
        var s = list[i++];
        return syncOne(s).then(function (c) { if (c) changed.push(s.id); return step(); });
      }
      return step().then(function () {
        busy = false; note(true);
        if (changed.length) try { root.dispatchEvent(new CustomEvent('studycloud:applied', { detail: { subjects: changed, why: why } })); } catch (e) {}
        return changed;
      }, function (e) {
        busy = false;
        if (e && e.auth) try { localStorage.removeItem(PROGRESS_LSK); } catch (x) {}
        note(false, String(e && e.message || e));
        return null;
      });
    });
  }
  function setKey() {
    var k = '';
    try { k = (root.prompt('Paste your sync key (the PROGRESS_SYNC_KEY you saved in GitHub).\n\nUse the same key on every device. It is stored only in this browser.') || '').trim(); } catch (e) {}
    if (!k) return Promise.resolve(null);
    if (!ls.set(PROGRESS_LSK, J({ endpoint: api, key: k }))) { note(false, 'could not save the key on this device'); return Promise.resolve(null); }
    ls.set(AUTOK, '1');                                                       // the owner asked for automatic sync
    return syncAll('key');
  }
  function dirty() { if (!autoOn()) return; clearTimeout(dirtyTimer); dirtyTimer = setTimeout(function () { syncAll('change'); }, 15000); }
  function ago(t) { var s = Math.round((Date.now() - t) / 1000); return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function label() {
    if (!api) return 'Cloud sync is not set up yet';
    if (pairing) return 'Waiting for approval…';
    if (!key()) return 'Sync key not set on this device';
    var l = status || last();
    if (busy) return 'Syncing…';
    if (!l) return autoOn() ? 'Auto sync on' : 'Auto sync off';
    return l.ok ? (l.msg ? l.msg.charAt(0).toUpperCase() + l.msg.slice(1) : 'Synced ' + ago(l.t)) : 'Sync failed: ' + l.msg;
  }
  /* small dialog opened from the nav's Cloud sync button */
  function open(start) {
    var other = start === 'other';
    cfg().then(function () {
      /* not signed in: never show the old box; the sign-in page is the only way in (owner, 3 Dec 2026) */
      if (api && !key() && !other && start !== 'pair' && !/\/pages\/signin\.html$/.test(location.pathname)) { location.replace(signinUrl()); return; }
      var d = document.getElementById('cloudDlg');
      if (!d) {
        d = document.createElement('dialog'); d.id = 'cloudDlg';
        d.setAttribute('aria-labelledby', 'cloudTitle');
        d.style.cssText = 'max-width:min(380px,calc(100vw - 32px));border:0;border-radius:22px;box-shadow:0 12px 40px rgba(0,0,0,.25);padding:22px 20px 18px;background:var(--panel,#fff);color:var(--text,#111);font:500 14px/1.5 var(--ui,system-ui)';
        document.body.appendChild(d);
        d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
      }
      var btn = 'min-height:44px;padding:0 14px;border:2.5px solid var(--ink,#111);border-radius:8px;background:var(--panel,#fff);color:var(--text,#111);font:700 14px var(--ui,system-ui);cursor:pointer';
      function paint() {
        var has = !!(api && key());
        var pillB = btn + ';width:100%;border:0;border-radius:999px;min-height:48px;font-size:14px';
        d.innerHTML = (other && !has) ? '<h2 id="cloudTitle" style="margin:0 0 14px;font:700 20px var(--ui,system-ui);text-align:center">Sign in another way</h2>'
          + (pairing ? '<p style="margin:0 0 6px;font-weight:600;text-align:center">We sent a sign-in request to your iPad.</p><p style="margin:0 0 6px;text-align:center">Open Study OS on your iPad and tap <b>Approve</b>.</p><p aria-live="polite" style="margin:0 0 14px;font-size:14px;color:var(--muted,#555);text-align:center">Code ' + pairing.code.slice(0, 3) + ' ' + pairing.code.slice(3) + ' · waiting…</p>'
            : '<div style="display:grid;gap:10px"><button type="button" data-a="pair" style="' + pillB + ';background:var(--text,#111);color:var(--bg,#fff)">Approve from iPad</button><button type="button" data-a="key" style="' + pillB + ';background:var(--panel-2,#eaeef6);color:var(--text,#111)">Use a sync key</button></div>')
          + '<button type="button" data-a="close" style="' + btn + ';width:100%;border:0;background:none;margin-top:8px;color:var(--muted,#555)">Cancel</button>'
          : '<h2 id="cloudTitle" style="margin:0 0 6px;font:700 20px var(--num,serif)">Account</h2>' + (function () { var a = acct(); return has && a.name ? '<p style="margin:0 0 4px;font-weight:600">' + a.name.replace(/</g, '&lt;') + '</p>' : ''; })()
          + '<p id="cloudMsg" role="status" style="margin:0 0 12px;color:var(--muted,#555)">' + label().replace(/</g, '&lt;') + '</p>'
          + (api && has ? '' : api ? '<p style="margin:0 0 14px;font-size:14px;color:var(--muted,#555)">Quiz answers, review schedule, flashcards, notes, exams, plan ticks, the timetable, tasks, grades and the cover, icon and card images sync automatically: when a page opens, after changes and every few minutes.</p>' : '<p style="margin:0 0 14px;font-size:14px;color:var(--muted,#555)">The sync server has not been switched on for this site yet.</p>')
          + (pairing ? '<p style="margin:0 0 6px;font-weight:600">We sent a sign-in request to your iPad.</p><p style="margin:0 0 6px">Open Study OS on your iPad and tap <b>Approve</b>.</p><p aria-live="polite" style="margin:0 0 14px;font-size:14px;color:var(--muted,#555)">Code ' + pairing.code.slice(0, 3) + ' ' + pairing.code.slice(3) + ' · waiting…</p>' : '')
          + (has && isSession() ? '<p style="margin:0 0 14px;font-size:14px;color:var(--muted,#555)">Signed in until ' + (sessionEnd() - Date.now() > 86400000 ? new Date(sessionEnd()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : new Date(sessionEnd()).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })) + '. Sign out before you leave a shared computer.</p>' : '')
          + '<div style="display:flex;flex-wrap:wrap;gap:8px">'
          + (api ? (has ? ''
              + (isSession() ? '<button type="button" data-a="logout" style="' + btn + '">Sign out</button>' : '<button type="button" data-a="approve" style="' + btn + '">Approve a computer</button><button type="button" data-a="revoke" style="' + btn + '">Sign out all computers</button><button type="button" data-a="key" style="' + btn + '">Change key</button>')
            : pairing ? '' : '<a id="gsiGo" href="' + (root.STUDY_BASE || '') + 'pages/signin.html?go=1&next=' + encodeURIComponent((location.pathname.replace(/^.*\/study-os\//, '').replace(/^\//, '') || 'index.html') + location.search) + '" style="' + btn + ';flex-basis:100%;display:flex;align-items:center;justify-content:center;border-radius:999px;text-decoration:none;background:var(--ink,#111);color:var(--paper,#fff)">Continue with Google</a><details style="flex-basis:100%"><summary style="cursor:pointer;min-height:40px;font-size:14px;color:var(--muted,#555)">Other ways to sign in</summary><div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 4px"><button type="button" data-a="pair" style="' + btn + ';background:var(--ink,#111);color:var(--paper,#fff)">Sign in from iPad</button><button type="button" data-a="key" style="' + btn + '">Set sync key</button></div></details>') : '')
          + '<button type="button" data-a="close" style="' + btn + '">Close</button></div>';
        d.querySelectorAll('button').forEach(function (b) {
          b.onclick = function () {
            var a = b.getAttribute('data-a');
            if (a === 'close') { pairing = null; return d.close(); }
            if (a === 'auto') { ls.set(AUTOK, autoOn() ? '0' : '1'); return paint(); }
            var p = a === 'key' ? setKey() : a === 'pair' ? pairStart(paint) : a === 'approve' ? approve() : a === 'revoke' ? revoke() : a === 'logout' ? logout() : syncAll('manual');
            paint(); p.then(paint);
          };
        });
      }
      paint();
      if (d.showModal && !d.open) d.showModal(); else d.setAttribute('open', '');
      if (start === 'pair' && api && !key() && !pairing) pairStart(paint).then(paint);
      else if (start && start.approve !== undefined && key() && !isSession()) approve(start.approve).then(paint);
    });
  }
  /* for scripts/study-note-images.js: the Worker address and key, only when sync is set up on this device */
  function creds() { return cfg().then(function () { return api && key() ? { api: api, key: key() } : null; }); }
  /* Classroom assignments pushed by the owner's Apps Script (read-only copy; null when not signed in or offline) */
  function classroom() { return cfg().then(function () { var k = key(); if (!api || !k) return null; return fetch(api + '/classroom', { headers: { 'X-Sync-Key': k }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }); }).catch(function () { return null; }); }
  root.StudyCloud = { logout: logout, isSession: function () { return isSession(); }, sessionEnd: sessionEnd, signinUrl: signinUrl, account: acct, setAccount: setAcct, googleButton: googleButton, googleSignIn: googleSignIn, googleClientId: googleClientId, signedIn: function () { return !!(api && key()); }, classroom: classroom, creds: creds, open: open, syncAll: syncAll, dirty: dirty, label: label, onStatus: function (f) { listeners.push(f); }, mergeCourse: mergeCourse, mergeToday: mergeToday };
  /* No more digging for the Cloud sync button (owner, 30 Nov 2026):
     - iPad: opening <page>#approve (or #approve=123456) opens the dialog and the approve box at once.
     - computer (mouse/trackpad) without the key: the dialog opens with a sign-in code once per browser session. */
  cfg().then(function () {
    if (!api) return;
    var h = /^#approve(?:=(\d{6}))?$/.exec(location.hash || '');
    if (h) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      if (key() && !isSession()) open({ approve: h[1] || '' });
      return;
    }
    var fine = false; try { fine = root.matchMedia('(pointer: fine)').matches && !root.matchMedia('(pointer: coarse)').matches; } catch (e) {}
    var asked = false; try { asked = sessionStorage.getItem('studyos.pair.asked') === '1'; sessionStorage.setItem('studyos.pair.asked', '1'); } catch (e) {}
    /* any page; never under browser automation, so it does not cover the controls tests click */
    var bot = false; try { bot = !!navigator.webdriver; } catch (e) {}
    /* not signed in: the first screen is the sign-in page (owner, 3 Dec 2026), unless "use without sync" was chosen */
    var skip = false; try { skip = localStorage.getItem('studyos.signin.skip.v1') === '1'; } catch (e) {}
    if (!bot && !key() && !skip && !/\/pages\/signin\.html$/.test(location.pathname)) {
      var here = location.pathname.replace(/^.*\/study-os\//, '').replace(/^\//, '') || 'index.html';
      location.replace((root.STUDY_BASE || '') + 'pages/signin.html?next=' + encodeURIComponent(here + location.search));
      return;
    }
    void fine; void asked;
  });
  /* iPad popup (owner, 30 Nov 2026): a device holding the real key asks the server for computers waiting to sign in
     while the page is visible (every 6 s for 15 min after it was opened or shown) and offers one-tap Approve.
     Stops quietly against an older Worker that has no /pair/pending. */
  var watchUntil = 0, watchTimer = null, watchOff = false;
  /* codes already shown on this device (approved or "Not me"): kept in sessionStorage for their 5-minute life,
     so moving to another page never pops the same code again (owner, 30 Nov 2026) */
  function seenGet() { try { var o = JSON.parse(sessionStorage.getItem('studyos.pair.seen') || '{}'), n = Date.now(); Object.keys(o).forEach(function (c) { if (o[c] < n) delete o[c]; }); return o; } catch (e) { return {}; } }
  function seenAdd(code, exp) { var o = seenGet(); o[code] = exp || Date.now() + 600000; try { sessionStorage.setItem('studyos.pair.seen', J(o)); } catch (e) {} }
  function askApprove(p) {
    var d = document.getElementById('pairAsk');
    if (d && d.open) return;
    if (!d) { d = document.createElement('dialog'); d.id = 'pairAsk'; d.setAttribute('aria-labelledby', 'pairAskT'); document.body.appendChild(d); }
    d.style.cssText = 'max-width:min(320px,calc(100vw - 32px));border:0;border-radius:22px;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.25);background:var(--panel,#fff);color:var(--text,#111);font:500 14px/1.5 var(--ui,system-ui)';
    var btn = 'min-height:44px;padding:0 16px;border:2.5px solid var(--ink,#111);border-radius:8px;font:700 14px var(--ui,system-ui);cursor:pointer;';
    d.innerHTML = '<h2 id="pairAskT" style="margin:0 0 4px;font:700 19px var(--ui,system-ui)">New sign-in request</h2>'
      + '<p style="margin:0 0 2px;color:var(--muted,#555);font-size:14px">A computer wants to sign in to Study OS · code</p>'
      + '<p style="margin:0 0 14px;font:700 20px/1.2 var(--ui,monospace);letter-spacing:.08em">' + p.code.slice(0, 3) + ' ' + p.code.slice(3) + '</p>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button type="button" data-a="no" style="' + btn + 'border:0;border-radius:999px;background:var(--panel-2,#eaeef6);color:#d6453d">Reject</button>'
      + '<button type="button" data-a="yes" style="' + btn + 'border:0;border-radius:999px;background:#2f81f7;color:#fff">Approve</button></div>'
      + '<p id="pairAskMsg" role="status" style="margin:10px 0 0;font-size:14px;color:var(--muted,#555)"></p>';
    d.querySelector('[data-a="no"]').onclick = function () { d.close(); };
    d.querySelector('[data-a="yes"]').onclick = function () {
      this.disabled = true;
      post('/pair/approve', { 'X-Sync-Key': key() }, { code: p.code }).then(function (j) {
        var ok = j.status === 200;
        note(ok, ok ? 'computer approved until ' + new Date(j.expires).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : (j.error || 'code not found'));
        d.querySelector('#pairAskMsg').textContent = ok ? 'Approved. The computer is signing in.' : (j.error || 'Code expired.');
        setTimeout(function () { d.close(); }, ok ? 1200 : 2500);
      }, function () { d.querySelector('#pairAskMsg').textContent = 'Offline. Try again.'; });
    };
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function watchPending() {
    clearTimeout(watchTimer); watchTimer = null;
    if (watchOff || !api || !key() || isSession() || document.hidden || Date.now() > watchUntil) return;
    post('/pair/pending', { 'X-Sync-Key': key() }).then(function (j) {
      if (j.status === 404 || j.status === 405 || j.status === 403 || j.status === 401) { watchOff = true; return; }
      var done = seenGet(); (j.pending || []).forEach(function (p) { if (/^\d{6}$/.test(p.code) && !done[p.code]) { seenAdd(p.code, p.expires); askApprove(p); } });
      watchTimer = setTimeout(watchPending, 6000);
    }, function () { watchTimer = setTimeout(watchPending, 15000); });
  }
  function startWatch() { watchUntil = Date.now() + 15 * 60000; if (!watchTimer) watchPending(); }
  cfg().then(function () {
    if (!api || !key() || isSession()) return;
    startWatch();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) startWatch(); });
  });
  /* automatic: on open, when the page comes back, every 5 minutes, and before the page is hidden after a change */
  cfg().then(function () {
    if (root.STUDY_CLOUD_POPUP_ONLY) return;           // loaded by the nav on a page without sync: popups only
    if (!api || !key() || !autoOn()) return;
    setTimeout(function () { syncAll('open'); }, 1500);
    setInterval(function () { if (!document.hidden) syncAll('timer'); }, 300000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (dirtyTimer) { clearTimeout(dirtyTimer); dirtyTimer = null; syncAll('hide'); } }
      else { var l = last(); if (!l || Date.now() - l.t > 60000) syncAll('show'); }
    });
  });
})(typeof window !== 'undefined' ? window : this);

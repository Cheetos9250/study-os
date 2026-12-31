/* Language OS daily goal and streak (the one streak number, also shown in Language OS), shared by Today (index.html), Stats and Language OS (language-os/).
   Read-only: it only reads keys that already exist and are backed up:
   - vocabloom_mvp_v1: settings.goal (Language OS daily goal, default 10) and days[YYYY-MM-DD].answered (every Language OS
     answer: English games and cards, Chinese games and cards; all devices after a sync);
   - eng-vocab-v1-srs / zh-vocab-v1-srs: flashcard schedules ({s: {id: {due, ts, …}}}) for the words due now.
     Entries starting "vb/" are Language OS sync shadows, not cards, and are skipped. */
(function (root) {
  'use strict';
  var DAY = 864e5, TZ = 7 * 36e5;
  function startOfDay(now) { return Math.floor((now + TZ) / DAY) * DAY - TZ; }      // Bangkok day, like the flashcards
  function dayKey(now) { return new Date(now + TZ).toISOString().slice(0, 10); }
  function obj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function parse(raw) { try { var o = JSON.parse(raw || 'null'); return obj(o) ? o : {}; } catch (e) { return {}; } }
  function cards(srs) { var s = obj(srs) && obj(srs.s) ? srs.s : {}; return Object.keys(s).filter(function (k) { return k.indexOf('vb/') !== 0 && obj(s[k]); }).map(function (k) { return s[k]; }); }
  function due(srs, now) { return cards(srs).filter(function (c) { return Number(c.due || 0) <= now; }).length; }
  function perDay(vocab) {
    var m = {}, days = obj(vocab) && obj(vocab.days) ? vocab.days : {};
    Object.keys(days).forEach(function (d) { var n = Number(days[d] && days[d].answered); if (/^\d{4}-\d{2}-\d{2}$/.test(d) && n > 0) m[d] = n; });
    return m;
  }
  /* Days in a row with at least one answer, counting back from today (or from yesterday while today is still open).
     Rest day: one missed day is bridged when the day before it was studied, at most once in any 7 days; it adds nothing. */
  function streak(map, now) {
    var t = now, n = 0, sinceRest = 6;
    if (!(map[dayKey(t)] > 0)) t -= DAY;
    for (;; t -= DAY) {
      if (map[dayKey(t)] > 0) { n++; sinceRest++; }
      else if (sinceRest >= 6 && map[dayKey(t - DAY)] > 0) sinceRest = 0;
      else return n;
    }
  }
  /* vocab, eng, zh: parsed objects (or raw JSON strings) */
  function daily(vocab, eng, zh, now) {
    now = now || Date.now();
    vocab = typeof vocab === 'string' ? parse(vocab) : obj(vocab) ? vocab : {};
    eng = typeof eng === 'string' ? parse(eng) : eng; zh = typeof zh === 'string' ? parse(zh) : zh;
    var goal = Math.max(1, Math.round(Number(vocab.settings && vocab.settings.goal) || 10));
    var map = perDay(vocab), done = map[dayKey(now)] || 0;
    var dueEn = due(eng, now), dueZh = due(zh, now);
    return { goal: goal, done: done, met: done >= goal, streak: streak(map, now), due: dueEn + dueZh, dueEn: dueEn, dueZh: dueZh,
      started: !!(Object.keys(map).length || Object.keys(obj(vocab.progress) ? vocab.progress : {}).length || cards(eng).length || cards(zh).length) };
  }
  function read(now) {
    var g = function (k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } };
    return daily(g('vocabloom_mvp_v1'), g('eng-vocab-v1-srs'), g('zh-vocab-v1-srs'), now);
  }
  var api = { daily: daily, read: read, perDay: perDay, streak: streak, answerStreak: streak, startOfDay: startOfDay, dayKey: dayKey };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StudyWordNest = api;
})(typeof window !== 'undefined' ? window : null);

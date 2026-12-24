/*
 * Read-only, user-triggered backup of Study OS / VocaBloom progress on one browser origin.
 * Never export sync credentials, unrelated localStorage keys, or IndexedDB planner data.
 * No import/restore or network behavior.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StudyProgressBackup = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var VERSION = 1;
  var MAX_BYTES = 6 * 1024 * 1024;
  var COURSES = Object.freeze({
    acc: "acc-flashcards-v1",
    eco: "econ-flashcards-v1",
    math: "math-flashcards-v1",
    eng: "eng-vocab-v1",
    zh: "zh-vocab-v1",
    iacc: "iacc-flashcards-v1",
    bmath: "bmath-flashcards-v1"
  });
  var KEYS = Object.freeze(
    Object.keys(COURSES).flatMap(function (course) {
      var mark = COURSES[course];
      return ["study-" + course, mark + "-srs", mark + "-typ"];
    }).concat(["vocabloom_mvp_v1", "studyos.accounting.textbook.progress.v1", "studyos.home.v1", "studyos.today.v1", "studyos.grades.v1", "studyos.notes.v1", "studyos.pdfsets.v1", "studyos.pomolog.v1", "studyos.excel.v1", "studyos.jedrill.v1", "studyos.desk.v1", "studyos.scratch.v1", "studyos.hskplan.v1", "studyos.formulas.v1"])
  );
  var ALLOWED = new Set(KEYS);

  function byteLength(str) {
    return new TextEncoder().encode(str).length;
  }

  function createSnapshot(storage, origin, at) {
    if (!storage || typeof storage.getItem !== "function") throw new Error("Safari storage is unavailable.");
    if (typeof origin !== "string" || !/^https?:\/\/[^/]+$/.test(origin))
      throw new Error("Invalid site origin.");
    var entries = Object.create(null);
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i], value;
      try {
        value = storage.getItem(k);
      } catch (_) {
        throw new Error("Cannot read Safari storage. No backup was created.");
      }
      if (value !== null) {
        if (typeof value !== "string") throw new Error("Invalid progress data type.");
        entries[k] = value;
      }
    }
    if (Object.keys(entries).length === 0)
      throw new Error("No saved learning progress was found on this browser origin.");
    var timestamp = at instanceof Date ? at : new Date();
    if (!Number.isFinite(timestamp.getTime())) throw new Error("Invalid backup date.");
    var payload = {
      format: "study-os-progress-local-backup",
      version: VERSION,
      origin: origin,
      createdAt: timestamp.toISOString(),
      entries: entries
    };
    var text = JSON.stringify(payload, null, 2);
    if (byteLength(text) > MAX_BYTES) throw new Error("Backup exceeds the 6 MB safety limit.");
    return text;
  }

  function inspectSnapshot(text, currentOrigin) {
    if (typeof text !== "string" || byteLength(text) > MAX_BYTES)
      throw new Error("Not a supported backup file (maximum 6 MB).");
    var value;
    try { value = JSON.parse(text); }
    catch (_) { throw new Error("Backup is not valid JSON."); }
    if (!value || Array.isArray(value) || typeof value !== "object" ||
        value.format !== "study-os-progress-local-backup" || value.version !== VERSION)
      throw new Error("Unrecognized backup format or version.");
    if (typeof value.origin !== "string" || !/^https?:\/\/[^/]+$/.test(value.origin) ||
        (currentOrigin && currentOrigin !== value.origin))
      throw new Error("This backup belongs to a different site origin.");
    if (typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt)))
      throw new Error("Invalid backup timestamp.");
    if (!value.entries || typeof value.entries !== "object" || Array.isArray(value.entries))
      throw new Error("Backup entries are missing.");
    var names = Object.keys(value.entries);
    if (!names.length || names.some(function (k) {
      return !ALLOWED.has(k) || typeof value.entries[k] !== "string";
    })) throw new Error("Backup contains unexpected or malformed keys.");
    return { count: names.length, keys: names, origin: value.origin, createdAt: value.createdAt };
  }

  function compareSnapshot(text, storage, currentOrigin) {
    var info = inspectSnapshot(text, currentOrigin);
    if (!storage || typeof storage.getItem !== "function") throw new Error("Browser storage is unavailable.");
    var entries = JSON.parse(text).entries;
    var result = { matched: [], different: [], localOnly: [], backupOnly: [], info: info };
    for (var i = 0; i < KEYS.length; i++) {
      var key = KEYS[i], local;
      try { local = storage.getItem(key); }
      catch (_) { throw new Error("Cannot read browser storage. No comparison was completed."); }
      if (local !== null && typeof local !== "string") throw new Error("Invalid local progress data type.");
      var inBackup = Object.prototype.hasOwnProperty.call(entries, key);
      if (local !== null && inBackup) result[local === entries[key] ? "matched" : "different"].push(key);
      else if (local !== null) result.localOnly.push(key);
      else if (inBackup) result.backupOnly.push(key);
    }
    result.exactMatch = !result.different.length && !result.localOnly.length && !result.backupOnly.length;
    return result;
  }

  function labelForKey(key) {
    if (key === "studyos.accounting.textbook.progress.v1") return "Accounting textbook answers";
    if (key === "vocabloom_mvp_v1") return "Language OS learning history";
    if (key === "studyos.home.v1") return "Home dashboard tasks and checklists";
    if (key === "studyos.today.v1") return "Exam schedule, plan ticks and timetable";
    if (key === "studyos.grades.v1") return "Grades and GPA";
    if (key === "studyos.formulas.v1") return "Your own formulas";
    if (key === "studyos.notes.v1") return "Lesson notes";
    if (key === "studyos.pdfsets.v1") return "PDF practice answers";
    if (key === "studyos.excel.v1") return "Excel lesson progress";
    if (key === "studyos.pomolog.v1") return "Pomodoro history";
    if (key === "studyos.jedrill.v1") return "JE Drill score";
    if (key === "studyos.hskplan.v1") return "HSK plan test date";
    if (key === "studyos.desk.v1") return "Desk display events and settings";
    if (key === "studyos.scratch.v1") return "Scratchpad working";
    var names = { acc: "Accounting", eco: "Economics", math: "Mathematics", eng: "English", zh: "Chinese", iacc: "Intermediate Accounting", bmath: "Business Math" };
    for (var course of Object.keys(COURSES)) {
      if (key === "study-" + course) return names[course] + " quiz answers";
      if (key === COURSES[course] + "-srs") return names[course] + " flashcard schedules";
      if (key === COURSES[course] + "-typ") return names[course] + " typing preferences";
    }
    return "Unknown data set";
  }

  return { VERSION: VERSION, MAX_BYTES: MAX_BYTES, keys: KEYS.slice(), createSnapshot: createSnapshot,
    inspectSnapshot: inspectSnapshot, compareSnapshot: compareSnapshot, labelForKey: labelForKey };
});

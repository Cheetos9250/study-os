// AI helper for the static apps (Study OS, Language OS, Case OS). They have no server, so this Worker keeps the OpenRouter key.
// POST /ai {task, ...input} with X-Sync-Key (the cloud sync key or a signed-in session). No chat: only the tasks below, with
// prompts kept here, size limits on every input and a checked answer. Stores nothing.
// Deployed only by .github/workflows/deploy-os-ai.yml (manual, owner types DEPLOY).
import { askJSON, AiError } from "./openrouter.mjs";

const MAX_BODY = 60000;
const PROGRESS = "https://vocabloom-progress-cas-prod.kasidit09022550.workers.dev"; // that Worker answers only under its own address
const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const list = (v, n, len) => (Array.isArray(v) ? v.map((x) => str(x, len)).filter(Boolean).slice(0, n) : []);
const HAN = /\p{Script=Han}/u;

export const TASKS = {
  // Study OS → Lessons
  recap: {
    input: (b) => ({ course: str(b.course, 100), chapter: str(b.chapter, 100), lesson: str(b.lesson, 40000) }),
    needs: "lesson",
    system: `Summarise the lesson for a first-year university student, in the main language of the lesson (keep English accounting terms). Use only facts, rules and formulas that are in the lesson.
{"points":["4 to 6 short points, the most examinable first"]}`,
    check: (o) => { const points = list(o.points, 6, 400); return points.length >= 2 ? { points } : null; },
  },
  quiz: {
    input: (b) => ({ course: str(b.course, 100), chapter: str(b.chapter, 100), lesson: str(b.lesson, 40000) }),
    needs: "lesson",
    system: `Write 5 new multiple-choice practice questions in simple English that test this lesson, for a first-year university student.
Use only methods taught in the lesson. For accounting, include journal entries or calculations with new made-up numbers. Work each answer out step by step before you choose it.
Each question has exactly 4 different options and one right answer.
{"questions":[{"q":"...","options":["...","...","...","..."],"answer":0,"why":"short working"}]}  ("answer" is the index 0-3 of the right option)`,
    check: (o) => {
      const questions = (Array.isArray(o.questions) ? o.questions : []).map((x) => ({ q: str(x?.q, 1000), options: list(x?.options, 5, 400), answer: x?.answer, why: str(x?.why, 1000) }))
        .filter((x) => x.q && x.why && x.options.length === 4 && new Set(x.options).size === 4 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < 4).slice(0, 5);
      return questions.length >= 3 ? { questions } : null;
    },
  },
  // Language OS → Words
  examples: {
    input: (b) => ({ word: str(b.word, 20) }),
    needs: "word",
    valid: (d) => HAN.test(d.word),
    system: `Write 3 short, natural Mandarin sentences (simplified characters) that use the word. Apart from the word itself use only HSK 1-3 vocabulary and grammar.
{"sentences":[{"zh":"...","pinyin":"with tone marks","en":"English meaning"}]}`,
    check: (o, d) => {
      const sentences = (Array.isArray(o.sentences) ? o.sentences : []).map((x) => ({ zh: str(x?.zh, 120), pinyin: str(x?.pinyin, 300), en: str(x?.en, 300) }))
        .filter((x) => x.zh.includes(d.word) && x.pinyin && x.en).slice(0, 3);
      return sentences.length ? { sentences } : null;
    },
  },
  check: {
    input: (b) => ({ word: str(b.word, 20), sentence: str(b.sentence, 200) }),
    needs: "sentence",
    valid: (d) => HAN.test(d.sentence),
    system: `A learner at HSK 3 level wrote a Mandarin sentence to practise the word. Check grammar, word choice and whether the word is used correctly. Do not mark a correct sentence wrong only because another wording is possible.
{"ok":true or false,"fixed":"the corrected sentence, or the same sentence when it is right","note":"one or two short sentences in simple English"}`,
    check: (o) => { const fixed = str(o.fixed, 300), note = str(o.note, 600); return typeof o.ok === "boolean" && HAN.test(fixed) && note ? { ok: o.ok, fixed, note } : null; },
  },
  // Case OS → Q&A
  judge: {
    input: (b) => ({ question: str(b.question, 1000), answer: str(b.answer, 2000), evidence: str(b.evidence, 2000) }),
    needs: "question",
    system: `You help a student team rehearse for a business case competition. Act as a strict judge reading their prepared answer. Reply in Thai.
Never invent facts or numbers about the company; when evidence is missing, say what evidence is needed.
{"followups":["2 to 3 hard follow-up questions a judge would ask"],"tip":"the one most useful improvement to the answer"}`,
    check: (o) => { const followups = list(o.followups, 3, 500), tip = str(o.tip, 800); return followups.length && tip ? { followups, tip } : null; },
  },
};

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Sync-Key", "Access-Control-Max-Age": "86400" };
// Any origin may call: the key travels in a header the page must add itself (no cookies), and the apps also run under the private gateway address.
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });
const fail = (status, code, message) => json({ error: code, message }, status);

/** The progress Worker already knows the sync key and the signed-in sessions, so it decides; the key is not copied here. */
async function signedIn(env, key) {
  if (!key || key.length > 300 || !env.PROGRESS) return false;
  const res = await env.PROGRESS.fetch(new Request(PROGRESS + "/__prod/health", { headers: { "X-Sync-Key": key } }));
  return res.status === 200;
}

export async function handle(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (url.pathname === "/health") return json({ ok: true });
  if (url.pathname !== "/ai") return fail(404, "not_found", "Not found.");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return fail(405, "method_not_allowed", "Use POST.");
  try {
    if (!(await signedIn(env, request.headers.get("X-Sync-Key") || ""))) return fail(401, "sign_in", "Sign in to Study OS first.");
  } catch { return fail(503, "sign_in_unavailable", "Could not check the sign-in. Try again."); }
  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, "too_big", "Too much text.");
  let body; try { body = JSON.parse(raw); } catch { body = null; }
  const task = body && Object.hasOwn(TASKS, body.task) ? TASKS[body.task] : null;
  if (!task) return fail(400, "unknown_task", "Unknown task.");
  const data = task.input(body);
  if (!data[task.needs] || (task.valid && !task.valid(data))) return fail(400, "invalid_data", "Nothing to work with.");
  try { return json(await askJSON(env, task.system, data, (o) => task.check(o, data), { maxTokens: 4000, fetchImpl })); }
  catch (e) {
    if (e instanceof AiError) return fail(e.status, e.code, e.message);
    throw e;
  }
}

export default { fetch: (request, env) => handle(request, env) };

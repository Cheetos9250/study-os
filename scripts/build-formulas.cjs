/* Builds data/formulas.json: every formula that is already written in the course data
   (data/courses/acc|eco|math.js: summary tables and flashcards). Nothing is invented; each entry keeps its source.
   Run: node scripts/build-formulas.cjs   (tests/formulas.test.cjs checks the file is up to date and every text is in the data) */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const COURSES = [['acc', 'Foundations of Accounting'], ['eco', 'Principles of Economics'], ['math', 'Mathematics for Life'], ['iacc', 'Intermediate Accounting 1'], ['bmath', 'Foundation Mathematics for Business']];
const OPS = /[=÷×]|\/|\^|Σ|√/;
const ASK = /สูตร|formula|equation|สมการ|คำนวณ|calculate/i;
const BAD_HEAD = /ตัวอย่าง|สหรัฐฯ|Exhibit|เปรียบเทียบ|Keynesian|Service vs|Special Journals|Petty Cash|Bank Reconciliation|Inventory Systems|Valuing|Disposing/i;
const BAD_LABEL = /ตัวอย่าง|^\d{4}$|^ปีฐาน|Exhibit|^คำนวณ$|^อ่านผล|^Note$|Golden|Replenish|Making Payments|Types of Transactions|COGS Recording|Subsidiary|Full employment|^สาเหตุ|^รูปทรง|^ราคา|^แก้ถดถอย|^AD เพิ่ม|Growth vs|^Exhibit|CPI vs/i;
const BAD_FORMULA = /^(ค่ารักษา|Demand-pull|Spending multiplier = 4|รายจ่ายของครัวเรือน|รายได้ของครัวเรือน|Straight-line = \(Cost)/; /* worked examples / descriptions that only contain '=', and a tip that repeats the depreciation formula */
/* one entry per title (owner, 24 Dec 2026): these were listed 2-4 times, so one entry carries the lines below, each taken from
   the repeats. The Try it calculator reads the first line. A new repeated title fails tests/formulas.test.cjs until it is added here. */
const MERGE = {
  'CPI': ['CPI = (Cost of market basket at current-year prices ÷ Cost of same market basket at base-year prices) × 100', 'ตะกร้าปีนี้ ÷ ตะกร้าปีฐาน × 100 (ปีฐาน CPI = 100 เสมอ)'],
  'Real income': ['Real income = Nominal income ÷ CPI (as decimal, or CPI/100)', 'Nominal income ÷ CPI × 100'],
  'Inflation rate': ['Inflation rate = ((CPI in given year − CPI in previous year) ÷ CPI in previous year) × 100', '(CPI ปีนี้ − CPI ปีก่อน) ÷ CPI ปีก่อน × 100'],
  'Unemployment rate': ['Unemployment rate = (Unemployed ÷ Civilian labor force) × 100', '% ของ Civilian labor force ที่ไม่มีงานและกำลังหางาน'],
  'Spending multiplier': ['Spending multiplier = 1 ÷ (1 − MPC)  or  1 ÷ MPS', 'k = 1 ÷ (1 − MPC) = 1 ÷ MPS', 'ΔGDP = ΔG × k'],
  'Tax multiplier': ['Tax multiplier = −MPC ÷ (1 − MPC)', 'เครื่องหมายลบ: ขึ้นภาษี → GDP ลด', 'Tax multiplier = 1 − Spending multiplier', '(MPC 0.75 → spending multiplier 4 → tax multiplier −3)'],
  'Simple interest': ['I = Prt (t เป็นปี)', 'A = P + I = P(1 + rt)'],
  'Compound interest': ['A = P(1 + i)^N', 'i = r/n · N = nt (n: ปีละ 1, 2, 4, 12, 360)'],
  'Percentile rank': ['Percentile rank = (จำนวนที่ต่ำกว่า / N) × 100', 'คะแนน 70 จาก 10 คน มี 6 คนต่ำกว่า → 60'],
};
const clean = s => String(s).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const TITLES = JSON.parse(fs.readFileSync(path.join(root, 'data/formula-titles.json'), 'utf8')).titles || {};
const SLIDES = JSON.parse(fs.readFileSync(path.join(root, 'data/formulas-slides.json'), 'utf8'));
const out = { generated: 'node scripts/build-formulas.cjs', courses: {} };
for (const [c, name] of COURSES) {
  const D = new Function(fs.readFileSync(path.join(root, 'data/courses', c + '.js'), 'utf8') + ';return D;')();
  const cat = Object.fromEntries(D.cats);
  const list = [], seen = new Set();
  const add = e => { if (BAD_FORMULA.test(e.formula)) return; const k = e.formula.toLowerCase().replace(/[\s()*]/g, ''); if (seen.has(k)) return; seen.add(k); list.push(e); };
  D.cards.forEach(x => {
    const [ch, q, a, src, id] = x;
    if (!ASK.test(q) || !/[=÷×]/.test(a)) return;
    const lines = clean(a.replace(/\n/g, ' ⏎ ')).split(' ⏎ ');
    add({ ch, title: clean(q).replace(/\s*(คำนวณอย่างไร|คืออะไร)?\s*\??$/, '').replace(/^สูตร\s*/, '') || clean(q), formula: lines.join('\n'), src: /slide/i.test(src || '') ? 'slide' : 'card', ref: src || '', id });
  });
  D.sum.forEach(s => {
    if (s.lesson || BAD_HEAD.test(s.h)) return; /* lesson: full lesson text; its formulas are in the chapter's recap table */
    (s.rows || []).forEach(r => {
      const label = clean(r[0]), f = clean(r[1] || '');
      if (BAD_LABEL.test(label) || f.startsWith('•') || f.length > 170 || !OPS.test(f) || !/[=÷×]/.test(f)) return;
      add({ ch: s.cat, title: label, formula: f, src: 'sum', ref: s.h });
    });
    /* note-style summaries: each formula-box line with '=' (owner, 30 Nov 2026) */
    const cardF = (s.cards || []).flatMap(c => (c.items || []).filter(it => it[0] === 'f').flatMap(it => String(it[1]).split('\n')));
    (s.f || []).concat(cardF).forEach(line => {
      const f = clean(line);
      if (f.length > 170 || !/[=÷×]/.test(f)) return;
      add({ ch: s.cat, title: s.h, formula: f, src: 'sum', ref: s.h });
    });
    if (s.tip && /^[^,;]{0,40}=[^;]*$/.test(s.tip) && !/\d/.test(s.tip.split('=')[0])) add({ ch: s.cat, title: 'Tip', formula: clean(s.tip), src: 'sum', ref: s.h });
  });
  /* chapters only on slides (owner, 1 Dec 2026): e.g. Math 1–2 (midterm), Eco micro 005–006 */
  const all = [...((SLIDES.cats || {})[c] || []), ...D.cats], rank = (x, i) => /^c\d+$/.test(x[0]) ? +x[0].slice(1) : 1000 + i;
  const cats = all.map((x, i) => [x, rank(x, i)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const order = cats.map(x => x[0]);
  /* formulas typed from the teacher's slide PDFs (data/formulas-slides.json) go first in their chapter */
  const extra = (SLIDES[c] || []).map(e => ({ ch: e.ch, title: e.title, formula: e.formula, src: 'slide', ref: e.ref }));
  extra.forEach(e => { if (!order.includes(e.ch)) throw new Error('bad chapter ' + e.ch); });
  list.unshift(...extra);
  list.sort((a, b) => order.indexOf(a.ch) - order.indexOf(b.ch));
  /* one entry per formula (owner, 1 Dec 2026): in a chapter, drop a repeat of a formula already listed (slide one kept).
     Same = same first line once a plain name before '=' is dropped ("ROA = X" = "X"), or same specific title
     (a title used for several different summary rows, like a section heading, is not specific). */
  const nt = s => String(s).toLowerCase().replace(/คืออะไร|คำนวณอย่างไร|ทำไม.*$/g, '').replace(/[^a-z0-9\u0e00-\u0e7f]/g, '');
  const nf = s => { let l = String(s).split('\n')[0].toLowerCase().replace(/average/g, 'avg'); const i = l.indexOf('=');
    if (i > 0 && !/[÷×+−\-\/*()\d]/.test(l.slice(0, i))) l = l.slice(i + 1); return l.replace(/[\s.,;:'"`·]/g, ''); };
  const tcount = {}; list.filter(x => x.src !== 'slide').forEach(x => { const k = x.ch + '|' + nt(x.title); tcount[k] = (tcount[k] || 0) + 1; });
  const kept = [], seenT = new Set(), seenF = new Set();
  for (const e of [...list.filter(x => x.src === 'slide'), ...list.filter(x => x.src !== 'slide')]) {
    const t = e.ch + '|' + nt(e.title), f = e.ch + '|' + nf(e.formula);
    const specific = !/^(tip|formula)$/i.test(e.title) && nt(e.title).length > 1 && (e.src === 'slide' || tcount[t] === 1);
    if ((specific && seenT.has(t)) || seenF.has(f)) continue;
    if (specific) seenT.add(t); seenF.add(f); kept.push(e);
  }
  kept.sort((a, b) => order.indexOf(a.ch) - order.indexOf(b.ch));
  list.length = 0; list.push(...kept);
  /* short English names (owner, 3 Dec 2026): data/formula-titles.json, keyed by the formula's first line */
  list.forEach(e => { const t = TITLES[String(e.formula).split('\n')[0]]; if (t) e.title = t; });
  for (const t in MERGE) {
    const same = list.filter(e => e.title === t);
    if (same.length < 2) continue;
    const text = same.map(e => e.formula).join('\n'), lost = MERGE[t].find(l => !text.includes(l));
    if (lost || same.some(e => e.ch !== same[0].ch)) throw new Error('check MERGE for ' + t + ': ' + (lost || 'two chapters'));
    same[0].formula = MERGE[t].join('\n');
    same.slice(1).forEach(e => list.splice(list.indexOf(e), 1));
  }
  out.courses[c] = { name, cats, items: list };
}
fs.writeFileSync(path.join(root, 'data/formulas.json'), JSON.stringify(out, null, 1) + '\n');
for (const c in out.courses) console.log(c, out.courses[c].items.length);

/* Study OS service worker: lets the site open offline (also as a Home Screen app).
   - Network first for every same-origin page, script, style, data file and image: online you get the newest
     deploy; the copy is kept so the same file opens offline.
   - Slow network (owner, 30 Nov 2026: "the site loads slowly"): if the network has not answered within
     WAIT_MS and a saved copy exists, the saved copy is shown at once and the network answer only refreshes
     the cache for next time. A fast network still always wins.
   - Never touches study data in browser storage (a service worker cannot read it anyway).
   - Never caches data/config.json or anything from another origin (Workers, fonts, CDNs): those go straight
     to the network, untouched.
   - Pages moved into pages/, study/ and subjects/ (1 Dec 2026): an old root address is sent to the new one here,
     online or offline; 404.html does the same when no service worker is running.
   - New deploy: a changed sw.js installs, skips waiting and claims open pages; old caches are deleted. */
'use strict';
const VERSION = 'studyos-v103'; // v103 (1 Jan 2027): Today, Practice and Flashcards draw cached course summaries before refreshing versioned data; v102 (2 Jan 2027): Grades checks typed numbers, new study-grades.js (v101 is kept for #658); v100 (31 Dec 2026): tall buttons get 22px corners instead of ovals; v99 (31 Dec 2026): soft shapes, no frames or divider lines, pill buttons; v98 (31 Dec 2026): mock leaves out hidden chapters; v97 (31 Dec 2026): mock blanks in Redo missed; v96 (31 Dec 2026): one text size scale; v14 (18 Dec 2026): Dark Matte Keycap app icons; v12 (12 Dec 2026): Thai meanings for Chinese words open offline; v11 (12 Dec 2026): Formulas and HSK exam open offline, failed links go to Today; v10 (13 Dec 2026): phones drop the old Language OS Today page; v9 (11 Dec 2026): illustrated app icons on every device; v8 (10 Dec 2026): new app icons; v7 (10 Dec 2026): vocabloom/ renamed to language-os/; v6 (5 Dec 2026): AI tutor removed; v5 (5 Dec 2026): accounting-textbook.html moved into subjects/; v4 (3 Dec 2026): new sign-in page and account menu; v3 (3 Dec 2026): refresh cached copies after the nav redesign; v2 (1 Dec 2026): pages moved into pages/, study/, subjects/
const CACHE = VERSION + '-files';
importScripts('scripts/study-pages.js'); // StudyPages.MAP: old root name -> new folder path
const CORE = [
  './', 'index.html', 'study/flashcards.html', 'study/practice.html', 'pages/hub.html', 'pages/calendar.html', 'pages/grades.html', 'pages/signin.html', 'pages/stats.html', 'pages/archive.html',
  'subjects/acc.html', 'subjects/eco.html', 'subjects/math.html', 'subjects/iacc.html', 'subjects/bmath.html', 'subjects/textbook.html', 'subjects/eng.html', 'subjects/zh.html', 'subjects/excel.html',
  'study/pdf-sets.html', 'pages/classroom.html', 'pages/progress-backup.html', 'pages/progress-restore.html', 'study/mock.html', 'subjects/je-drill.html', 'subjects/cycle.html', 'study/mistakes.html', 'pages/desk.html', 'desk.webmanifest',
  'language-os/', 'language-os/index.html', 'language-os/study-decks.json',
  'manifest.webmanifest', 'data/quiz.json', 'data/cards.json', 'data/accounting-textbook-index.json',
  'data/course-summaries.json?v=1',
  'data/textbook-sos/ch5.json', 'data/textbook-sos/ch6.json', 'data/textbook-sos/ch7.json',
  'data/textbook-sos/ch8.json', 'data/textbook-sos/ch9.json',
  'study/formulas.html', 'data/formulas.json', 'language-os/hsk-cards.json', 'language-os/zh-thai.json', 'language-os/hsk3-mock.json', 'language-os/hsk3-mock-2.json',
  'scripts/study-pro.js', 'scripts/study-formula-calc.js', 'data/math-written/ch5.json', 'data/math-written/ch6.json', 'data/math-written/ch7.json'
];
const ROOT = new URL('./', self.location.href).pathname; // /study-os/ on GitHub Pages
/* an old root link such as /study-os/flashcards.html?x#y (bookmark, Home Screen app, old saved page) -> its new folder */
function moved(url) {
  if (!url.pathname.startsWith(ROOT)) return null;
  const to = self.StudyPages && self.StudyPages.MAP[url.pathname.slice(ROOT.length)];
  return to ? new URL(ROOT + to + url.search + url.hash, url.origin).href : null;
}
const WAIT_MS = 400;    // unversioned files
const PAGE_WAIT_MS = 350; // pages: a quick network still wins, otherwise the saved page opens at once
const SKIP = /\/data\/config\.json$/;
const FILE = /\.(html|js|css|json|webmanifest|png|svg|ico|jpg|jpeg|gif|webp|woff2?)$/i;

function sameOrigin(url) { return url.origin === self.location.origin; }
function wanted(req) {
  if (req.method !== 'GET') return false;
  const url = new URL(req.url);
  if (!sameOrigin(url) || SKIP.test(url.pathname)) return false;
  return req.mode === 'navigate' || FILE.test(url.pathname) || url.pathname.endsWith('/');
}

/* Precache the core pages and the same-origin scripts/styles/icons each page links, so a first offline visit works. */
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const extra = new Set();
    await Promise.all(CORE.map(async path => {
      try {
        const res = await fetch(path, { cache: 'no-cache' });
        if (!res.ok) return;
        await cache.put(path, res.clone());
        if (!/\.html$|\/$/.test(path)) return;
        const html = await res.text(), page = new URL(path, self.location.href);
        const b = /<base\s+href="([^"]+)"/i.exec(html), base = b ? new URL(b[1], page) : page; // pages in folders use <base href="../">
        for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
          const u = new URL(m[1], base);
          if (sameOrigin(u) && FILE.test(u.pathname) && !SKIP.test(u.pathname)) extra.add(u.href);
        }
      } catch (e) { /* offline during install: runtime caching fills in later */ }
    }));
    await Promise.all([...extra].map(async href => {
      try { const res = await fetch(href, { cache: 'no-cache' }); if (res.ok) await cache.put(href, res); } catch (e) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('studyos-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (!wanted(req)) return; // config.json, other origins, POST/PUT: browser default, never cached
  if (req.mode === 'navigate') {
    const to = moved(new URL(req.url));
    if (to) { event.respondWith(Response.redirect(to, 302)); return; }
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(req).then(res => {
      if (res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
      return res;
    });
    const saved = await cache.match(req);
    if (saved && req.cache !== 'reload') { // 'reload' = pull to reload (scripts/study-pull.js): wait for the newest page
      /* iPad speed (owner, 1 Dec 2026: "still waits to load"): a file whose link carries ?v= is fixed for that
         version, so the saved copy shows at once; pages wait only PAGE_WAIT_MS for a fresher copy. */
      const u = new URL(req.url);
      const wait = /(^|[?&])v=/.test(u.search.slice(1)) ? 0 : req.mode === 'navigate' ? PAGE_WAIT_MS : WAIT_MS;
      const slow = new Promise(r => setTimeout(() => r(null), wait));
      const first = await Promise.race([net.catch(() => null), slow]);
      if (first) return first;
      event.waitUntil(net.catch(() => {}));                    // let the late answer refresh the cache
      return saved;
    }
    try {
      return await net;
    } catch (err) {
      const hit = await cache.match(req) || await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        /* a folder link such as language-os/?lang=zh opens that folder's own page, not Today */
        const path = new URL(req.url).pathname;
        if (path.endsWith('/')) {
          const own = await cache.match(path, { ignoreSearch: true }) || await cache.match(path + 'index.html', { ignoreSearch: true });
          if (own) return own;
        }
        /* any other page: go to Today itself (served in place, its relative links would break inside a folder) */
        if (path !== ROOT && await cache.match('index.html')) return Response.redirect(ROOT, 302);
        const home = await cache.match('index.html');
        if (home) return home;
      }
      throw err;
    }
  })());
});

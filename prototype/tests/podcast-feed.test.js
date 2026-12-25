// The podcast feed is downloaded and parsed once, shared by every page switch, and survives a bad proxy.
// Run: node prototype/tests/podcast-feed.test.js   (needs playwright; no network)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const html = fs.readFileSync(path.join(__dirname, '..', 'guideflow-app.html'));
let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || detail === undefined ? '' : ' - got ' + JSON.stringify(detail)}`);
};

// Stand-in for the rss-parser library: same call, same item fields, counts its runs.
const PARSER = `window.__parses = 0;
window.RSSParser = class { async parseString(xml) {
  window.__parses++;
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  if (!xml || doc.querySelector('parsererror') || !doc.querySelector('rss')) throw new Error('not RSS');
  const text = (i, t) => i.getElementsByTagName(t)[0]?.textContent;
  return { items: [...doc.getElementsByTagName('item')].map(i => ({ title: text(i, 'title'), link: text(i, 'link'),
    pubDate: text(i, 'pubDate'), contentSnippet: text(i, 'description'), duration: text(i, 'itunes:duration') })) };
} };`;
const rss = titles => JSON.stringify({ contents: '<rss xmlns:itunes="i"><channel>' + titles.map((t, i) =>
  `<item><title>${t}</title><link>https://x.test/${i}</link><pubDate>${new Date(Date.UTC(2026, 0, 28 - i)).toUTCString()}</pubDate><description>talk</description><itunes:duration>1800</itunes:duration></item>`).join('') + '</channel></rss>' });
const FEED = rss(['General surgery hernia colon', 'Liver pancreas bile whipple', 'Thyroid parathyroid', 'Lung chest', 'Aorta carotid', 'Breast']);
const NEWER = rss(['Brand new surgery hernia colon bowel', 'Liver pancreas bile whipple']);
const CORS = { 'content-type': 'application/json', 'access-control-allow-origin': '*' };
const reply = (body, status = 200) => (q, s) => { s.writeHead(status, CORS); s.end(body); };
const good = reply(FEED);
const bad = {
  'dropped connection': (q, s) => q.socket.destroy(),
  'dropped mid-body': (q, s) => { s.writeHead(200, { ...CORS, 'content-length': FEED.length }); s.write(FEED.slice(0, 99)); setTimeout(() => q.socket.destroy(), 50); },
  'HTTP 500': reply('<h1>error</h1>', 500),
  'HTTP 500 with a feed-like body': reply(NEWER, 500),
  'not JSON': reply('<h1>hello</h1>'),
  'null contents': reply('{"contents":null}'),
  'contents not RSS': reply('{"contents":"<html><body>Not found</body></html>"}'),
  'feed with no episodes': reply(rss([])),
};
const hung = {
  'no answer': () => {},
  'stalled mid-body': (q, s) => { s.writeHead(200, { ...CORS, 'content-length': FEED.length }); s.write(FEED.slice(0, 99)); },
};

(async () => {
  let respond = good, hits = 0, closed = 0;
  const server = http.createServer((q, s) => {
    if (q.url !== '/feed' && q.url !== '/') { s.writeHead(404); return s.end(); }
    if (q.url === '/') { s.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return s.end(html); }
    hits++;
    s.on('close', () => { if (!s.writableFinished) closed++; });
    respond(q, s);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const open = async (first, { clock } = {}) => {
    respond = first; hits = 0; closed = 0;
    const page = await browser.newPage();
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.route('**/*', r => {
      const u = r.request().url();
      if (u.startsWith(url)) return r.continue();
      if (u.includes('rss-parser')) return r.fulfill({ contentType: 'text/javascript', body: PARSER });
      if (u.includes('chart')) return r.fulfill({ contentType: 'text/javascript', body: 'window.Chart = class { destroy() {} update() {} };' });
      return r.abort();
    });
    // Point the app's proxy URL at this server.
    await page.addInitScript(base => {
      const real = window.fetch;
      window.fetch = (u, o) => real(String(u).startsWith('https://api.allorigins.win/') ? base + 'feed' : u, o);
    }, url);
    if (clock) await page.clock.install();
    await page.goto(url);
    return page;
  };
  const go = (page, name) => page.evaluate(n => { isLoggedIn = true; navigate(n); }, name);
  const setService = (page, s) => page.evaluate(s => { document.getElementById('service-label').textContent = s; }, s);
  const titles = page => page.$$eval('#podcast-feed-content .podcast-ep-title', e => e.map(x => x.textContent));
  const status = page => page.textContent('#btk-status');
  const until = async (fn, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 25)); } return false; };
  const REAL = 'General surgery hernia colon', FAKE = 'Lap Chole: Navigating the Critical View of Safety';

  try {
    // One load for the whole session
    let page = await open(good);
    check('feed is prefetched before home is opened', await until(() => page.evaluate(() => window.__parses === 1)));
    check('nothing is drawn into the hidden home page', (await titles(page)).length === 0);
    const sameTurn = await page.evaluate(() => { isLoggedIn = true; navigate('home'); return document.querySelectorAll('#podcast-feed-content .podcast-ep-title').length; });
    check('prefetched episodes are there as home opens', sameTurn === 5, sameTurn);
    check('top episode matches the service', (await titles(page))[0] === REAL, await titles(page));
    for (const p of ['caselogs', 'rotation', 'heatmap', 'home', 'fellowship', 'rotation', 'admin', 'home']) { await go(page, p); await page.waitForTimeout(150); }
    check('one download for the session', hits === 1, hits);
    check('one parse for the session', await page.evaluate(() => window.__parses) === 1);

    // Ranking follows the current service
    await go(page, 'rotation');
    await setService(page, 'Hepatobiliary');
    await go(page, 'home');
    check('re-ranked for a new service', await until(async () => (await titles(page))[0] === 'Liver pancreas bile whipple'), await titles(page));
    check('re-ranking needs no download', hits === 1, hits);
    check('no page errors', page.errors.length === 0, page.errors);
    await page.close();

    // Service changes while the download is running
    page = await open((q, s) => setTimeout(() => good(q, s), 700));
    await go(page, 'home');
    await page.waitForTimeout(200);
    await setService(page, 'Hepatobiliary');
    await go(page, 'home');
    await until(async () => (await titles(page)).length > 0);
    await page.waitForTimeout(1000);
    check('service changed mid-download: newest ranking wins', (await titles(page))[0] === 'Liver pancreas bile whipple', await titles(page));
    check('overlapping calls share one download', hits === 1, hits);
    await page.close();

    // Refresh after the interval; a failed refresh keeps the real episodes
    page = await open(good, { clock: true });
    await page.clock.runFor(3000);
    await until(() => page.evaluate(() => window.__parses === 1));
    await go(page, 'home');
    await page.clock.runFor(500);
    check('episodes shown before refresh', (await titles(page))[0] === REAL, await titles(page));
    respond = bad['HTTP 500'];
    await page.clock.fastForward('02:00:00');
    await go(page, 'admin');
    await page.clock.runFor(3000);
    check('no refresh for a hidden home page', hits === 1, hits);
    await go(page, 'home');
    await page.clock.runFor(500);
    check('stale feed is refreshed on the next home visit', await until(async () => { await page.clock.runFor(50); return hits === 2; }), hits);
    await page.waitForTimeout(200);
    check('failed refresh keeps real episodes', (await titles(page))[0] === REAL && await status(page) === 'Via Behind the Knife', await titles(page));
    respond = reply(NEWER);
    await go(page, 'home');
    await page.clock.runFor(500);
    check('later refresh shows new episodes', await until(async () => (await titles(page))[0] === 'Brand new surgery hernia colon bowel'), await titles(page));
    await page.close();

    // Fast failures: fallback, then recovery on the next visit
    for (const [name, r] of Object.entries(bad)) {
      page = await open(r);
      await go(page, 'home');
      check(`${name}: fallback shown`, await until(async () => (await titles(page))[0] === FAKE), await titles(page));
      respond = good;
      await go(page, 'caselogs');
      await go(page, 'home');
      check(`${name}: next visit recovers`, await until(async () => (await titles(page))[0] === REAL), await titles(page));
      check(`${name}: no page errors`, page.errors.length === 0, page.errors);
      await page.close();
    }

    // Hangs: fallback in seconds, request aborted, next visit recovers
    for (const [name, r] of Object.entries(hung)) {
      page = await open(r);
      await go(page, 'home');
      const t = Date.now();
      check(`${name}: fallback within 10s`, await until(async () => (await titles(page))[0] === FAKE, 10000), Date.now() - t);
      respond = good;
      check(`${name}: request is given up`, await until(() => closed > 0, 50000));
      await go(page, 'caselogs');
      await go(page, 'home');
      check(`${name}: next visit recovers`, await until(async () => (await titles(page))[0] === REAL), await titles(page));
      await page.close();
    }

    // Slow but working proxy: the real episodes still replace the fallback
    page = await open((q, s) => setTimeout(() => good(q, s), 11000));
    await go(page, 'home');
    check('slow proxy: fallback first', await until(async () => (await titles(page))[0] === FAKE, 10000));
    check('slow proxy: real episodes when they arrive', await until(async () => (await titles(page))[0] === REAL, 6000), await titles(page));
    check('slow proxy: no page errors', page.errors.length === 0, page.errors);
    await page.close();
  } finally {
    await browser.close();
    server.closeAllConnections();
    server.close();
  }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

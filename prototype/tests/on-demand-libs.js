#!/usr/bin/env node
// Checks that third-party libraries and fonts never block login, and that the app
// survives (and recovers from) a CDN that hangs, refuses or answers with rubbish.
// Usage: node prototype/tests/on-demand-libs.js [path/to/app.html]
// Needs playwright; third-party hosts are served from loopback with small stubs.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const APP = path.resolve(process.argv[2] || path.join(__dirname, '..', 'guideflow-app.html'));
const LIB_TIMEOUT = 15000; // keep in step with fetchLib()

const STUBS = {
  // Like Chart.js, refuses a canvas that already holds a chart. Logs which page was showing.
  'chart.umd.min.js': `window.Chart=class{constructor(c,cfg){c=c.canvas||c;if(c._chart)throw new Error('Canvas is already in use: '+c.id);c._chart=this;this.canvas=c;this.data=cfg.data;(window.chartLog=window.chartLog||[]).push({id:c.id,visible:c.offsetParent!==null})}destroy(){this.canvas._chart=null}update(){}}`,
  'rss-parser.min.js': `window.RSSParser=class{async parseString(){return{items:[{title:'Live episode',link:'#',pubDate:'2026-01-01',duration:'60'}]}}}`,
  'papaparse.min.js': `window.Papa={unparse:r=>JSON.stringify(r)}`,
  'cdn.min.js': `window.dateFns={startOfDay:d=>d,parseISO:s=>new Date(s),differenceInDays:()=>40}`,
};
const HOSTS = { cdnjs: 'https://cdnjs.cloudflare.com', fonts: 'https://fonts.googleapis.com', feed: 'https://api.allorigins.win' };

function startServer() {
  const state = { cdn: 'ok', delay: 0, requests: [] };
  const server = http.createServer((req, res) => {
    const [, host, file] = req.url.split('?')[0].match(/^\/(cdnjs|fonts|feed)\/(?:.*\/)?([^/]*)$/) || [];
    const cache = state.cdn === 'rubbish' ? 'no-store' : 'max-age=600';
    const cors = host && !(host === 'cdnjs' && /^nocors/.test(state.cdn)) ? { 'access-control-allow-origin': '*' } : {};
    const send = (type, body) => { res.writeHead(200, { 'content-type': type, 'cache-control': cache, ...cors }); res.end(body); };
    if (host === 'feed') return send('application/json', '{"contents":"<rss/>"}');
    if (host) {
      state.requests.push(file);
      if (state.cdn === 'hang') return;
      if (state.cdn === 'nocors-hang' && !req.headers.origin) return; // the plain <script> hangs
      if (state.cdn === 'refuse') return req.socket.destroy();
      if (host === 'fonts') return send('text/css', '');
      const body = state.cdn === 'rubbish' ? '<html>Sign in to Wi-Fi</html>' : STUBS[file];
      return setTimeout(send, state.delay, 'text/javascript', body);
    }
    if (req.url !== '/') { res.writeHead(404); return res.end(); }
    let html = fs.readFileSync(APP, 'utf8');
    for (const [key, origin] of Object.entries(HOSTS)) html = html.split(origin).join(`http://localhost:${server.address().port}/${key}`); // cross-origin to 127.0.0.1
    send('text/html; charset=utf-8', html);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () =>
    resolve({ state, url: `http://127.0.0.1:${server.address().port}/`, close: () => { server.closeAllConnections(); server.close(); } })));
}

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || detail === undefined ? '' : ' -> ' + JSON.stringify(detail)}`);
}

// Records which page is on screen in every frame, and every toast.
const recordFrames = () => {
  window.toasts = [];
  document.addEventListener('DOMContentLoaded', () => new MutationObserver(() => toasts.push(document.getElementById('toast').textContent))
    .observe(document.getElementById('toast'), { childList: true }));
  window.seenPages = [];
  (function frame() {
    const shown = [...document.querySelectorAll('.page')].find(p => p.offsetParent !== null);
    if (shown && !seenPages.includes(shown.id)) seenPages.push(shown.id);
    requestAnimationFrame(frame);
  })();
};

async function open(browser, server, cdn, { delay = 0, init } = {}) {
  Object.assign(server.state, { cdn, delay, requests: [] });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  page.errors = [];
  // A rubbish reply is a syntax error in the library itself, which the browser always reports.
  page.on('pageerror', e => { if (!(cdn === 'rubbish' && /Unexpected token '<'/.test(e.message))) page.errors.push(e.message); });
  await page.addInitScript(recordFrames);
  if (init) await page.addInitScript(init);
  page.goto(server.url, { waitUntil: 'commit' }).catch(() => {});
  await page.waitForFunction(() => document.readyState !== 'loading', null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(100);
  return page;
}
const go = (page, name) => page.evaluate(n => { isLoggedIn = true; navigate(n); }, name);
const toasts = page => page.evaluate(() => window.toasts);
const charts = page => page.evaluate(() => [...document.querySelectorAll('canvas')].filter(c => c._chart).length);
const podcast = page => page.evaluate(() => document.getElementById('podcast-feed-content').textContent);

async function checkBrokenThenRecovered(browser, server, cdn, wait) {
  const page = await open(browser, server, cdn);
  const usable = await page.evaluate(() => typeof handleLoginSubmit === 'function' && document.getElementById('login-email').offsetHeight > 0).catch(() => false);
  check(`${cdn}: login is usable`, usable);
  if (!usable) return page.context().close();

  for (const name of ['home', 'caselogs', 'admin', 'fellowship', 'heatmap', 'login', 'onboarding', 'rotation']) {
    await go(page, name);
    await page.waitForTimeout(150);
    check(`${cdn}: ${name} opens`, await page.isVisible('#page-' + name));
  }
  await page.waitForTimeout(wait);
  check(`${cdn}: rotation charts not marked built`, await page.evaluate(() => rotChartsBuilt === false));
  check(`${cdn}: podcast shows fallback`, /Lap Chole/.test(await podcast(page)), await podcast(page));
  await go(page, 'caselogs');
  await page.evaluate(() => { setTimeout(exportCasesCSV); });
  await page.waitForTimeout(wait);
  check(`${cdn}: CSV export explains itself`, /export unavailable/i.test(await toasts(page)), await toasts(page));
  check(`${cdn}: no page errors`, page.errors.length === 0, page.errors);

  server.state.cdn = 'ok';
  await go(page, 'rotation');
  await page.waitForTimeout(800);
  check(`${cdn}: rotation charts recover`, await charts(page) === 6, await charts(page));
  check(`${cdn}: rotation charts marked built`, await page.evaluate(() => rotChartsBuilt));
  check(`${cdn}: deadlines recover`, await page.locator('#deadline-section .list-row').count() === 4);
  await go(page, 'home'); // the only page that shows the feed
  await page.waitForTimeout(500);
  check(`${cdn}: podcast recovers`, /Live episode/.test(await podcast(page)));
  await go(page, 'caselogs');
  await page.waitForTimeout(300);
  const download = page.waitForEvent('download', { timeout: 3000 }).catch(() => null);
  await page.evaluate(() => { setTimeout(exportCasesCSV); });
  check(`${cdn}: CSV export recovers`, await download !== null);
  await page.context().close();
}

async function checkEverythingWorks(name, browser, server, cdn, init) {
  const page = await open(browser, server, cdn, { init });
  await go(page, 'rotation');
  await page.waitForTimeout(800);
  check(`${name}: rotation charts drawn`, await charts(page) === 6, await charts(page));
  await go(page, 'home');
  await page.waitForTimeout(500);
  check(`${name}: podcast is live`, /Live episode/.test(await podcast(page)));
  check(`${name}: deadlines shown`, await page.locator('#deadline-section .list-row').count() === 4);
  await go(page, 'caselogs');
  await page.waitForTimeout(300);
  check(`${name}: case charts drawn`, await charts(page) === 9, await charts(page));
  const download = page.waitForEvent('download', { timeout: 3000 }).catch(() => null);
  await page.evaluate(() => { setTimeout(exportCasesCSV); });
  check(`${name}: CSV export works`, await download !== null);
  check(`${name}: no page errors`, page.errors.length === 0, page.errors);
  await page.context().close();
}

(async () => {
  const server = await startServer();
  const browser = await chromium.launch();
  try {
    let page = await open(browser, server, 'ok');
    await page.waitForTimeout(800);
    check('ok: only login was ever shown', String(await page.evaluate(() => seenPages)) === 'page-login', await page.evaluate(() => seenPages));
    const libs = server.state.requests.filter(f => STUBS[f]).sort();
    check('ok: each library warmed exactly once', String(libs) === String(Object.keys(STUBS).sort()), libs);
    await go(page, 'rotation');
    await page.waitForTimeout(400);
    await go(page, 'caselogs');
    await page.waitForTimeout(300);
    await page.evaluate(() => toggleTheme());
    await page.waitForTimeout(300);
    check('ok: all charts drawn', await charts(page) === 9, await charts(page));
    check('ok: no page errors', page.errors.length === 0, page.errors);
    await page.context().close();

    // Slow library: switch pages while it is on its way.
    page = await open(browser, server, 'ok', { delay: 1500 });
    for (const name of ['rotation', 'caselogs', 'rotation', 'caselogs', 'rotation']) {
      await go(page, name);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(2000);
    const log = await page.evaluate(() => window.chartLog || []);
    check('slow: each rotation chart built once, on screen, and nothing else', log.length === 6 && log.every(c => c.visible), log);
    check('slow: no page errors', page.errors.length === 0, page.errors);
    await page.context().close();

    page = await open(browser, server, 'ok', { delay: 1500 });
    await go(page, 'rotation');
    await page.waitForTimeout(150);
    await go(page, 'admin');
    await page.waitForTimeout(2000);
    check('slow: nothing drawn on a page the user left', await charts(page) === 0, await charts(page));
    await go(page, 'rotation');
    await page.waitForTimeout(400);
    check('slow: charts drawn on return', await charts(page) === 6, await charts(page));
    await page.context().close();

    await checkEverythingWorks('no CORS header', browser, server, 'nocors');
    await checkEverythingWorks('older browser', browser, server, 'ok', () => { delete AbortSignal.timeout; delete window.requestIdleCallback; });

    // No CORS header, and then the plain <script> hangs: one timeout covers both.
    page = await open(browser, server, 'nocors-hang');
    await go(page, 'caselogs');
    await page.evaluate(() => { setTimeout(exportCasesCSV); });
    await page.waitForTimeout(5000);
    check('no CORS + hang: slow export says so within 5s', /still preparing/i.test(await toasts(page)), await toasts(page));
    await page.waitForTimeout(LIB_TIMEOUT - 4500);
    check('no CORS + hang: export gives up after one timeout', /export unavailable/i.test(await toasts(page)), await toasts(page));
    check('no CORS + hang: no page errors', page.errors.length === 0, page.errors);
    await page.context().close();

    await checkBrokenThenRecovered(browser, server, 'refuse', 300);
    await checkBrokenThenRecovered(browser, server, 'rubbish', 300);
    await checkBrokenThenRecovered(browser, server, 'hang', LIB_TIMEOUT + 500);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

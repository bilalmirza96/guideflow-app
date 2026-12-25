// The rotation page is the post-login landing page: once loaded it must go idle, not animate forever.
// Run: node prototype/tests/idle-pulse.test.js   (needs playwright; no network)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const html = fs.readFileSync(path.join(__dirname, '..', 'guideflow-app.html'));
const PAGES = ['home', 'caselogs', 'admin', 'rotation', 'fellowship', 'heatmap'];
let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || detail === undefined ? '' : ' - got ' + JSON.stringify(detail)}`);
};

// On-Call Today dot, located by its heading so the test does not depend on how it is styled.
const dotState = page => page.evaluate(() => {
  const title = [...document.querySelectorAll('#page-rotation .panel-title')].find(t => t.textContent.trim() === 'On-Call Today');
  const dot = title.querySelector('div');
  const probe = document.body.appendChild(document.createElement('div'));
  probe.style.background = 'var(--ac-green)';
  const green = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const s = getComputedStyle(dot);
  return {
    running: dot.getAnimations().filter(a => a.playState === 'running').length,
    solid: s.opacity === '1' && s.visibility === 'visible' && s.backgroundColor === green && dot.offsetWidth === 8 && dot.offsetHeight === 8,
  };
});
const endless = page => page.evaluate(() => document.getAnimations()
  .filter(a => a.effect.getComputedTiming().endTime === Infinity)
  .map(a => `${a.animationName} on ${a.effect.target.outerHTML.slice(0, 80)}`));
// Resolves after a rendered frame, so leaving a page really drops its animations, as it does for a user.
const go = (page, name) => page.evaluate(n => {
  isLoggedIn = true;
  navigate(n);
  return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
}, name);

(async () => {
  const server = http.createServer((q, s) => { s.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); s.end(html); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const open = async opts => {
    const page = await browser.newPage(opts);
    await page.route('**/*', r => r.request().url().startsWith(url) ? r.continue() : r.abort());
    await page.goto(url);
    return page;
  };
  try {
    const page = await open({ reducedMotion: 'no-preference' });
    for (const name of PAGES) {
      await go(page, name);
      const found = await endless(page);
      check(`${name}: no endless animation`, found.length === 0, found);
    }

    for (const visit of ['first visit', 'return visit']) {
      await go(page, 'home');
      await go(page, 'rotation');
      check(`${visit}: dot pulses on arrival`, (await dotState(page)).running === 1);
      await page.waitForTimeout(4600);
      const s = await dotState(page);
      check(`${visit}: dot is at rest within 5s`, s.running === 0, s);
      check(`${visit}: resting dot is solid green`, s.solid, s);
    }

    // The recording indicator is meant to run for as long as dictation is open, and only then.
    const recording = () => page.evaluate(() => document.querySelector('.pulse-dot').getAnimations().length);
    await go(page, 'caselogs');
    check('dictation closed: indicator not animating', await recording() === 0);
    await page.evaluate(() => openDictation());
    check('dictation open: indicator animating', await recording() === 1);
    await page.evaluate(() => closeDictation(false));
    check('dictation closed again: indicator not animating', await recording() === 0);

    const reduced = await open({ reducedMotion: 'reduce' });
    await go(reduced, 'rotation');
    const r = await dotState(reduced);
    check('reduced motion: dot never pulses', r.running === 0, r);
    check('reduced motion: dot is solid green', r.solid, r);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

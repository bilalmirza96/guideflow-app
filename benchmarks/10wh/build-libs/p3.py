f='prototype/tests/on-demand-libs.js';t=open(f).read()
def r(a,b):
    global t
    assert t.count(a)==1,a; t=t.replace(a,b)
r("""    const send = (type, body) => { res.writeHead(200, { 'content-type': type, 'cache-control': cache }); res.end(body); };""",
"""    const cors = host && !(host === 'cdnjs' && /^nocors/.test(state.cdn)) ? { 'access-control-allow-origin': '*' } : {};
    const send = (type, body) => { res.writeHead(200, { 'content-type': type, 'cache-control': cache, ...cors }); res.end(body); };""")
r("""      if (state.cdn === 'hang') return;
""","""      if (state.cdn === 'hang') return;
      if (state.cdn === 'nocors-hang' && !req.headers.origin) return; // the plain <script> hangs
""")
r("html = html.split(origin).join('/' + key);","html = html.split(origin).join(`http://localhost:${server.address().port}/${key}`); // cross-origin to 127.0.0.1")
r("async function open(browser, server, cdn, delay = 0) {","async function open(browser, server, cdn, { delay = 0, init } = {}) {")
r("  await page.addInitScript(recordFrames);\n","  await page.addInitScript(recordFrames);\n  if (init) await page.addInitScript(init);\n")
assert t.count("'ok', 1500)")==2; t=t.replace("'ok', 1500)","'ok', { delay: 1500 })")
r("""(async () => {
  const server""","""async function checkEverythingWorks(name, browser, server, cdn, init) {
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
  const server""")
r("""    await checkBrokenThenRecovered(browser, server, 'refuse', 300);
""","""    await checkEverythingWorks('no CORS header', browser, server, 'nocors');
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
""")
open(f,'w').write(t)

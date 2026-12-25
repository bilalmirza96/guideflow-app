# 10x Win Hunt: hunter brief
Repo: @WORK@/trees/main (READ ONLY for hunters; copy to your own dir under
@WORK@/hunt-<domain>/ to instrument or prototype).
The app = prototype/guideflow-app.html (single-file, 222KB; published to GitHub Pages by prototype/publish.sh).
prototype/pages/*.html + shared.js/css are generated from it by `node prototype/proto.js split`. No backend, build, or DB exists.
Harness: @WORK@/harness/{server.js,startup.js,dbg.js}. Do not edit; import from it.
  require('.../harness/server') -> start(root,{cdn:'ok'|'refuse'|'hang',feedItems,feedDelay}), throttle(page,{net:'fast|4g|slow3g',cpu}).
  Run your scripts with cwd or require paths such that `require('playwright')` works (it works from any dir). chromium.launch({args:s.args}).
  External hosts are blocked in this sandbox; the harness serves pinned npm copies on loopback. Fonts 404/CORS there: fixture artefact. Feed is synthetic (~700 items is an assumption, not a measurement of the real feed): vary it.
  Top-level consts/functions in the page's classic script are callable from page.evaluate by name; login state: evaluate("isLoggedIn=true;navigate('rotation')").
RULES
- Measure today's behaviour first. No number, no theory. At least 5 runs (3 if slow), report median and range.
- TIMING LOCK: wrap every timing run in `flock @WORK@/timing.lock timeout 100 node x.js` so agents don't pollute each other. Keep each run to about a minute.
- Real user paths only. Label synthetic scale (say 100 / 850 / 5,000 / 20,000 rows; ACGME graduation is 850 major cases) and say what is realistic. Do not inflate: a 10x on a 1ms operation isn't a win; say so.
- Prove cause: change one thing in your copy, re-measure. Say what a fix must preserve functionally.
- Test bad conditions relevant to you: huge accounts, slow network, 4-6x CPU throttle, dropped connection.
- No git commits, pushes, PRs or edits in the repo.
RETURN (under 500 words): table of candidates [what, file:line, before, after prototype, ratio, realistic scale, confidence, risk], things you ruled out with numbers, functional bugs noticed, and script paths.

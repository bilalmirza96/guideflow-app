**No new 10x win.** The important result is about deployment: the three PRs do not reach a newer copy of the app that sits in the Pages repo.

## What ships
The live sites are blocked here (403), so I saw neither.

**Vercel**
- *Evidence:* GitHub deployment records show "success" for every recorded Production deploy, including 60d1186 (which deleted the app) and 2577453 (current main). PR previews also succeed. After 60d1186 no commit has package.json, vercel.json or any index.html. Commit-to-deploy gaps were 43-78s with Next.js, 9-31s for three of the four later deploys.
- *Inference:* it now serves the repo as static files. `/` (the README "Live" link) probably 404s, and the app would be at `/prototype/guideflow-app.html`.

**GitHub Pages** (I cloned the public `guideflow-html` repo read-only; did not run publish.sh)
- *Evidence:* its workflow uploads the whole repo. `index.html` is byte-identical to main (blob 703afc4).
- *Evidence:* it also holds **`guideflow-app.html`** (228 KB), last edited 2026-03-25, after main's last commit. It adds a landing page and "demo-ready" login, and exists nowhere in this repo. publish.sh only overwrites index.html.
- *Inference:* it is live at `/guideflow-html/guideflow-app.html`. Which URL the friend opened is unknown: **ask the user**.

## The newer copy still has the three known problems
4G, 4x CPU, synthetic feed. "After" is a scratch port of all three PRs.

| | before | after |
|---|---|---|
| First paint (5 runs) | 1372 ms [1344-1400] | 308 ms [292-324] (4.5x) |
| First paint, CDN hangs (2 runs) | none in 12 s | 332 ms |
| Endless animations on rotation | 1 | 0 |
| Feed requests, 3 navigations | 2 | 1 |

These are the PR #1-3 wins, not new ones. The combined diff fails on 3 of 15 hunks there; I ported those by hand. Merging to main won't fix this file.

## (1) Old Next.js app (60d1186^)
Installed from yarn.lock with scripts off; Next 14.2.35 builds. **Nothing here can be filed against main, because the code is gone.**
- **First-load JS:** 87-99 KB per route, but 166 KB for `/case-logs` (Chart.js). Lazy loading would save at most about 1.8x (not prototyped).
- **First paint:** 124-172 ms fast; 904-1000 ms on 4G/4x CPU.
- **Long tasks, 4G/4x CPU:** 982 ms on case-logs, 141-374 ms elsewhere.
- **Client navigation, 4x CPU:** 41-44 ms; case-logs 167 ms [111-362].
- **Idle:** 1-3 ms per 5 s; case-logs 235 ms, not traced.
- **Data files:** under 9 KB each. Keystroke re-render not measured (script failed); that table has 5 rows.
- **Bugs:** the total-cases donut renders all black (`canvasRef` in donut-chart.tsx is never attached, so its colours never apply). Trend-chart axis labels are nearly invisible. Three sidebar links (`/rotation/procedures`, `/on-call`, `/guidelines`) 404.

## (2) prototype/pages/*.html
Same on main and the combined tree:
- All 7 throw on load. Six give the reported `addEventListener` error; login.html gives `setting 'innerHTML'`.
- **Navigation is dead:** `navigate()` threw for all five targets tried, on every page. Charts never draw (0 of 3 on caselogs, 0 of 6 on rotation).
- **Cause:** proto.js `split` rewrites `navigate()` only in shared.js, which no page loads (0 references). Pages inline the single-file version, which needs elements that were removed. Swapping in the multi-page `navigate()` plus null guards made `navigate('admin')` work when called from script. `innerHTML` errors remain, and a real click failed in my test (button not visible), so this is a partial fix.
- **Cost if repaired** (measured by loading the page directly):

| | single-file | split page |
|---|---|---|
| fast | 12 ms [11-18] | 156 ms [140-176] |
| 4G, 4x CPU | 46 ms [41-63] | 900 ms [788-948] |

  In-memory login and logged cases would also be lost on each navigation.
- **Reach:** nothing in the app links to them and they are not in the Pages repo. On Vercel they are probably reachable by typed URL only. Treat them as dev artefacts: fix or delete for correctness, not speed.

## Decisions for the user
1. Which URL did the friend use?
2. Should the 25 March copy be brought back into this repo, so there is one source and the PRs cover it?
3. Correct the README: Live link, stack and deploy text are out of date.

No repo edits; my server is stopped. Everything is in `@WORK@/hunt-ships/`: `scripts/{split,navcost,next,forkstart,splitfix}.js`, `ghpages/repo` (Pages clone), `forkfix/guideflow-app.html` (ported copy), `next/` (old app).

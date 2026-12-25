**The fix is committed locally and not pushed. Login now paints even when the CDN hangs. The cost is a slower first chart for anyone who logs in immediately on a slow link.**

- Worktree: `@WORK@/trees/on-demand-libs`
- Branch: `perf/on-demand-libs`, sha `a1ada5bd7581f9f0de07763cb6e9a40dc3ca648f`

**Changes** (`prototype/guideflow-app.html` +54/-14, new `prototype/tests/on-demand-libs.js`)
- `loadLib()` keeps one shared promise per library, with a 15s timeout, and forgets failures so later calls retry.
- It uses an abortable `fetch` plus a blob script. With a plain `<script>`, a retry of the hung URL still hadn't loaded 25s after the server recovered. This relies on cdnjs sending CORS headers, which I couldn't check from the sandbox, so **try it once against live cdnjs before merging.**
- Libraries warm in idle time, Chart.js first. Warming all four together made the immediate first chart much slower (4g 2289ms, slow3g 5647ms).
- Fonts load without blocking, with a noscript fallback. Login is the initially active page.
- Charts draw only for the latest request on a visible page.
- A chart failure shows a toast.
- `loadBTKFeed` gains one line.

**Before/after** (ms, median [range], n=5, alternating; 4g and slow3g at 4x CPU)

| | base | fix |
|---|---|---|
| Usable, fast | 160 [149-161] | 145 [132-161] |
| Usable, 4g | 1412 [1400-1421] | 504 [495-513] |
| Usable, slow3g | 4717 [4698-4726] | 1459 [1458-1463] |
| Usable, 4g hung | never (8s cap) | 492 [482-504] |
| FCP, 4g | 1304 [1296-1316] | 288 [284-296] |
| FCP, slow3g | 4620 [4616-4624] | 672 [672-684] |
| Login→chart now, fast | 144 [140-145] | 140 [137-143] |
| **Login→chart now, 4g** | 358 [338-398] | **1051 [930-1230]** |
| **Login→chart now, slow3g** | 366 [350-431] | **4077 [4063-4205]** |
| Login→chart after 8s idle, fast | 140 [138-141] | 139 [139-140] |
| Login→chart after 8s idle, 4g | 355 [301-429] | 344 [305-388] |
| Login→chart after 8s idle, slow3g | 271 [265-276] | 276 [260-291] |

"Now" means a scripted login the instant the page is usable, faster than a person could manage. From page open to first chart in that case, 4g improves (1815→1568) and slow3g worsens (5171→5551).

**Tests**
- `node prototype/tests/on-demand-libs.js` passes. It covers ok, slow, refused, rubbish and hung CDN, recovery, and rapid page switches. Base fails 18 checks.
- With the real libraries, 9 screenshots and the CSV are identical to base. All 9 charts, theme toggle, login and onboarding work with no page errors.
- `proto.js split` succeeds on a copy. Split pages neither gain nor break: they have the same errors as base, and `proto.js` has its own blocking tags. Importing `home` from the un-regenerated split page would bring back the dashboard flash.

**Limits**
- With a hung CDN, the podcast fallback and export toast can take up to 15s.
- Not tested: Safari/Firefox, real TLS, live cdnjs. Huge accounts don't apply.
- I added no decision record, because the brief limits edits to the app file and tests.

**Existing issues, not fixed**
- The Cloudflare `email-decode` script delays login readiness by a round trip. I kept it because it decodes the obfuscated emails.
- Every split page throws on load.
- Rotation charts test `body.light`, but the theme toggle sets `data-theme`, so they always use dark colours.
- The podcast feed is fetched on the login page and competes with Chart.js for bandwidth.

**Win: high. Risk: low to medium.**

Evidence is in `@WORK@/build-libs/`: `time.js`, `all2.log`, `func.js`, `func.log`, `retry.js`.

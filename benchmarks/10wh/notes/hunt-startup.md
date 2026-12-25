STARTUP: the four cdnjs scripts dominate first paint and login. The fonts CSS costs little when healthy, but it kills the page on its own if it hangs. The only 10x-class win is the hang case. Healthy slow networks gain 3-6.5x.

Baseline reproduced with your `startup.js` (FCP): 172ms fast, 1456ms 4g/cpu4, 4672ms slow3g/cpu4, never in 20s on hang.

**My metric:** "usable" = login visible, handler defined, parsing finished. All tables are cpu4, medians, n=5 unless marked.

| Variant | 4g FCP / usable | slow3g FCP / usable |
|---|---|---|
| today | 1368 / 1585 | 4660 / 4802 |
| minus 4 scripts | 576 / 652 | 1096 / 1645 |
| minus fonts CSS | 1356 / 1515 | 4628 / 4750 |
| minus scripts, fonts, email-decode | 344 / 499 | 700 / 1318 |
| **on-demand prototype** | **324 / 498** | **712 / 1357** |
| `defer` + async fonts | 340 / **1328** | 704 / **4757** |

The fonts CSS is masked by the scripts. Once they are gone it costs about 200ms FCP on 4g and 400ms on slow3g.

**Per script**

| Script | gzip KB | 4g usable saved if removed alone | usable if it is the only third party, 4g / slow3g (n=3) | exec at cpu4 |
|---|---|---|---|---|
| Chart.js | 69 | 427ms | 976 / 2914 | 18ms |
| rss-parser | 55 | 387ms | 936 / 2674 | 42ms |
| date-fns | 22 | 195ms | 741 / 2011 | 23ms |
| PapaParse | 7 | 131ms | 638 / 1520 | 1ms |

**Hang (4g/cpu4)**
- These never painted: fonts only, Chart/rss/Papa/date-fns together, or PapaParse alone. I waited 7s, n=1-2; all five hanging got one 20s run.
- Fixing only scripts or only fonts still leaves a blank page.
- With `defer` and hung scripts, FCP is 520ms but login never appears, because it waits for DOMContentLoaded (:2647).
- On-demand prototype: FCP 320, usable 446 [426-459], n=5.

**Candidates** (`prototype/guideflow-app.html`)

| What | Line | Before → after | Ratio | Confidence | Risk |
|---|---|---|---|---|---|
| Load libs on demand + async fonts CSS, hang | 8-12 | never → 446ms usable | unbounded | high | low-medium |
| Same, slow3g | 8-12 | FCP 4660→712; usable 4802→1357 | 6.5x; 3.5x | high | same |
| Same, 4g | 8-12 | FCP 1368→324; usable 1585→498 | 4.2x; 3.2x | high | same |

The prototype also makes login the initial page, drops the email-decode tag and drops the login-time feed call. It idle-prefetches the libs after load.

**Libraries login needs: none.** First uses:
- **Chart:** :1915 (rotation, 100ms after navigate) and :1939 (caselogs).
- **RSSParser:** :2323.
- **Papa:** :2416, on export click.
- **dateFns:** :2431.

The 200ms timer at :2647 runs the RSS and date-fns code during login, but only fills the hidden home page. `navigate('home')` and `navigate('rotation')` rerun both.

**A fix must preserve:** 9 charts, theme redraw, CSV export, deadlines, podcasts and email autofocus. Base and prototype matched on all of these, and the login screenshots were byte-identical. I did not time the first chart after login, or test charts/export with the CDN hung.

**Ruled out**
- **Repeat visits (warm cache):** usable 129→97ms fast, 251→196ms 4g. Not a win. Expired-cache visits were not measured.
- **Minifying:** saves 1.7KB gzip; no measurable gain (498 vs 506ms).
- **Inline CSS/JS:** CSS parse 0.6ms, JS about 16ms at cpu4. HTML parse is 133ms.
- **email-decode removal alone:** no gain on 4g.

**Bugs**
1. `page-home` starts active (:802), so the dashboard can paint before login. The gap is about 150-600ms, and indefinite with `defer` + hang.
2. :1896 `/cdn-cgi/...email-decode` should 404 on GitHub Pages (inferred; host blocked). Emails at :1141-1147 would then stay "[email protected]".
3. `rotChartsBuilt=true` is set before Chart is used, so one CDN failure leaves rotation charts blank until reload (from reading).
4. In `pages/`, only `caselogs.html` includes Chart.js and none include the other three libs. Rotation charts and CSV export should fail there (from reading).
5. Login triggers a full podcast feed fetch.

**Limits:** no DNS/TLS cost is modelled, so real third-party cost is probably higher. I could not check that the cdnjs URLs resolve. Real font files are not served.

**Scripts** in `@WORK@/hunt-startup/`: `build.js` (variants in `v/`, prototype is `v/lazy/index.html`), `server2.js` (harness copy with per-resource hang), `run.js`, `plan.js`, `all2.sh`, `cpu.js`, `func.js`, `feed.js`. Results: `all.log`, `all2.log`, `cpu.log`. The repo is untouched.

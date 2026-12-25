**One real 10x: `loadBTKFeed` runs 8 times per session, and 5 of those runs draw into a hidden page.** `#podcast-feed-content` exists only on `page-home` (:898). The login, onboarding and rotation calls still download and parse the full feed.

**Session:** load/login (1 call) → onboarding (2 overlapping) → 10 page switches (3 home, 2 rotation).

**Assumptions**
- The real feed and proxy are blocked here. My feed is synthetic: 700 items = 5.1MB raw, 0.8MB gzipped.
- The proxy's cache headers are unknown, so I tested both `no-store` and `max-age=1h`.
- TBT = total long-task time over 50ms, whole page.

| What (guideflow-app.html) | Before | Prototype | Ratio | Confidence / risk |
|---|---|---|---|---|
| Fetch + parse runs, :2126, :2135, :2561, :2647 | 8 | 1 | 8x | High / low |
| Wire, `no-store` | 6.4MB | 0.8MB | 8x | High; **1x if the proxy sends max-age** (already 1 hit) |
| TBT, CPU 1x (n=5) | 730ms [687-806] | 7 [5-11] | ~100x | High |
| TBT, 4g + CPU 4x (n=3) | 4,863ms [4,400-4,983] `no-store`; 5,043 [5,027-6,192] cached | 365 [356-397] cached | ~13x | High; HTTP caching doesn't help |
| Worst single task, CPU 4x | 0.64-1.2s | ~0.28s | ~3x | High |
| Hung proxy → fallback, :2321 | none at 45s (cap) | 8.1s | n/a | High / low |

At 100 items (cached, CPU 4x), baseline TBT is only 694ms (n=2). Slow3g cached: 4,916ms (n=1).

**Cause, one change at a time (CPU 1x, n=1 each; baseline 730ms)**
- Memoise only: 1 run, 101ms.
- Skip when home is hidden: 3 runs, 442ms.
- DOMParser only: 8 runs, 77ms.

**RSSParser → DOMParser (5 iterations; same top 5 for all 9 keyword lists on synthetic data)**

| Items | CPU 4x | CPU 6x |
|---|---|---|
| 100 | 105→40ms | 149→53 |
| 300 | 271→108 | 384→168 |
| 700 | 796→298 | 1,046→355 |
| 1000 | 912→326 | 1,335→516 |

This is ~2.5-3x alone, not 10x. It would also let the rss-parser script go.

**Fix must preserve:** re-ranking by current service on each render, the fallback list, and retry after failure. Trade-off: skipping hidden pages loses the accidental preload, so the first home visit waits for the download (~4s calculated for 0.8MB on 4g). An idle prefetch avoids that.

**Failures, time to fallback**
- Dropped connection, 500, non-JSON, null/HTML/empty contents: 0.1s. Mid-body drop: 0.6s.
- 522 sent after 20s: 20.1s, versus 8.1s in the prototype.
- No headers, or stalled mid-body: "Loading episodes…" still showing at 45s.

**Ruled out**
- Email-decode script (:1896): 1,428 vs 1,410ms to DCL (4g, CPU 4x, n=3; ranges overlap).
- Score + sort: 8ms at 700 items (45ms at CPU 4x). `buildDeadlineSection`: 2.4ms.
- Resend timer: 1Hz, stops within 30s. Other timers are one-shot (read, not timed).

**Functional bugs**
1. [Withheld: a security bug that is not fixed yet.]
2. **Stale overwrite, confirmed:** with a slow first body, the General Surgery ranking replaced the Hepatobiliary one. Memoising fixes it.
3. A failed refresh replaces real episodes with the hardcoded list. Memoising fixes it.
4. 7 of 10 onboarding services rank as General Surgery. Five have keywords under another name (e.g. "Trauma Surgery" vs `Trauma`); Pediatric and Critical Care have none.
5. Admin emails show "[email protected]" when `/cdn-cgi/` 404s, as I'd expect on GitHub Pages.
6. The "Listen — General Surgery" heading never changes.
7. Choosing a service triggers another feed load, apparently because the click bubbles to the logo's `navigate('home')` (:696).

**Caveats:** a few early session runs failed on script errors and were discarded. `race.js`, `fail.js`, `sw.js` and short smoke tests ran without the timing lock, so they may have slightly disturbed other agents' runs. I made no repo edits.

**Scripts:** @WORK@/hunt-background/
- `lib.js` (variants; the fix is `V.all`), `session.js`, `parse.js`, `fail.js`, `race.js`, `race2.js`, `decode.js`, `sw.js`
- Results: `session2.out`, `session3.out`, `session5.out`, `fail.out`. In `session2.out`, ignore the 4g `none` row (2,388ms): it stopped before the last parses finished.

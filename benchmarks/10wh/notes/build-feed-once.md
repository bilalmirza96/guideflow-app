**perf/feed-once is committed locally, not pushed.** The feed now loads once per session: 8x fewer downloads, and about 6x less blocking time at 700 items, not the hunter's 100x. That prototype also replaced RSSParser with DOMParser, which was out of scope.

- Worktree: @WORK@/trees/feed-once
- Commit: 4a4653403c8f261966ed5990d88b660253d4a2c3
- Diff: prototype/guideflow-app.html (+41/-11) and new prototype/tests/podcast-feed.test.js

**What changed**
- `refreshBTKFeed()` does one shared load. Results are reused for 1 hour, and a failed refresh keeps the real episodes.
- Off the home page, `loadBTKFeed` only schedules an idle prefetch. On home it re-ranks for the current service.
- `navigate('home')` now calls it immediately instead of after 100ms.
- The fallback list shows after 8s and the request aborts at 45s. I avoided a hard 8s abort because slow 3G needs longer (15s after opening home at 700 items).

**Merge note:** the parser is used on one line, `const feed = await new RSSParser(parserOptions).parseString(contents);`. An on-demand library load placed before it must eventually settle, or the shared load never clears.

**Session: login, onboarding, 10 page switches** (median [range]; synthetic feed, **the real feed's size is unknown**)

| Items, conditions | Downloads | KB | Blocking ms, base | Blocking ms, fix |
|---|---|---|---|---|
| 100, cpu1 | 8→1 | 960→120 | 0 | 0 |
| 300, cpu1 | 8→1 | 2787→348 | 53 [36-100] | 17 [10-23] |
| 700, cpu1 | 8→1 | 6419→802 | 571 [552-601] | 90 [80-100] |
| 1000, cpu1 | 8→1 | 9080→1135 | 985 [959-1058] | 143 [136-150] |
| 100, 4g/cpu4 (n=3) | 8→1 | 960→120 | 566 [453-602] | 277 [228-327] |
| 700, 4g/cpu4 (n=3) | 8→1 | 6419→802 | 4302 [4146-4421] | 936 [749-959] |

n=5 unless noted. **At 100 items only the 8x download ratio applies:** blocking time is zero either way at cpu1, and 2x better at cpu4. The longest single task is unchanged.

**First home visit, ms until the final list shows** (n=5)

| Case | Base | Fix |
|---|---|---|
| 700, fast, right after login | 555* | 11 |
| 700, fast, after idle | 18 | 14 |
| 700, fast, home opened at page load | 574 | 488 |
| 700, 4g/cpu4, right after login | 7185 | 2834 |
| 700, 4g/cpu4, after idle | 3848* | 53 |
| 100, 4g/cpu4, right after login | 1573* | 26 |
| 700, slow3g/cpu4 (n=3) | not within 30s | 15267 (fallback at 8s) |

*Base already showed an earlier list in 5-26ms, then replaced it.

**Bad conditions (all pass)**
- Drop, mid-body drop, 500, non-JSON, null contents, non-RSS and an empty feed: fallback shows, and the next visit recovers.
- Hang and mid-body stall: fallback within 10s, aborted, then recovers.
- An 11s proxy: fallback first, then real episodes.

**Checks**
- The new test passes in full; it failed on base.
- Base and fix matched on page errors (none), charts, CSV, theme, login, onboarding and episode HTML. Screenshots of 6 pages match, except one 1-level pixel column on case logs. Deadlines were checked only through the home screenshot.

**What got worse**
- Heap is +1.7MB at 700 items (2.24→3.90MB). Without the string copy it would be 8.92MB.
- Opening home does the ranking inside the click: 7ms, or 36ms at cpu4.
- After a hang, visits within 45s share the hung request instead of retrying.
- On slow links the hardcoded fallback appears briefly before the real episodes.

[Withheld: a security bug that is not fixed yet.]

**Split pages:** `node proto.js split` succeeds on a copy. The pages gain nothing: guidelines.html already throws at startup on base ("Cannot read properties of null (reading 'addEventListener')"), so the feed never loads there. Same with the fix.

**Not fixed:** switching service while on home doesn't re-rank until the next visit, as before.

**Untested:** the real feed and proxy, Safari and Firefox (including the no-`requestIdleCallback` path), and merging with perf/on-demand-libs.

**Win: high** for data use and slow devices with a large feed, **low to medium** at 100 items. **Risk: low.**

Measurement scripts and raw output: @WORK@/build-feed/

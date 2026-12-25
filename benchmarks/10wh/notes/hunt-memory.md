**There is no memory leak and no latency drift, so there is no 10x win in this domain. "Canvas is already in use" does not happen today.** The real long-session cost is that the podcast feed is downloaded and parsed again on every visit to home or rotation.

**Current file, one session** (mixed pages, a theme toggle every 20 switches, a case logged and exported every 25, forced GC):

| switches | heap MB | DOM nodes | listeners | charts | page errors |
|---|---|---|---|---|---|
| 0 | 2.23 | 5435 | 139 | 0 | 0 |
| 10 | 4.22 | 5442 | 185 | 9 | 0 |
| 50 | 4.38 | 5464 | 185 | 9 | 0 |
| 200 | 4.69 | 5524 | 185 | 9 | 0 |

- **Growth:** the rise from 0 to 10 is one-time chart creation. Node growth fits the 8 logged cases.
- **Leftovers:** pending timers, intervals and unrevoked blob URLs were 0 at every checkpoint. A second 200-switch run (4.98MB) found 1 detached element.
- **Latency:** median synchronous navigation, first vs last quarter: rotation 4.1 → 4.0ms, caselogs 6.8 → 7.0ms, home 2.9 → 3.7ms.

**Canvas error:** the `rotChartsBuilt` guard (line 1906) prevents it. With the guard removed in a copy, 39 of 40 rotation visits threw. The throw comes after the feed and deadline calls, so the old charts stay up. `initCharts` destroys its charts correctly.

## Candidates

| what | line | before | after | ratio | confidence | risk |
|---|---|---|---|---|---|---|
| Cache the parsed feed | 2313; callers 2126, 2135 | 4,686ms long tasks (4,027–5,343) | 533ms (395–631) | 8.8x | High on cause, low on real size | Low |
| Same, 100-item feed | same | 916ms (758–923) | 369ms (199–518) | 2.5x | same | Low |
| Bars stuck at 0% (bug) | 2663 | 18/18 bars at 0 | normal | n/a | High | Low |

- **Feed conditions:** totals over 20 switches at 4x CPU, 5 runs per arm at 700 items and 3 at 100. Fetches fall from 9 to 1. Item count and size are synthetic; the real feed was not measured.
- **Wasted on rotation:** the feed only renders into `#podcast-feed-content` (line 898), on the home page. Rotation's own podcast card is static, so its fetch and parse show the user nothing there.
- **The fix must keep:** rescoring when the service changes, retry after failure, the fallback list, and a refresh interval (I used 1 hour).
- **Prototype trap:** caching the parsed strings directly held about 5MB extra. Copying the needed fields through JSON cut that to about 1.7MB.

## Functional bugs

1. **Progress bars stick at 0%.** Two quick Case Logs activations make `animateBars` save its own temporary "0%" as the target.
   - Stuck in 5/5 runs at a 50ms gap, 3/5 at 80ms, and 0/5 at 120ms and above. At 4x CPU, 0/3 at 100, 150 and 250ms.
   - Clicks were scripted `.click()` calls, so this needs a very fast double click.
   - It persisted after leaving and revisiting (tested once). Keeping the target in `dataset.w` fixed it in 10/10 runs.
2. **Rotation charts ignore the theme.** Line 1907 checks `body.light`, but `toggleTheme` sets `html[data-theme]`, and the guard blocks a rebuild. In light mode the "Required" bars, doughnut tracks and gridlines are effectively invisible (`rot2.png`). The fix is to keep the instances, then destroy and rebuild on toggle; simply removing the guard brings the canvas error back.
3. **Toasts close early.** `showToast` (2158) never clears the old timer. A second toast 2s after the first stayed 810ms instead of 2,800ms.

## Ruled out

- Leaving rotation within 40ms and returning: charts size correctly.
- By reading only: the resend timer clears itself, and document listeners are registered once.

## Not tested

- Slow or dropped network with overlapping feed requests; fetches are never aborted.
- The split `pages/*.html` build.
- Real multi-hour wall-clock sessions.
- The heap and latency table is one run per arm, not five.

No repo files were changed.

**Scripts** in `@WORK@/hunt-memory/`:
- `@WORK@/hunt-memory/sess.js` (sessions)
- `@WORK@/hunt-memory/pair.sh` (feed comparison)
- `@WORK@/hunt-memory/bugs.js` (exceeds the 100s limit; use the next three)
- `@WORK@/hunt-memory/bugs4.js`
- `@WORK@/hunt-memory/theme.js`
- `@WORK@/hunt-memory/bugsfix.js`
- App copies are in the subfolders `cur`, `noguard`, `memo` and `barfix`.

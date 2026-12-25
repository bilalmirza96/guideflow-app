# 10x Win Hunt: benchmarks and notes

Saved work from the performance hunt behind PRs #1, #2 and #3. Nothing here ships with the app. The hunt is paused.

## Set up

```
bash benchmarks/10wh/setup.sh /path/to/new/folder
cd /path/to/new/folder
```

It needs git, node, npm, `patch`, and Playwright with Chromium. Timing scripts also use `flock` and `timeout` (Linux). `setup.sh` fills in the `@WORK@` path markers, checks out the app versions at pinned commits into `trees/`, installs the four third-party libraries, and rebuilds each modified copy of the app from `variants/`. The scripts do not run straight from this folder.

The harness serves everything from this machine. The podcast feed is made up (700 items unless stated), and no DNS or TLS cost is included.

## Rerun

Run one timing at a time: `flock timing.lock timeout 100 node ...`. Commands are run from inside each folder.

| Folder | What it measures | Command | Saved results |
|---|---|---|---|
| `harness` | First paint: healthy, slow, refused and hung CDN | `node startup.js ../trees/main/prototype` | `../verify/st-*.out` |
| `hunt-startup` | What each blocking library and font costs | `bash all2.sh`, or `node run.js base,lazy 4g 4 5` | `all.log`, `all2.log`, `cpu.log` |
| `hunt-rendering` | Paint, scroll, theme, idle CPU | `node idle.js 1 base,finite`, `node act.js 1 1 base`, `node load.js`, `node fcp.js` | `*.out` |
| `hunt-interactions` | Clicks with 5 to 20,000 rows | `bash rest.sh`, or `node ops.js base 4 5 850 'submitCase$'` | `all.log`, `rest.log` |
| `hunt-memory` | Leaks over long sessions | `node sess.js cur 0,10,50,200 700 700 4` | tables in the notes |
| `hunt-background` | Podcast feed and failures | `node session.js base,all fast 1 700`, `node fail.js base` | `session*.out`, `fail.out` |
| `hunt-database` | The design in `docs/schema.md` (no database exists) | see below | `cand.out`, `extra.out`, `secdef.out` |
| `hunt-ships` | Split pages, and the newer `guideflow-html` copy | `cd scripts && node split.js ../../trees/main/prototype` | tables in the notes |
| `hunt-repeat` (unfinished) | Return visits, service workers | `bash run.sh` | `matrix.txt` |
| `hunt-continuous` (unfinished) | Paint cost while typing, scrolling, idling | `bash q1.sh` | `q1.out` |
| `hunt-journeys` (unfinished) | A full visit, login to export | `bash all2.sh`, `node journey.js ../verify/merged/prototype 4 4g` | `all.log`, `journey.log` |
| `build-libs` | PR #1 before/after, and first-chart options | `bash all2.sh`, `bash var.sh` | `all2.log`, `var.log`, `func.log` |
| `build-feed` | PR #3 before/after | `bash batch.sh` | `session.out`, `first.out`, `heap.out` |
| `fix-idle-pulse` | PR #2 before/after | `bash loop.sh` | `bench.out` |
| `verify` | Coordinator's re-checks | `bash pulse.sh`, `bash round2.sh` | `*.out`, `round*.txt` |

After setup, one short script per area was run from a fresh folder and started correctly, except `hunt-database`, which was not rerun. The long batches were not repeated.

**Database:** start a PostgreSQL 16 cluster on port 55432 matching `hunt-database/env.sh`, with databases `h5` and `h50` and a non-owner role `app`. Those cluster steps were typed by hand and not saved. Then use `extract.js`, `load.sql`, `cand.sh`, `search.sh` and `extra.sh`. The large data set takes about 9 GB.

**Newer app copy:** `hunt-ships/fork` is the `guideflow-app.html` found in the public `guideflow-html` repo. `hunt-ships/forkfix` is the same file with all three fixes ported by hand. It is a trial and was never published.

`notes/` holds each agent's report, written before review, so some commit ids and details differ from the final PRs. `harness/BRIEF.md`, `FIXBRIEF.md` and `ROUND2.md` are the instructions they worked from.

## Unfinished leads

1. **Grain texture overlay.** On a simulated phone, removing it cut summed raster time on the rotation page from 457 to 31, a PNG tile gave 57, and a fixed 200px tile gave 219 (`hunt-continuous/q1.out`, partial run). Treat with care: raster runs off the main thread, and this browser paints in software. The first-round report found only a 1.4-1.5x gain in first paint and called the rest a software-raster artefact. Check on a real phone before building anything.
2. **First chart right after login (PR #1).** Branch `wip/on-demand-libs-low-risk`. In `build-libs/var.log`, `head-low` gives the fastest chart (522 ms on 4G, 2,310 ms on slow 3G) but slows login on slow 3G to 1,983 ms. `body-low` gives 680 and 3,336 ms with login about unchanged. None is applied.
3. **Return visits and service workers.** Only part of `matrix.txt` was collected: no service-worker rows, and no combined-tree rows for a hung or dropped connection. No conclusion.
4. **Full-visit timing.** Partial runs only. No conclusion.
5. **Which copy the friend saw.** The newer `guideflow-html` copy has the same three problems, and the PRs do not touch it.

## Left out

- `node_modules`, the old Next.js build (662 MB) and screen recordings (about 1 GB).
- Screenshots, one 7.8 MB browser trace, and two minified app copies.
- The synthetic database files (9.4 GB).
- A throwaway test certificate and its key, which no script uses.
- Test steps and notes for a security bug that is not fixed yet. Marked "Withheld" or "removed" where cut.

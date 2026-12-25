**Interactions at account scale: no 10x win a user would feel today.** The page ships about 10 case rows and 5–6 guidelines. Nothing persists, so a reload resets to that. Every "after seeding" number below is synthetic (the app's own row markup cloned). At shipped size, every op measured at 4x CPU is 9–73ms (median).

Timing is event → rAF + message: JS, style and layout, but not full raster. 4x CPU, medians [range]; 850 rows = 5 runs, 5,000 = 3 runs.

| What | File:line (guideflow-app.html) | Before | After | Ratio | Realistic scale? | Confidence / risk |
|---|---|---|---|---|---|---|
| submitCase, 5,000 rows | 2156 | 512 [498–538] | 31 [29–37] | **16x** | No: about 6x the 850-case requirement | High / medium |
| submitCase, 850 rows | 2156 | 150 [106–169] | 35 [34–46] | 4.3x | Yes, once data persists | High / medium |
| submitCaseWithEpa, 850 | 2042 | 114 | 38 | 3x | Same | High / medium |
| navigate('caselogs'), 850 | 2121 | 359 [308–416] | 121 [107–159] | 3x | Same | High / medium |
| navigate('caselogs'), 5,000 | 2121 | 1438 [1403–2205] | 320 [302–405] | 4.5x | No | High / medium |
| navigate('admin'), 850 guidelines | 260 | 514 [479–612] | 109 [92–117] | 4.7x | Plausible for a hospital library (my assumption) | High / low |
| Admin upload, 850 | 2166 | 256 [218–300] | 46 [42–54] | 5.6x | Same (excludes the hardcoded 800ms fake delay) | High / low |
| navigate('home'), 850 | 123 | 257 [227–277] | 108 [99–125] | 2.4x | Same | High / low |
| List→grid view, 850 cards | 128 | 553 [535–606] | 103 [94–113] | 5.4x | Unlikely: hand-drawn SVG cards | High / low |

**Cause:** all rows are in the DOM, so each change re-lays out the whole table or list. Each fix was tested alone; ops it doesn't touch did not improve.
- **Case rows (`cap`):** keep all rows in an array and only the newest 50 in the DOM. Export reads the array; its output matched base in a small test (11 rows). It must preserve full export, order and EPA badges. It needs a "show more" control (not built), and Ctrl-F would miss hidden rows. My prototype doesn't cap bedside inserts.
- **Guideline lists (`css`):** one CSS line, `content-visibility:auto` plus `contain-intrinsic-size` on `.list-row`, `.gl-row`, `.guide-card`. I did not check it visually.

**Ruled out**
- Superlinear growth: none. Admin nav went 514 → 3141ms for 5.9x the rows (6.1x).
- Forced-layout loops: none seen; layout count was 1–5 per op.
- `buildACGMEBars` `innerHTML +=`: fixed 14 rows, 17ms at 4x.
- CSV export: 30ms at 850 (4x); 107ms at 20,000 (1x).
- closeEpaModal 13ms (850); onboarding next 9ms; rotation, fellowship and heatmap nav 21–37ms.
- Not isolated: podcast feed cost on navigation (I used a 5-item feed).

**Functional bugs (reproduced unless noted; these matter more than the timings)**
1. **EPA badge goes on the wrong case.** Operative rows lack `data-case-row` (2156), so "Send Request" adds no badge. If a bedside procedure was logged, that row gets "EPA SENT" instead (2015).
2. **Bedside rows corrupt the ACGME CSV.** They have 7 cells in a 4-column table (2116). They export with blank date and role, and "Supervised" as Defined Category. "EPA SENT" is also appended to the procedure name. Operative dates export without a year.
3. **⌘K palette is dead.** `#cmd-overlay` doesn't exist, so Ctrl-K and every Escape throw (2657–2659). The nav search click calls the same function (from code).
4. **Guideline search is dead code.** No `.search-input` exists, so line 2649 never runs and could not be measured. `toggleFormExpand` also targets missing elements.
5. **Service switcher (from code, not run):** `#home-title` is missing, so the handler at 2159 should throw after changing the label.
6. A whitespace-only procedure is rejected but still opens the EPA modal.
7. [Withheld: a security bug that is not fixed yet.]

**Scripts:** @WORK@/hunt-interactions/
- `ops.js`, `after.js`, `bugs.js`
- variants `base/`, `cap/`, `css/`
- results `all.log`, `rest.log`. `all.log` is partial: that batch was killed (exit 144, cause unknown) and I reran the remainder.

I made no repo edits. An untracked `.claude/worktrees/` appeared at 03:28; I didn't create it.

**The rotation page now goes idle.** The On-Call dot pulses three times (6 s), then rests as the solid green dot. It doesn't pulse under prefers-reduced-motion. Committed locally, not pushed.

- Worktree: @WORK@/trees/idle-pulse
- Branch: `perf/idle-pulse`, commit `04adca6c3136cb24edff46ba8d76fd9f79f1e30b`

**Diff**
- `prototype/guideflow-app.html` (+5/-1): the inline animation moved to a new `.oncall-dot` class, `pulse 2s 3`, plus a reduced-motion rule.
- New test: `prototype/tests/idle-pulse.test.js`.

**Idle CPU, ms per second** (all browser processes, no CPU throttling; same script, base and fix alternating, n=5, median [range])

| State | 1x base | 1x fix | 3x base | 3x fix |
|---|---|---|---|---|
| Dot in view, settled | 170 [100-194] | 0 [0-0] | 130 [93-144] | 0 [0-3] |
| Dot scrolled out | 20 [14-33] | 0 [0-3] | 20 [10-27] | 0 [0-3] |
| After leaving and returning, settled | 164 [117-194] | 0 [0-0] | 127 [80-156] | 0 [0-0] |
| During the pulses | 153 [144-197] | 180 [130-197] | 113 [86-160] | 116 [97-140] |

The cost during the pulses is unchanged (ranges overlap). Each return to the page replays the 6 s.

**`.pulse-dot` (recording indicator): unchanged.** It has no animation while the dialog is closed, and idle CPU is 0 after closing. While open, on base, it costs 163 [97-177] at 1x and 123 [100-173] at 3x.

**What does not transfer:** headless uses software compositing, and most of the 1x cost was in the GPU process doing that work. On a GPU device, expect the same end to continuous frames but a different, probably smaller, CPU saving. I did not measure battery. This is not a latency win.

**Tests:** 5 checks failed before the fix; all 17 pass now. They cover endless animations on six pages, first and return visits, the solid end state, reduced motion and the dictation indicator.

**Function check, base vs fix:** same results for navigation, charts, theme, CSV, podcast, deadlines, login and onboarding, with no page errors. With the CDN refused, both fail identically.
- Full-page screenshots in both themes were identical except caselogs, which differed intermittently. In an isolated repeat (3 base, 3 fix, both themes) all caselogs hashes matched, so I attribute that to sweep noise.

**Bad conditions:** huge accounts, slow3g and 4-6x CPU don't apply to a CSS-only change, so I didn't run them. Hung CDN was not run either.

**Split:** `proto.js split` succeeds on a copy. Regenerated `rotation.html` neither benefits nor breaks: split already drops `@keyframes pulse` from it (it sits in the caselogs style section), so the dot is static there with or without this fix.

**Existing bug, not fixed:** with the CDN blocked, CSV export throws `Papa is not defined`, and charts throw `Chart is not defined`.

**Your call:** 6 s exceeds the 5 s limit in WCAG 2.2.2 for auto-starting blinking content, if this pulse counts as blinking. Changing `3` to `2` gives 4 s. I kept 3 to match "a few times".

**Caveats:** some of my functional runs were outside the timing lock and may have added noise to my or other agents' timings. No real GPU device or non-Chromium browser was tested.

**Win:** medium (idle CPU on the landing page). **Risk:** low.

Bench script and raw data: @WORK@/fix-idle-pulse/bench.js and @WORK@/fix-idle-pulse/bench.out

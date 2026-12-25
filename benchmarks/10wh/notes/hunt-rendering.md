**RENDERING: one clean idle win (infinite pulse dot) and one moderate first-paint win (SVG grain). Everything else is under 10x or a software-raster artefact.**

Medians [range]. Headless Chrome 159, software raster and compositing, 1440x900.

| What (`prototype/guideflow-app.html`) | Before | After | Ratio | Confidence / risk |
|---|---|---|---|---|
| **Infinite 9px "On-Call Today" pulse, :1255**, on rotation (the post-login landing page). CPU ms per idle second, n=5 | 1x: 210 [205-225]; 3x: 180 [175-185] | Stop after 2 pulses: 0 [0-5]; 3x: 0 [0-20] | To the noise floor | High on cause. Low risk: dot stays, motion ends. |
| Same, dot off-screen (scrolled 900px, or 700px-high window) | 35 | not run | – | Dot sits at y≈857, so many laptops see 35 until they scroll |
| **feTurbulence grain, :52**. FCP (login), n=7 | 1x: 148 [144-164]; 3x: 648 [596-796] ms | No grain: 96 [80-120]; 3x: 476 [360-556] | 1.5x / 1.4x | Medium. Changes the look. |
| Grain, load raster (worker threads, summed), n=5 | 1x: 314; 3x: 1665 ms | 132; 926 | 2.4x / 1.8x | High for software raster |
| Grain, longest raster task | 1x: 22; 3x: 122 ms | 3; 11 | 7x / 11x | Off main thread, so not a user-visible 10x |

**Pulse fix**
- Use a finite iteration count. `steps(4)` still costs 45 ms/s.
- With the pulse removed, idle is 0. Login, home, caselogs, admin, fellowship, heatmap and onboarding were already 0-17 ms/s (one sample each).

**Grain fix**
- A PNG tile gives FCP 116 / 404 ms and keeps the texture. My 200px tile is 145 KB (about 194 KB as base64), nearly doubling the 222 KB file. It would need to be much smaller; I did not test that or compare visually.

**GPU transfer (reasoning, not measured)**
- Transfers: the pulse makes a frame every vsync (180 draws in 3s), so a GPU device also never idles. The 210 ms/s figure does not transfer; expect a battery cost, not jank.
- Transfers: main-thread script, style and layout.
- Does not transfer: raster, draw and scroll times. Grain should be cheaper on a GPU, so check a real phone before claiming its FCP gain.

**Ruled out (n=3 per cell)**
- **Scroll:** no main-thread script, style or layout.
  - 1x: 56-63 frames per ~1.5s trace. Draw is 17.7 ms, or 11.1 without nav blur.
  - 3x: about 19 frames at 58 ms each (46 without blur). This is software compositing.
- **Theme toggle on caselogs** (1.5s window, 1x scale): style 77 ms, script 46 ms. At 4x CPU the longest task is 86 ms, or 200 ms at 3x scale. Removing pulse, grain, grid and blur gives 67 / 86 ms.
- **Page switch to caselogs, including `animateBars` and charts:** layout 26 ms and script 44 ms over 1.5s. At 4x CPU the longest task is 60 ms. The width-animated bars are not worth fixing for speed.
- **Grid and nav blur at idle:** 195-200 vs 220 ms/s.
- **`zoom:1.14`:** not measured.
- **Recording `.pulse-dot`, :443:** not measured; it is a second infinite animation.

**Measurement traps**
- Playwright's `deviceScaleFactor` does not reach the compositor here. My first 3x runs were really 1x, so I discarded them. The 3x figures above use `--force-device-scale-factor=3` with `viewport:null`, which gave 865 raster tasks vs 205. Other hunters' emulated-DPR paint numbers may have the same problem.
- CDP CPU throttling itself burns about 800 ms/s of process CPU. Under 4x, idle was 990 vs 805, so the pulse still accounts for about 185. Don't use process CPU totals under throttle.

**Functional bugs (read in code, not run)**
- `buildRotationCharts` (:1907) checks `body.classList` for `light`, but `toggleTheme` (:2163) sets `documentElement.dataset.theme`. Rotation charts therefore always use dark-theme colours, and `rotChartsBuilt` stops any rebuild.
- There is no `prefers-reduced-motion` rule.

**Scripts** in `@WORK@/hunt-rendering/`:
- `lib.js` (variants), `idle.js`, `act.js` (theme, page switch, scroll), `load.js`, `fcp.js`, `dpr.js` and `dpr2.js` (scale check).
- Valid 3x outputs: `idle3.out`, `act3.out`, `act3c4.out`, `load3.out`, `fcp.out`.
- Ignore `load.out`, `invalid-emulated-dsf3/`, and the "base/nograin dsf3" block in `act.out`.

No repo files changed.

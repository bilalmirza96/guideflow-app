# Round 2 addendum (read BRIEF.md first; its rules still apply)
Already found, do NOT re-report: blocking CDN libs/fonts (PR #1), infinite On-Call pulse (PR #2), podcast feed reloaded per navigation (PR #3).
Ruled out in round 1: heap leaks, navigate() JS latency, CSV export, search, email-decode, minification, parse cost of inline JS/CSS, case-table cost at 850 rows (~4x only).
Measure against BOTH trees: current main = @WORK@/trees/main/prototype ; all three PRs combined = @WORK@/verify/merged/prototype. Only wins that remain on the combined tree count as new. Both are read-only; copy to edit.
The goal is a 10x+ win on something a real user does or waits for, fixable at LOW risk. Three independent facts are required per candidate: the measured cost now, the cause proven by a one-line change, and why it matters to a person. Report honestly if there is none; a small true number beats a big doubtful one. Fake demo delays that stand in for a backend are not performance wins; list them separately.
Playwright's deviceScaleFactor does not reach the compositor here (use --force-device-scale-factor with viewport:null). CDP CPU throttling inflates process CPU totals.
The Playwright browser is Chromium only; don't install others.

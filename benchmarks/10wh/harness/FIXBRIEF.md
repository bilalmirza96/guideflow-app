# 10x Win Hunt: builder brief
Read BRIEF.md beside this file for the harness, timing lock and measurement rules. As a builder you MAY edit, but only inside your own git worktree.
- Create your branch in your worktree from origin/main with the name given. Edit only prototype/guideflow-app.html plus tests you add in prototype/tests/. Don't regenerate prototype/pages (kept as separate sync commits); do confirm `node proto.js split` still succeeds on a COPY, and report whether split pages would benefit or break.
- Minimal diff, match surrounding style. No unrelated fixes; report them instead.
- Write a failing check first, then the fix. Tests are plain node + playwright, self-contained (node:http, no dependency on the scratchpad harness, no external network, no recorded traces), runnable via `node prototype/tests/<name>.js`, exit code non-zero on failure.
- Before/after with the SAME script, alternating base and fix, n>=5, median and range. Include huge accounts, slow3g, 4-6x CPU, and dropped/hung connection wherever your change could matter; say which don't apply.
- Check function: every page navigates with no new page errors, charts, theme toggle, CSV export, podcast, deadlines, login, onboarding. Compare before/after screenshots.
- Commit locally with a clear message (attribution lines omitted here).
- Do NOT push or open a PR; the coordinator reviews and does that.
RETURN (under 450 words): worktree path, branch, commit sha, diff summary, before/after table, bad-condition results, test output, what got worse or is untested, size of win and risk (high/medium/low).

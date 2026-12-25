**DATABASE hunt: nothing here is a current runtime win.** No database exists:
- There is no `src/`, `.sql`, Drizzle or wrangler file on `main` or `origin/main`.
- The only `package.json` is `.claude/package.json`.
- The prototype's only `fetch` is the podcast feed (`guideflow-app.html:2321`).

All figures below measure the design in `docs/schema.md`.

**Setup:** PostgreSQL 16.
- **Data:** synthetic. h50 has 50 hospitals (PRD Phase 2), 1.2M cases, 1.2M EPA requests, 10M audit rows (66 days) and 1.23M on-call rows. h5 is the 5-hospital pilot.
- **Method:** non-owner role with RLS, except rows marked †, which bypass it. Warm cache, median of 7, server time only.

| Gap (`schema.md` line) | h50 before → after, ms | Ratio | h5, ms | Index size; insert µs/row |
|---|---|---|---|---|
| Audit filter by rare action (445): `(tenant_id, action, created_at DESC)` | 265 → 0.02 | >1,000x | 32 → 0.02 | 567 MB; 22 → 65 |
| Same index, 30-day search analytics | 103 → 1.3 | 78x | 24 → 1.3 | as above |
| Partial version, excluding the 3 commonest actions | same speed | same | not run | **61 MB**; 22 → 27–40 |
| Assessment by `epa_request_id` (208, no index) | 36 → 0.02 | >1,000x | 3.9 → 0.01 | 22 MB; 8 → 11 |
| Cohort benchmark (407): `(hospital_id, pgy_year, rotation)` + INCLUDE | 25 → 0.14 | 180x | 5.2 → 0.14 | 97 MB; 20 → 27 |
| National benchmark† `(pgy_year, rotation, hospital_id)` + INCLUDE | 63 → 4.3 | 15x | 11 → 0.4 | 97 MB; 19 → 23 |
| One attending's EPA pattern: `(hospital_id, attending_email)` | 22 → 0.6 | 39x | 4.3 → 0.4 | 9 MB; within noise |
| QGenda task lookup (333): unique `(hospital_id, qgenda_task_id)` | 3.0 → 0.005 | 600x | 3.1 → 0.005 | 58 MB; within noise |

- **Value:** only the audit queries exceed 100 ms. The rest are cheap to add but are 3–63 ms today.
- **QGenda:** the unique key matters for correctness. `ON CONFLICT (hospital_id, qgenda_task_id)` errors without it.
- **Confidence:** high on plans, medium on write costs (noisy, shared machine).
- **Partial index:** I tested literal action values only. Bound parameters under a generic plan may not use it.

**The planned Phase 2 search index won't be used under RLS.** ILIKE and `@@` are not leakproof, so Postgres won't use them as index conditions ahead of the tenant policy.
- Tenant role: tsvector took 12.7 ms with or without GIN. ILIKE took 19 ms with or without trigram.
- RLS bypassed: GIN 0.06 ms, trigram 0.7 ms.
- A `SECURITY DEFINER` function with an explicit tenant filter took 0.09 ms. It must keep that filter, because it bypasses RLS.
- Not urgent: 19 ms (400 guidelines, ~17 KB each) is well under the 200 ms target.

**Ruled out**
- Dashboard: recent cases and counts 2–3 ms, with EPAs 6 ms.
- EPA expiry: 0.02 ms per tenant. Across tenants† a partial index gives 0.97 → 0.02 ms, 50x on 1 ms.
- On-call now: 0.03 ms; by service 0.9 ms.
- Audit latest, by user and by resource: ≤1.4 ms.
- `epa_assessments(hospital_id)`: only 2x.
- Dropping the redundant `idx_case_logs_user`: no measurable write gain.

**Phantom indexes:** none active; all 28 build. The two commented-out ones (450, 453) need `search_vector` and `embedding`, which exist only as comments (69–70). The second also needs pgvector.

**Design bugs**
1. `contacts`, `ratings` and `audit_logs` (461–465) enable RLS with no policy. Tenant-role reads of `contacts` and `audit_logs` returned 0 rows, and audit inserts were rejected. I added an audit policy to measure those queries. `ratings` has no `hospital_id` to base one on.
2. National benchmarking under RLS sees only the caller's hospital. A cron with no tenant set errors.
3. There is no `FORCE ROW LEVEL SECURITY`: as table owner, the app role saw all 5 tenants' guidelines.
4. `guideline_versions`, `magic_links` and `attending_feedback` have no RLS.

**Cleanup:** cluster stopped. 9.4 GB of data remains in `@PGDATA@` and can be deleted. I made no repo edits; `git status` shows an untracked `.claude/worktrees/` that I didn't create.

**Scripts and output:** `@WORK@/hunt-database/`
- Setup: `extract.js`, `load.sql`
- Runs: `bench.py`, `cand.sh`, `search.sh`, `writes.sh`, `extra.sh`, `secdef.sh`
- Raw: `cand.out`, `extra.out`, `secdef.out`

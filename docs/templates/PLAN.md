# Implementation Plan (`PLAN.md`) — `<PROJECT_NAME>`

> **Rule:** Slice vertically (DB + Domain + API + UI + Tests per slice), highest-risk slices first. Each slice runs in a fresh conversation with Red-Green-Refactor TDD.

## Iteration 0 — Walking Skeleton & Deterministic Harness
- **Goal:** Thinnest possible end-to-end vertical slice + linters + typecheck + Gitleaks + CI + `/healthz`.
- **Files:** `<list>`
- **Verify Command:** `powershell -File scripts/agent/verify.ps1`

## Slice 1 — `<Highest-Risk Slice, e.g., Auth & User Isolation (RLS)>`
- **Acceptance Criteria:** `AC-1`
- **Key Types / Interfaces:** `<summary>`
- **Allowed Files:** `<list>`
- **Verify Command:** `<exact test command>`

## Slice 2 — `<Core Domain Vertical Slice>`
- **Acceptance Criteria:** `AC-2`
- **Key Types / Interfaces:** `<summary>`
- **Allowed Files:** `<list>`
- **Verify Command:** `<exact test command>`

## Final Gates (Before Deploy)
- [ ] Clean-slate `adversarial-review` (Fresh session · `Carbon` / `Neon Extra`)
- [ ] 4-pillar `pre-launch-audit` (Report saved to `.local/security-audits/`)
- [ ] CI green + staging `/healthz` & smoke load test verified

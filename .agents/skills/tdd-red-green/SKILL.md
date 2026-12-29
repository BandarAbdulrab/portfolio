---
name: tdd-red-green
description: >-
  Use this skill when implementing any vertical feature slice or bug fix. Enforces read-only
  research, gated design (Types -> Interfaces -> TODOs), strict Red-First TDD with locked tests
  during Green implementation, UI anti-slop & browser proof, and an automatic 60-second CS walkthrough.
---

# TDD Red-Green-Refactor — Disciplined Slice Implementation Skill

Execute one atomic vertical slice at a time inside strict deterministic guardrails.

## Steps

1. **Read-Only Research (Prevent Duplication):**
   - Search existing helpers, types, services, and conventions first (`ripgrep`/`glob`) so you reuse existing utilities instead of duplicating them.
   - Read `docs/DECISION_LOG.md` and `docs/JOURNEY_LOG.md` to respect prior decisions and hidden invariants.

2. **Precision Design Micro-Gate (Complex Slices):**
   For non-trivial logic, schema changes, or new modules, present these 3 items first and get quick user sign-off before editing:
   - **Data Structures / Types:** Exact structs, schemas, and discriminated unions.
   - **Interfaces / Signatures:** Exact public boundaries (no speculative wrappers).
   - **File & TODO Map:** Exact files to create/edit (strictly within scope).

3. **RED Phase — Write Failing Tests First:**
   - Write unit tests (and real-DB/integration tests where appropriate) covering **critical behaviors and edge cases** (nulls, unauthorized access, duplicates/idempotency, error paths)—avoid vanity line-by-line mirror tests.
   - Run the test command and **verify the new tests FAIL for the exact expected assertion reason** (not a syntax error).

4. **GREEN Phase — Lock Tests & Implement Minimal Code:**
   - Create `.local/.tdd_green_lock` (empty file) so `.agents/hooks.json` (`guard-command.py`) deterministically blocks any edits to `tests/`.
   - Implement the **minimal, direct, boring, maintainable code** in `src/` to pass all tests.
   - Run `powershell -File scripts/agent/verify.ps1` (or `./scripts/agent/verify.sh`). Bound repair retries to **max 3–5 attempts**; if stuck on the same error twice (**2-Strike Rule**), stop and switch to Hypothesis-First debugging.
   - Remove `.local/.tdd_green_lock` once Green.

5. **REFACTOR Phase & UI / Visual Proof:**
   - Clean any duplication while keeping `verify.ps1` 100% green.
   - For parsers/money/state machines (Tier 2–3), add **Property-Based Tests** (`fast-check` / `Hypothesis`).
   - **If UI changed:** Check `docs/design.md` (no AI visual slop, 5 Dark Mode rules, 9 Laws of UX, 10 normal-user edge cases like empty/3G/offline/double-tap/`375px` mobile) and verify the live running `localhost` UI via browser screenshots + zero console/network errors.

6. **Automatic 60-Second CS Engineering Walkthrough (Mandatory Before Commit!):**
   Automatically present a crisp breakdown to the user:
   - **Data Flow:** How data moves end-to-end across files/layers.
   - **Design Trade-Offs:** Why this approach over concrete alternatives.
   - **Complexity & Invariants:** Time/space `Big-O`, potential scaling bottlenecks, and security/edge-case guards.
   - Ask: *"Want me to explain any part deeper, or ready to commit and move to the next slice?"*

7. **Commit & Handoff:**
   - After user confirmation, make a clean atomic Git commit (never push remotely unless asked), update `feature-tracking.json`, `docs/DECISION_LOG.md`, and run `session-handoff`.

---
name: brownfield-archaeology
description: >-
  Use this skill when onboarding onto an existing codebase ("Start Brownfield:") to understand,
  fix, refactor, extend, or continue it safely. Enforces read-only archaeology, Git hotspot/history
  analysis, AST blast-radius mapping, and characterization tests BEFORE modifying production code.
---

# Brownfield Archaeology — Existing Codebase Mastery Skill

Never edit an unfamiliar or legacy codebase blindly. Defeat Intent Blindness, the Aesthetic Trap, and Poisoned Context by executing these stages strictly in order.

## Steps

1. **Stage 1 — Build & Test Forensics (Read-Only):**
   - Inspect root manifests (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pubspec.yaml`, `Dockerfile`, `.github/workflows/`) and `.env.example`.
   - Run the existing build, linter, and test suite locally first. Record exact verified commands in `AGENTS.md` (or `.local/notes.md` for upstream OSS repos).

2. **Stage 2 — Git & Architecture Archaeology (Chesterton's Fence):**
   - Run churn analysis (`git log --since="12 months ago" --format=format: --name-only`) to locate high-churn **Hotspots** and files with **Temporal Coupling**.
   - Before criticizing or touching any unusual conditional/workaround, run `git log -p -S "<symbol>"` to reconstruct *why* it exists.

3. **Stage 3 — Entry-Point Tracing & Exact Blast-Radius Map:**
   - Use deterministic search (`ripgrep`, `glob`, LSP/AST references—never fuzzy guesses) to trace inbound entry points and compute forward + reverse callers of the target area.
   - Produce a concise **Change-Level Discovery Brief** specifying:
     - **Allowed Files to Modify**
     - **Explicit "Do Not Touch" List** (no drive-by reformatting or unrelated refactors!)
     - **Reference Pattern to Imitate** vs. **Deprecated Legacy Patterns to Avoid**

4. **Stage 4 — Living Docs, Hidden Invariants & Automatic CS Walkthrough:**
   - Update `docs/JOURNEY_LOG.md` with a **Hidden Invariants Register** (tagged with current Git commit SHA).
   - Automatically present a **Big-Picture CS Walkthrough** (Mermaid C4/sequence diagram of the target flow, coupling/debt hotspots, and blast radius) before proposing edits.

5. **Stage 5 — Safety Net First (Commit 1 Before Any Production Edit!):**
   - Write **Characterization Tests** (or **Golden-Master / Approval Tests** for complex outputs) pinning *current production behavior* of the target module.
   - Verify Commit 1 passes 100% on the **unmodified** codebase and commit it separately.

6. **Stage 6 — Select Safe Change Pattern & Hand Off:**
   - **Swap entire legacy stack/service:** Strangler Fig + Anti-Corruption Layer.
   - **Swap internal component/library:** Branch by Abstraction + Feature Flag.
   - **Deep tangled refactor:** Mikado Method (naive attempt → list breakages → `git checkout -- .` → solve leaf nodes bottom-up).
   - **Live DB schema change:** Expand-Contract (never `RENAME`/`DROP` in one deploy).
   - **Never mix structural refactors with behavioral changes** in the same commit.
   - Transition to `tdd-red-green` (or `session-handoff` for a clean implementation chat).

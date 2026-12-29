---
name: session-handoff
description: >-
  Use this skill at the end of every workflow phase, after every completed vertical slice, when
  context reaches ~50%, or after 2 failed debugging attempts (2-Strike Rule). Updates project logs,
  writes a strictly factual `.agents/handoff.md` (<120 lines), and prints the Autopilot Handoff Box.
---

# Session Handoff — Clean-Slate Continuity & Autopilot Guide

Prevent context rot and keep the user effortlessly guided across fresh sessions.

## Steps

1. **Update Persistent Project Memory:**
   - Update `feature-tracking.json` (if present) with exact task statuses (`not_started` | `in_progress` | `passing`).
   - Append any architectural/tactical choices **and explicitly rejected alternatives** to `docs/DECISION_LOG.md`.
   - Update `docs/JOURNEY_LOG.md` with current phase, verified commit SHAs, and discovered hidden invariants.

2. **Write `.agents/handoff.md` (Strictly Factual, Under 120 Lines):**
   Include ONLY verifiable state (no conversational fluff):
   - **1. Objective & Spec Link:** 2-sentence goal + exact path to `docs/SPEC.md` / active slice ID.
   - **2. Completed & Verified:** Bullet list with Git commit SHAs and exact verification commands that passed.
   - **3. In-Progress / Unverified:** Output summary of `git status` + exact error text if any check is currently red.
   - **4. Key Architectural Decisions & Hidden Invariants:** Hard constraints with exact `file:line` references.
   - **5. Dead Ends (DO NOT RETRY):** Approaches already tried and why they failed.
   - **6. Exact Next Atomic Step:** Single next task, allowed target files, and the exact command that proves completion.

3. **Print the Autopilot Handoff Box in Chat:**
   Always end your reply with this exact copy-paste box so the user knows immediately what to click next:

   ```text
   ================ AUTOPILOT HANDOFF ================
   Completed:      <Phase / Slice name + commit SHA>
   Next Step:      <Exact next phase / slice>
   Action Needed:  Open a NEW CONVERSATION (clears context rot)
   Model to Pick:  <Gemini 4 Neon (High) | Gemini 4 Carbon | Orchestrator | Gemini Helium>
   Starter Prompt: Resume from .agents/handoff.md and execute <exact next step> using the <skill-name> skill.
   ===================================================
   ```

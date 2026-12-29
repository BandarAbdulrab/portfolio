# GEMINI.md — Thin Google Antigravity Adapter

> All project rules live in `AGENTS.md`. This file contains **Antigravity-only** operational hints.

- **Default Model Routing Recommendations (for Autopilot Handoff Boxes):**
  - Default engineering (planning, architecture, TDD coding, debugging): **`Gemini 4 Neon (High)`**
  - Hardest 5% (clean-slate adversarial review, deep security audit, 2-strike stuck bug): **`Gemini 4 Carbon`** or **`Gemini 4 Neon (Extra)`**
  - Quota-efficient multi-step routine slices: **`Orchestrator`**
  - Browser QA, parallel `run_workflow` fan-out, doc formatting: **`Gemini Helium`** (`Medium`/`High`)
- **Visual UI Verification:** For any frontend change, verify the live running `localhost` UI using the built-in browser subagent (screenshots + console/network check) before declaring done.
- **Deterministic Hooks:** `.agents/hooks.json` enforces `PreToolUse` safety/TDD-lock guards, `PostToolUse` fast linting, and a bounded `Stop` verification check—all delegating to portable scripts under `scripts/agent/`.

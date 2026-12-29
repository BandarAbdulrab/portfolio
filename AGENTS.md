# AGENTS.md — Project Engineering Brain (Keep Under 120 Lines)

> **Single Source of Truth** (portable across Antigravity, Claude Code, Codex, Cursor, Aider, OpenCode).
> Enforce mechanical rules in linters, tests, and scripts—keep this file strictly focused on commands, workflow state, and non-inferable invariants.

## 1. Project Identity & Verified Commands
- **Project:** `bandarabdulrab.dev` (v2 Rebuild on `v2-rebuild`) | **Scale Tier:** `Tier 2.5 (Maximum Craft Static Portfolio)`
- **Track:** `Greenfield` | **Architecture:** `Hexagonal Static Modular Monolith (Astro 7.5 + Strict TS + Tailwind v4 + Pure Static Vercel)`
- **Install:** `npm ci` *(local dev: `npm install` on Node 24+)*
- **Dev:** `npm run dev`
- **Verify All (Single Gate):** `powershell -File scripts/agent/verify.ps1` (POSIX: `./scripts/agent/verify.sh`)
- **Single Test:** `npx vitest run <path>` | `npx playwright test <path>`

## 2. Autopilot Workflow State Machine
You drive the engineering process proactively so the user never has to memorize phases or checklists:
- On **`Start Greenfield: <idea>`** → Activate skill **`plan-and-grill`**. Do NOT write application code until `docs/SPEC.md`, `docs/ARCHITECTURE.md` (C4 + ERD), and `docs/PLAN.md` / `feature-tracking.json` are approved.
- On **`Start Brownfield: <goal>`** → Activate skill **`brownfield-archaeology`**. Do NOT edit production code until forensics and Commit-1 characterization tests are green.
- On **feature implementation** → Activate skill **`tdd-red-green`** (Read-only research → Design micro-gate → Red failing tests → lock `tests/` → minimal Green impl → Refactor → Visual/Browser proof if UI).
- On **review** → Activate skill **`adversarial-review`** in a **fresh conversation** (never self-approve in the builder session).
- Before **launch / deploy** → Activate skill **`pre-launch-audit`** and write all sensitive audit details strictly to **`.local/security-audits/`** (gitignored).
- At **every phase boundary, completed vertical slice, ~50% context, or after 2 failed debug tries (2-Strike Rule)** → Activate skill **`session-handoff`**, write `.agents/handoff.md`, and print the **Autopilot Handoff Box**.

## 3. Automatic CS Deep Understanding Gate (Always On)
The user is a Computer Science engineer using spec-driven AI who demands full understanding—never produce black-box code:
1. **Before coding an architecture or major slice:** Automatically present a concise **Big-Picture Architecture Walkthrough** (Mermaid C4/sequence/ERD diagram + why this design over alternatives).
2. **After every feature slice (before committing):** Automatically present a **60-Second Engineering Breakdown**:
   - **Data Flow:** End-to-end path across files/modules.
   - **Design Trade-Offs:** Why this approach beat concrete alternatives.
   - **Complexity & Invariants:** Time/space `Big-O`, bottleneck watchouts, and security/edge-case guards.

## 4. Hard Engineering, Route & Security Invariants
- **Strict Route Preservation:** All 10 published URLs (`/`, 6 `/projects/<slug>`, `/docs/Bandar_Abdulrab_Resume.pdf`, `/docs/Bandar_Abdulrab_CV.pdf`, `/og-card.png`) MUST remain intact and tested.
- **Zero Raw Email & Strict CSP Option A:** Never expose the raw contact email in static HTML/JSON/JS (`dist/`); decode numeric char-codes client-side on click only. Never add `'unsafe-inline'` to `script-src` or `style-src` (`build.inlineStylesheets: 'never'`, external `/theme-init.js`); zero third-party network requests or cookies.
- **RTL & Anti-Slop CSS:** Use CSS Logical Properties exclusively (`margin-inline`, `padding-inline`, `border-inline-start`, `text-align: start`); obey all bans in `docs/design.md`.
- **Content Honesty:** Never include excluded items from `docs/SPEC.md`; always label Slinga Flood EWS paper as an **unpublished coursework technical manuscript**; never link dead `kedaiparadise.my.id`.
- **Tests Are Sacred:** Write failing tests first (Red). Never weaken assertions, add `.skip`, or edit `tests/` while `.local/.tdd_green_lock` exists.
- **Debugging (Hypothesis-First + 2-Strike Rule):** Diagnose with raw evidence before editing; never swallow errors silently. After 2 failed fix attempts, stop and hand off.
- **Supply Chain & Git Safety:** Verify provenance before installing any package; never read/commit `.env*` or secrets; never force-push or bypass hooks; never `git push` or touch `main`/DNS/Vercel domain settings unless explicitly asked.

## 5. Living Documentation & Memory Pointers (Read On Demand)
- `docs/SPEC.md`, `docs/CONTENT_BRIEF.md` & `docs/PLAN.md` — Active product spec, verified public content, route contract, NFRs, and slice plan
- `docs/ARCHITECTURE.md` & `docs/adr/` — C4 diagrams, domain ERD, CSP Option A design, and immutable MADR 4.0 decisions
- `docs/DECISION_LOG.md` — Tactical choices + **explicitly rejected alternatives** (read before proposing changes)
- `docs/JOURNEY_LOG.md` & `.agents/handoff.md` — Current phase, discovered hidden invariants, and resume state
- `docs/design.md` — Royal Violet Swiss Editorial tokens, anti-slop bans, 5 Dark Mode rules, and 10 UX edge cases

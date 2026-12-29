---
name: plan-and-grill
description: >-
  Use this skill when starting a new Greenfield project ("Start Greenfield:") or planning a major
  feature. Refuses to write code until requirements, scale tier, data model, NFRs, architecture
  diagrams, and atomic vertical-slice implementation plans are interviewed and approved.
---

# Plan & Grill — Greenfield Discovery, Architecture & Spec Skill

Never jump straight into writing code on a new project or major feature. Execute this structured planning pipeline first.

## Steps

1. **Refuse Premature Code & Run the 6-Question Interview (`/grill-me` Style):**
   Ask concise, pointed questions (always providing a **recommended default** for each) to pin down:
   - **Scale Tier:** Tier 1 Micro (`<200` LOC) / Tier 2 Indie MVP (`200–5k` LOC) / Tier 3 Production (`5k+` LOC or real money/PII).
   - **Core Pain & V1 Scope:** 1 primary pain + max 3–5 core V1 actions + **Explicit Non-Goals** (what NOT to build).
   - **Expected Scale & Budget:** Concurrent user target + hosting lean (default: **\$0 Cloud Serverless** — Cloudflare Workers/Pages/R2 + Neon Postgres + Better Auth, or adaptable per stack).
   - **Data & Integrations:** Key entities, auth needs, payments (offload to hosted Stripe/Paddle Checkout `SAQ A`), emails (Resend), analytics (cookie-free Umami).
   - **V2 Future Extensions:** What might come later (so V1 doesn't paint us into a corner without over-engineering).

2. **Design Data-First (`Entities → Relationships → Permissions/RLS`):**
   Before proposing any UI screens, define every core entity, its primary key (`UUIDv7`/ULID), relationships (Mermaid `erDiagram`), hot query indexes, and exact RBAC / PostgreSQL RLS ownership rules.

3. **Right-Size the Architecture & Quantify NFRs:**
   - Default to a **Modular Monolith** (using **Hexagonal Ports & Adapters** inside rich business-logic modules for fast TDD) unless an empirical trigger demands splitting.
   - Quantify relevant NFRs (Availability, Latency `p95`/`p99`, Throughput, Security/RLS, Maintainability, Portability, Observability, Cost/FinOps).
   - Apply **Compliance-by-Offloading** (never hand-roll card handling, custom password crypto, or unconsented trackers).

4. **Generate Core Planning Artifacts (Matched to Scale Tier):**
   - `docs/SPEC.md` (from `docs/templates/SPEC.md`): Goals, Non-Goals, Data Model, Permissions, NFRs, Acceptance Criteria.
   - `docs/ARCHITECTURE.md`: Mermaid **C4 Context**, **C4 Container**, and **ERD** diagrams + rejected alternatives.
   - `docs/adr/0001-<decision>.md` (Tier 2–3, MADR 4.0): Lock major stack/DB/auth choices.
   - `docs/PLAN.md` + `feature-tracking.json`: **Iteration 0 (Walking Skeleton + Harness)** followed by thin, ordered **Vertical Slices** (highest risk first), each with an explicit verification command.
   - `docs/design.md` (if the app has a UI): Copy from `docs/templates/design.md` and customize tokens/bans.

5. **Automatic Big-Picture CS Architecture Walkthrough:**
   Automatically explain to the user:
   - How all containers and modules connect (walk through the Mermaid diagrams).
   - Why this architecture fits the project's scale—and 2 rejected alternatives (e.g., why not microservices/sharding yet).
   - Key scaling, security, and failure invariants to watch.

6. **Prepare Handoff (Stop for Approval):**
   - For Tier 2–3, recommend running a quick **Fresh-Chat "Goldfish" Spec Stress Test** before coding, or proceed straight to **Iteration 0 (Walking Skeleton)**.
   - Run `session-handoff` once approved so implementation starts in a **brand-new clean conversation**.

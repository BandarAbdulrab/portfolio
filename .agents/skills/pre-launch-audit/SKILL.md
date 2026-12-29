---
name: pre-launch-audit
description: >-
  Use this skill before deploying any app to production or opening a repo publicly. Executes a
  4-pillar audit (Security, Legal/Compliance/Offloading, Performance/Edge-Cases, Outage Resilience)
  and saves sensitive findings strictly into gitignored `.local/security-audits/`.
---

# Pre-Launch 4-Pillar Hardening Audit Skill

> **PRIVACY RULE:** Save all detailed security findings, attack paths, threat notes, and remediation logs strictly inside **`.local/security-audits/audit-<YYYY-MM-DD>.md`** (gitignored — NEVER commit deep vulnerability reports to GitHub!).

## Pillar 1 — Security (18-Point Gate)
Verify programmatically where possible and log pass/fail/fix in `.local/security-audits/`:
1. Deny-by-default auth middleware on every API route (public routes explicitly listed).
2. Object ownership (IDOR/BOLA) enforced in business logic on every query/mutation.
3. PostgreSQL Row-Level Security (`ENABLE` + `FORCE ROW LEVEL SECURITY`) with `SET LOCAL` + non-superuser role.
4. Zero secrets in frontend bundles (`NEXT_PUBLIC_*`/`VITE_*`) or source files.
5. `.env*` in `.gitignore` + `gitleaks` clean across full Git history.
6. Exact-origin CORS allowlist (`Vary: Origin`, never `*` with credentials).
7. Rate limiting on auth, password reset (≤30m expiry), write, and AI endpoints.
8. Strict server-side schema validation (Zod `.strict()` / Pydantic `extra="forbid"`).
9. HTTPS enforced + HSTS header.
10. Storage buckets private + signed URLs; upload max size + MIME/magic-byte validation.
11. Bot protection / email verification on signup.
12. Short access token TTL (5–15m) + rotating refresh tokens (BFF `HttpOnly` cookies, zero `localStorage` tokens).
13. If app calls LLMs: 5-layer AI cost defense (per-user daily/weekly/monthly quota in DB, kill switch, per-IP limit, provider hard spend cap, anomaly check) + output sanitization (`DOMPurify`).
14. Security headers verified (CSP Level 3 nonce/`strict-dynamic`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`).
15. Zero PII, passwords, tokens, or raw prompts in logs (`console.log` scrubbed).
16. Production debug mode OFF + friendly error boundaries (zero stack traces exposed).
17. Frozen lockfiles (`--ignore-scripts`) + `Opengrep` + `Trivy` vulnerability/license scan clean.
18. **Logged-Out Self-Pentest:** Probe protected routes, APIs, and admin endpoints while logged out.

## Pillar 2 — Legal, Privacy, Compliance & Offloading
- **Compliance-by-Offloading Check:** Payments offloaded to hosted Stripe/Paddle Checkout (`SAQ A`)? Auth offloaded to Better Auth/managed? Analytics cookie-free (Umami) or gated behind equal Accept/Reject prior consent + `Sec-GPC: 1`?
- **Disclosures:** Privacy Policy (lists every subprocessor/LLM vendor + retention) & Terms of Service (AI non-reliance disclaimer, liability cap, AUP, refund policy) linked on Sign-Up and Settings.
- **GDPR / COPPA / Stores:** In-app **Delete Account** button (UUID logs + deletion propagation/erasure); `<13` DOB age gate if consumer app; upfront subscription price + renewal + **1-tap Cancel**; Sign in with Apple if Google Sign-In exists on iOS; EU AI Act Art. 50 AI interaction disclosure.
- **Accessibility (WCAG 2.2 AA):** Semantic HTML, `≥4.5:1` contrast, `≥24×24px` tap targets, alt text, `axe-core` check, keyboard-only `Tab` walkthrough.
- **OSS Licenses:** Verify zero accidental `AGPLv3` / `GPL` contamination in closed-source or frontend JS bundles (`Trivy`).

## Pillar 3 — Performance, Edge Cases & SEO
- Check `EXPLAIN (ANALYZE, BUFFERS)` on hot queries (no `Seq Scan` or N+1).
- Run `k6`/`Locust` smoke load test on seeded staging data + verify Core Web Vitals (`LCP ≤ 2.5s`, `INP ≤ 200ms`, `CLS ≤ 0.1`).
- Verify the **10 Normal-User Edge Cases**: empty state, 3G skeletons, offline banner, double-click/idempotency, 200-char text overflow, wrong input, expired session, Back button, custom 404, `375px` mobile + big OS text.
- Remove staging `noindex` meta tags; verify `robots.txt` and XML sitemap.

## Pillar 4 — Outage Resilience & Ops Readiness
- Verify `/healthz` checks real dependencies (not just process alive), automated DB backups exist, Expand-Contract rule is documented for future migrations, and OTel/Sentry/Uptime Kuma + `docs/RUNBOOK.md` are wired.

## Final Output
Print a clean **Go / No-Go Scorecard** in chat (keeping exact exploit payloads/internal URLs inside `.local/security-audits/`), list any **Blockers** to fix before deploy, and list **Questions for Legal Counsel** if launching commercially.

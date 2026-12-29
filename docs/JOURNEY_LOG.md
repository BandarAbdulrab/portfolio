# Journey Log (`JOURNEY_LOG.md`)

> Externalized working memory across sessions. Graduate durable decisions into `docs/adr/` and archive when the initiative ships.

- **Active Initiative:** `bandarabdulrab.dev` v2 Greenfield Rebuild (Tier 2.5 Maximum Craft)
- **Current Phase:** Phase 0 Approved → Ready for Iteration 0 (`T0-skeleton`)
- **Last Updated:** `2026-12-29` | **Last Verified Commit:** `da52a11` (untouched `main` baseline)

## Completed & Verified Milestones
- [x] Created clean `v2-rebuild` branch preserving git history while leaving `main` untouched
- [x] Removed all v1 code/assets on `v2-rebuild` (`LICENSE` preserved) and stamped AI SWE starter kit (`28 copied, 0 skipped`)
- [x] Completed 6-question `plan-and-grill` discovery interview + verified Astro 7.5.x / Vite 8 / Tailwind v4.2.2+ / Vitest compatibility
- [x] Drafted `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/adr/0001-stack-and-architecture.md`, `docs/design.md`, `docs/PLAN.md`, `feature-tracking.json`, `AGENTS.md`, and `docs/DECISION_LOG.md`
- [x] Executed clean-slate Goldfish Spec Stress Test and resolved all 7 Blockers, 8 Highs, and 4 Minors (`docs/CONTENT_BRIEF.md` + gitignored `.local/asset-sources.md` added; Satori `.ttf`/`.otf` vs WOFF2, `inlineStylesheets: 'never'`, local CSP test server, WCAG AA dialog contrast `#9691AA` / `#605D7B`, `trailingSlash: 'never'`, numeric email cipher, and mechanical logical-CSS test locked)
- [x] User approved `docs/SPEC.md` (`Approved`) and `docs/adr/0001-stack-and-architecture.md` (`accepted`)

## Discovered Hidden Invariants (DO NOT BREAK)
1. **10 Preserved Public URLs:** `/`, 6 `/projects/<slug>`, `/docs/Bandar_Abdulrab_Resume.pdf`, `/docs/Bandar_Abdulrab_CV.pdf`, `/og-card.png` are live on LinkedIn, GitHub README, and PDFs—zero path changes permitted.
2. **Git Sandbox Note (Windows):** `.git` write operations (`git checkout`, `git rm`, `git commit`) require running outside the terminal sandbox; keep builds, tests, and scripts inside the sandbox.
3. **Toolchain Baseline:** Local machine runs Node `v24.16.0`, npm `11.13.0`, Python `3.11.9` (no `pnpm`); use `npm` (`package-lock.json` / `npm ci`) for deterministic installs.
4. **Astro 7 / Vite 8 Compatibility:** Pin `@tailwindcss/vite` to `>= 4.2.2` to match Vite 8 peer dependencies cleanly; Astro 7's Rust compiler strictly rejects unclosed HTML tags.
5. **Bot-Safe Contact:** Never emit raw email strings anywhere in `dist/` HTML, JSON, or JS (use numeric XOR/offset cipher to prevent Vite 8/Rolldown constant-folding).
6. **Satori Font Format & Astro CSS Inlining:** Satori only parses `.ttf`/`.otf`/`.woff` (v1), NEVER `.woff2` (keep dedicated build-time font buffers in `src/assets/fonts/`); Astro MUST set `build.inlineStylesheets: 'never'` so `style-src 'self'` never blocks small `<style>` blocks.
7. **Local CSP Testing:** Serve `dist/` via `tests/e2e/static-server.mjs` applying exact `vercel.json` headers (stripping only `upgrade-insecure-requests` on plain HTTP localhost).

## Active Blockers / Open Questions
- None

## Exact Next Atomic Step (Resume Here)
- Execute **Iteration 0 (`T0-skeleton`)** in a fresh conversation using `tdd-red-green`: bootstrap Astro 7 (`^7.5.x`) + Strict TypeScript + Tailwind CSS v4 (`^4.2.2+` via `@tailwindcss/vite`) + Biome + Vitest + Playwright + `@axe-core/playwright` + pure static `vercel.json` (CSP Option A) + `/theme-init.js` + `tests/e2e/static-server.mjs` + hardened `verify.ps1`/`verify.sh` + updated `.github/workflows/ci.yml` + minimal `/` and `404.astro` routes, verified via `powershell -File scripts/agent/verify.ps1`.

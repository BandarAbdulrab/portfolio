# Journey Log (`JOURNEY_LOG.md`)

> Externalized working memory across sessions. Graduate durable decisions into `docs/adr/` and archive when the initiative ships.

- **Active Initiative:** `bandarabdulrab.dev` v2 Greenfield Rebuild (Tier 2.5 Maximum Craft)
- **Current Phase:** Iteration 0 (`T0-skeleton`) Complete (`0c0545b`) → Ready for Slice 1 (`T1-domain-content`)
- **Last Updated:** `2026-12-29` | **Last Verified Commit:** `0c0545b` (`v2-rebuild`; `main` untouched at `da52a11`)

## Completed & Verified Milestones
- [x] Created clean `v2-rebuild` branch preserving git history while leaving `main` untouched (`da52a11`)
- [x] Removed all v1 code/assets on `v2-rebuild` (`LICENSE` preserved) and stamped AI SWE starter kit (`28 copied, 0 skipped`)
- [x] Completed 6-question `plan-and-grill` discovery interview + Goldfish Spec Stress Test and locked Phase 0 planning suite (`d6edf41`)
- [x] **Iteration 0 (`T0-skeleton`, `0c0545b`):** Bootstrapped Astro `7.5.4` + Vite `8.4.6` + Tailwind CSS `4.3.5` (`@tailwindcss/vite`) + Strict TypeScript `5.9.3` (`astro/tsconfigs/strictest`) + Biome `2.6.12` + Vitest `4.1.12` + Playwright `1.66.1` + `@axe-core/playwright` `4.14.1` + pure static `vercel.json` (CSP Option A) + external `/theme-init.js` + `tests/e2e/static-server.mjs` + hardened `verify.ps1`/`verify.sh` + Node 24 `.github/workflows/ci.yml` + minimal `/` and `404.astro` routes. Verified green via `powershell -File scripts/agent/verify.ps1` (`Gitleaks`, `Biome`, `astro check && tsc --noEmit`, `4/4` Vitest, `335ms` Astro build, `3/3` Playwright + axe-core + CSP) and live browser QA.

## Discovered Hidden Invariants (DO NOT BREAK)
1. **10 Preserved Public URLs:** `/`, 6 `/projects/<slug>`, `/docs/Bandar_Abdulrab_Resume.pdf`, `/docs/Bandar_Abdulrab_CV.pdf`, `/og-card.png` are live on LinkedIn, GitHub README, and PDFs—zero path changes permitted.
2. **Windows Sandbox Boundaries:** `.git` write operations (`git commit`, etc.), `npm install`, Playwright Chromium downloads, and Playwright Chromium loopback runs (`127.0.0.1:4321`) require running outside the Windows terminal sandbox; keep Biome, `astro check`, `tsc`, Vitest, and `astro build` sandboxed.
3. **Astro Telemetry Env Guard:** Always set `ASTRO_TELEMETRY_DISABLED=1` (wired into `verify.ps1`, `verify.sh`, and `ci.yml`) so `@astrojs/telemetry` never attempts `mkdir %APPDATA%\astro\Config` inside the sandbox.
4. **Astro 7.5 External Public Script Tag:** `src/layouts/BaseLayout.astro` MUST use `<script is:inline src="/theme-init.js"></script>` (keeps external `public/` script unbundled and render-blocking without inline code, satisfying `script-src 'self'`).
5. **External `@fontsource/*` Under `style-src 'self'`:** Load `Instrument Serif`, `Plus Jakarta Sans`, and `JetBrains Mono` via `src/styles/fonts.css` (`@fontsource/*` Latin weights) rather than Astro `<Font />` (which injects inline `<style>`). Bonus: `@fontsource/*` also ships `.woff` (v1) files locally for Slice 6 Satori if needed.
6. **Biome 2.6 + Strictest TS:** Biome 2.6 formats `.md` by default and flags `.astro` template variables; keep `!**/*.md` and the `**/*.astro` `noUnusedImports`/`noUnusedVariables` override in `biome.json`. `astro/tsconfigs/strictest` enables `exactOptionalPropertyTypes: true`.
7. **Bot-Safe Contact & Satori Fonts:** Never emit raw email strings anywhere in `dist/` HTML/JSON/JS (numeric XOR/offset cipher in Slice 1). Satori (`opentype.js`) only parses `.ttf`/`.otf`/`.woff` (v1), NEVER `.woff2`.

## Active Blockers / Open Questions
- None (Note: `npm install` reported 5 transitive advisories — inspect & resolve before flipping Trivy `exit-code: '1'` in Slice 7).

## Exact Next Atomic Step (Resume Here)
- Execute **Slice 1 (`T1-domain-content`)** using `tdd-red-green`: implement pure framework-agnostic domain modules (`src/domain/*`), Zod 4 Content Collections (`src/content.config.ts` + `src/content/*`) populated 100% from `docs/CONTENT_BRIEF.md`, and comprehensive Red-First unit tests (`tests/unit/*`) enforcing the 10-route contract, content fidelity, zero banned topics/dead URLs, honest Slinga manuscript wording, numeric XOR/offset bot-safe contact cipher, category filter, and command palette search scorer.

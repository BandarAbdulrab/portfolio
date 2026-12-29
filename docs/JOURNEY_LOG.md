# Journey Log (`JOURNEY_LOG.md`)

> Externalized working memory across sessions. Graduate durable decisions into `docs/adr/` and archive when the initiative ships.

- **Active Initiative:** `bandarabdulrab.dev` v2 Greenfield Rebuild (Tier 2.5 Maximum Craft)
- **Current Phase:** Slice 2 (`T2-media-assets`) Complete (`00c48ad`) → Ready for Slice 3 (`T3-home-editorial`)
- **Last Updated:** `2026-12-29` | **Last Verified Commit:** `00c48ad` (`v2-rebuild`; `main` untouched at `da52a11`)

## Completed & Verified Milestones
- [x] Created clean `v2-rebuild` branch preserving git history while leaving `main` untouched (`da52a11`)
- [x] Removed all v1 code/assets on `v2-rebuild` (`LICENSE` preserved) and stamped AI SWE starter kit (`28 copied, 0 skipped`)
- [x] Completed 6-question `plan-and-grill` discovery interview + Goldfish Spec Stress Test and locked Phase 0 planning suite (`d6edf41`)
- [x] **Iteration 0 (`T0-skeleton`, `0c0545b`):** Bootstrapped Astro `7.5.4` + Vite `8.4.6` + Tailwind CSS `4.3.5` (`@tailwindcss/vite`) + Strict TypeScript `5.9.3` (`astro/tsconfigs/strictest`) + Biome `2.6.12` + Vitest `4.1.12` + Playwright `1.66.1` + `@axe-core/playwright` `4.14.1` + pure static `vercel.json` (CSP Option A) + external `/theme-init.js` + `tests/e2e/static-server.mjs` + hardened `verify.ps1`/`verify.sh` + Node 24 `.github/workflows/ci.yml` + minimal `/` and `404.astro` routes. Verified green via `powershell -File scripts/agent/verify.ps1` (`Gitleaks`, `Biome`, `astro check && tsc --noEmit`, `4/4` Vitest, `335ms` Astro build, `3/3` Playwright + axe-core + CSP) and live browser QA.
- [x] **Slice 1 (`T1-domain-content`, `95c7f58`):** Implemented pure Hexagonal domain core (`route-contract`, `contact-cipher`, `schemas`, `project-filter`, `command-search`, `content-guardrails`, `i18n/en`), wired all 10 Zod 4 Content Collections (`src/content.config.ts` + 6 flagship project JSONs + 9 verified data JSONs), and verified `31/31` Vitest unit/property tests, `0` Gitleaks, `46` Biome files (`0` errors), `20` Astro/TS files (`0` errors/`0` warnings/`0` hints), `962ms` Astro build, and `3/3` Playwright E2E.
- [x] **Slice 2 (`T2-media-assets`, `00c48ad`):** Copied verified Resume (`102.2 KiB`) & CV (`126.7 KiB`) PDFs into `public/docs/`, converted all 12 verified source images via Sharp (`.rotate()` + EXIF/XMP stripped) into `public/images/*.webp` (`6.9–132.0 KiB`), recorded exact pixel dimensions across `src/content/**` (plus `portraitWidth`/`portraitHeight` & `thumbnailWidth`/`thumbnailHeight` in `src/domain/schemas.ts`), authored and visually verified bespoke CSP-safe Royal Violet editorial SVG plates (`mediaverse-architecture.svg`, `k24klik-system-plate.svg`), and verified `35/35` Vitest tests, `0` Gitleaks (`2.15 MB`), `49` Biome files (`0` errors), `21` Astro/TS files (`0` errors), `1.02s` Astro build, and `3/3` Playwright E2E.

## Discovered Hidden Invariants (DO NOT BREAK)
1. **10 Preserved Public URLs:** `/`, 6 `/projects/<slug>`, `/docs/Bandar_Abdulrab_Resume.pdf`, `/docs/Bandar_Abdulrab_CV.pdf`, `/og-card.png` are live on LinkedIn, GitHub README, and PDFs—zero path changes permitted.
2. **Windows Sandbox Boundaries:** `.git` write operations (`git commit`, etc.), `npm install`, Playwright Chromium downloads, and Playwright Chromium loopback runs (`127.0.0.1:4321`) require running outside the Windows terminal sandbox; keep Biome, `astro check`, `tsc`, Vitest, and `astro build` sandboxed.
3. **Astro Telemetry Env Guard:** Always set `ASTRO_TELEMETRY_DISABLED=1` (wired into `verify.ps1`, `verify.sh`, and `ci.yml`) so `@astrojs/telemetry` never attempts `mkdir %APPDATA%\astro\Config` inside the sandbox.
4. **Astro 7.5 External Public Script Tag:** `src/layouts/BaseLayout.astro` MUST use `<script is:inline src="/theme-init.js"></script>` (keeps external `public/` script unbundled and render-blocking without inline code, satisfying `script-src 'self'`).
5. **External `@fontsource/*` Under `style-src 'self'`:** Load `Instrument Serif`, `Plus Jakarta Sans`, and `JetBrains Mono` via `src/styles/fonts.css` (`@fontsource/*` Latin weights) rather than Astro `<Font />` (which injects inline `<style>`). Bonus: `@fontsource/*` also ships `.woff` (v1) files locally for Slice 6 Satori if needed.
6. **Biome 2.6 + Strictest TS:** Biome 2.6 formats `.md` by default and flags `.astro` template variables; keep `!**/*.md` and the `**/*.astro` `noUnusedImports`/`noUnusedVariables` override in `biome.json`. `astro/tsconfigs/strictest` enables `exactOptionalPropertyTypes: true`.
7. **Bot-Safe Contact & Satori Fonts:** Never emit raw email strings anywhere in `dist/` HTML/JSON/JS (numeric XOR/offset cipher verified by SHA-256 digest in `tests/unit/contact-cipher.test.ts`). Satori (`opentype.js`) only parses `.ttf`/`.otf`/`.woff` (v1), NEVER `.woff2`.
8. **Zod 4 & Astro `file()` Loader Invariants:** Use top-level `z.url({ protocol: /^https$/ })` instead of deprecated `z.string().url()`. Astro's `file()` loader passes each full array element (including `id`) to `parseData`, so `.strict()` schemas for array-backed collections MUST declare `id`.

## Active Blockers / Open Questions
- None (Note: `npm install` reported 5 transitive advisories — inspect & resolve before flipping Trivy `exit-code: '1'` in Slice 7).

## Exact Next Atomic Step (Resume Here)
- Execute **Slice 3 (`T3-home-editorial`)** using `tdd-red-green`: build the Royal Violet / Amethyst Swiss Editorial Home page (`/`) using self-hosted fonts and CSS Logical Properties (enforced mechanically by `tests/unit/logical-css.test.ts`), including sticky editorial header + theme toggle, asymmetric 12-col hero + portrait (`400×400`), filterable Flagship Systems Index, Verified System Benchmarks Ledger (responsive table → mobile cards), Supporting Labs, Education/Credentials/Languages/Reading/Stack/Trajectory, and Bot-Safe Contact (`mailto:` assembly + copy toast), verified via `tests/e2e/home.spec.ts` (`@axe-core/playwright`, `0px` overflow at `360px` & `1440px` in Dark & Light modes, `CLS = 0` on filter) and live browser screenshots.

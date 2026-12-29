# Implementation Plan (`PLAN.md`) — `bandarabdulrab.dev` v2 Rebuild

> **Rule:** Vertical slices in strict Red-Green-Refactor TDD order (highest architectural/contract risk first). Each slice runs with explicit automated verification via `scripts/agent/verify.ps1`, and ends with a 60-Second CS Engineering Breakdown + `session-handoff`.

---

## Iteration 0 — Walking Skeleton & Deterministic Harness (`T0-skeleton`)
- **Goal:** Bootstrap Astro 7 (`^7.5.x`, `site: 'https://bandarabdulrab.dev'`, `trailingSlash: 'never'`, `build.inlineStylesheets: 'never'`) + Strict TypeScript (`astro/tsconfigs/strictest`) + Tailwind CSS v4 (`^4.2.2+` via `@tailwindcss/vite`, `@custom-variant dark`) + Biome + Vitest + Playwright + `@axe-core/playwright` + pure static `vercel.json` (`cleanUrls: true`, `trailingSlash: false`, CSP Option A) + external `/theme-init.js` + local CSP static test server (`tests/e2e/static-server.mjs`) + standardized `package.json` scripts (`lint`, `typecheck`, `build`, `test`, `test:unit`, `test:dist`, `test:e2e`, `check:budgets`, `audit:lighthouse`) + updated `verify.ps1`/`verify.sh` (`gitleaks detect --no-git --source . --redact`, PowerShell 5.1 safe `Run-Check`) + updated `.github/workflows/ci.yml` (Node `24`, `v2-rebuild` trigger, Playwright Chromium install) + minimal `/` and `404.astro` routes. Empirically confirm self-hosted font loading passes `style-src 'self'`.
- **Acceptance Criteria:** `AC-4` (partial: zero-FOUC loader), `AC-9` (CSP Option A skeleton)
- **Allowed Files:** `package.json`, `package-lock.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `biome.json`, `vercel.json`, `public/theme-init.js`, `public/favicon.svg`, `src/styles/global.css`, `src/styles/fonts.css`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`, `src/pages/404.astro`, `tests/unit/smoke.test.ts`, `tests/e2e/static-server.mjs`, `tests/e2e/smoke.spec.ts`, `scripts/agent/verify.ps1`, `scripts/agent/verify.sh`, `.github/workflows/ci.yml`
- **Verify Command:** `powershell -File scripts/agent/verify.ps1`

---

## Slice 1 — Hexagonal Domain Core, Zod 4 Content Collections & Guardrail Contracts (`T1-domain-content`)
- **Goal:** Implement all framework-agnostic domain modules (`src/domain/*`) and populate 100% verified content from `docs/CONTENT_BRIEF.md` into Zod 4 Content Collections (`src/content.config.ts` + `src/content/*`). Lock Red-First unit tests enforcing:
  - Exact 10-route preservation contract (`route-contract.ts`)
  - All 6 flagship systems, 5 supporting labs, 5 benchmark rows, credentials, education, languages, reading/influences, trajectory, and stack
  - Strict negative guardrails (zero banned topics, zero unread books, zero dead URLs, honest Slinga unpublished manuscript wording)
  - Numeric XOR/offset bot-safe contact cipher (round-trip assembly + zero raw email string in source or compiled JS)
  - Pure project category filter + command palette search scorer
- **Acceptance Criteria:** `AC-2`, `AC-3` (domain), `AC-5` (domain), `AC-7` (domain)
- **Allowed Files:** `src/domain/**`, `src/content.config.ts`, `src/content/**`, `tests/unit/**`
- **Verify Command:** `npm run test:unit` & `powershell -File scripts/agent/verify.ps1`

---

## Slice 2 — Verified Media Optimization, Resume/CV PDF Sync & Bespoke Editorial SVG Plates (`T2-media-assets`)
- **Goal:** Copy verified Resume & CV PDFs into `public/docs/` (using gitignored `.local/asset-sources.md` for local source lookup), convert/optimize all local flagship/lab/portrait images into crisp WebP assets under `public/images/` with exact recorded dimensions in `src/content/**`, and author bespoke static Royal Violet editorial SVG architecture/UI diagrams at `public/images/mediaverse-architecture.svg` and `public/images/k24klik-system-plate.svg` (zero inline `style="..."` attributes for strict CSP). Verify PDF `%PDF-` headers and asset existence via unit tests.
- **Acceptance Criteria:** `AC-1` (PDFs + visual assets)
- **Allowed Files:** `public/docs/Bandar_Abdulrab_Resume.pdf`, `public/docs/Bandar_Abdulrab_CV.pdf`, `public/images/*`, `src/content/**`, `tests/unit/assets-contract.test.ts`
- **Verify Command:** `npm run test:unit` & `powershell -File scripts/agent/verify.ps1`

---

## Slice 3 — Editorial Swiss Grid Home Page (`/`), Filterable Systems & Bot-Safe Contact (`T3-home-editorial`)
- **Goal:** Build the Royal Violet / Amethyst Technical Dossier Home page using self-hosted fonts (`Instrument Serif`, `Plus Jakarta Sans`, `JetBrains Mono`) and CSS Logical Properties (enforced mechanically by `tests/unit/logical-css.test.ts`): sticky editorial header + theme toggle, asymmetric 12-col hero + portrait, filterable Flagship Systems Index, Verified System Benchmarks Ledger (responsive table → mobile cards), Supporting Labs, Education/Credentials/Languages/Reading/Stack/Trajectory, and Bot-Safe Contact (`mailto:` assembly + copy toast). Verify with Playwright + `@axe-core/playwright` + visual browser proof in Dark & Light modes at `360px` & `1440px`.
- **Acceptance Criteria:** `AC-3`, `AC-4`, `AC-5`, `AC-10` (Home)
- **Allowed Files:** `astro.config.mjs`, `src/styles/global.css`, `src/styles/fonts.css`, `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/components/HeroDossier.astro`, `src/components/SystemsIndex.astro`, `src/components/BenchmarksLedger.astro`, `src/components/SupportingLabs.astro`, `src/components/BackgroundLedger.astro`, `src/components/BotSafeContact.astro`, `src/scripts/theme-toggle.ts`, `src/scripts/systems-filter.ts`, `src/scripts/bot-safe-contact.ts`, `src/pages/index.astro`, `tests/unit/logical-css.test.ts`, `tests/e2e/home.spec.ts`
- **Verify Command:** `npx playwright test tests/e2e/home.spec.ts` & `powershell -File scripts/agent/verify.ps1`

---

## Slice 4 — 6 Flagship Case Studies (`/projects/[slug]`) & Native `<dialog>` Lightbox (`T4-case-studies`)
- **Goal:** Implement static generation for all 6 exact flagship routes with deep architectural breakdowns, verified metric cards, honest engineering/scientific caveats, outbound links (GitHub, Figma, APK/Releases, External Manuscript PDF, K24Klik Live), accessible native `<dialog>` image/diagram zoom lightbox, and sequential dossier pagination. Verify all 6 routes with Playwright + `@axe-core/playwright` + visual browser proof.
- **Acceptance Criteria:** `AC-1` (6 case studies), `AC-6`, `AC-10` (Case Studies)
- **Allowed Files:** `src/pages/projects/[slug].astro`, `src/components/CaseStudyMetrics.astro`, `src/components/VisualGallery.astro`, `src/components/LightboxDialog.astro`, `src/scripts/lightbox.ts`, `tests/e2e/case-studies.spec.ts`
- **Verify Command:** `npx playwright test tests/e2e/case-studies.spec.ts` & `powershell -File scripts/agent/verify.ps1`

---

## Slice 5 — Native `<dialog>` Keyboard Command Palette (`Ctrl/Cmd + K`) (`T5-command-palette`)
- **Goal:** Wire the pure `command-search.ts` engine into a lightweight native `<dialog>` Command Palette mounted in `BaseLayout.astro` and triggered via `Ctrl+K`/`Cmd+K` or `Header.astro` Search pill. Supports jumping to all 6 case studies, page sections, Resume/CV PDFs, GitHub, LinkedIn, copying bot-safe email, and toggling theme with full keyboard navigation (`↑`/`↓`/`Enter`/`Esc`), ARIA attributes, empty state, and `360px` mobile support.
- **Acceptance Criteria:** `AC-7`
- **Allowed Files:** `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/CommandPalette.astro`, `src/scripts/command-palette.ts`, `src/domain/command-index.ts`, `tests/e2e/command-palette.spec.ts`
- **Verify Command:** `npx playwright test tests/e2e/command-palette.spec.ts` & `powershell -File scripts/agent/verify.ps1`

---

## Slice 6 — Deterministic 1200×630 Raster PNG OG Cards, SEO Metadata & Sitemap (`T6-og-seo`)
- **Goal:** Build Satori + `@resvg/resvg-js` build-time static endpoints using dedicated `.ttf`/`.otf` (or `.woff` v1) font buffers in `src/assets/fonts/` emitting `/og-card.png` and `/og/<slug>.png` (all 6 projects) in crisp Royal Violet editorial style. Add canonical `<link>`, per-page `og:url`, absolute `og:image`, Twitter cards, `robots.txt`, `sitemap.xml`, and clean JSON-LD `Person` schema (strictly zero raw email). Enforce PNG magic bytes + `1200×630` IHDR dimensions + dist-wide raw-email scan across HTML/JSON/JS via automated tests.
- **Acceptance Criteria:** `AC-1` (full 10/10 contract), `AC-3` (dist-wide scan), `AC-8`
- **Allowed Files:** `package.json`, `package-lock.json`, `astro.config.mjs`, `src/assets/fonts/*`, `src/domain/og-template.ts`, `src/pages/og-card.png.ts`, `src/pages/og/[slug].png.ts`, `src/pages/sitemap.xml.ts`, `public/robots.txt`, `src/components/SeoHead.astro`, `src/layouts/BaseLayout.astro`, `tests/unit/dist-contract.test.ts`
- **Verify Command:** `npm run build; npm run test:dist` & `powershell -File scripts/agent/verify.ps1`

---

## Slice 7 — Performance Budget, Lighthouse 95–100, CSP Proof & NFR README (`T7-polish-audit`)
- **Goal:** Verify `< 10 KiB` gzipped total client JS budget via `scripts/check-budgets.mjs`, run dedicated `npm run audit:lighthouse` against `tests/e2e/static-server.mjs` across `/` and case studies (targeting `95–100` across Perf/A11y/BP/SEO, `CLS = 0.000`), verify CSP Option A headers + `0` console errors/warnings + `0` CSP violations + `0` third-party requests + `0` cookies in Playwright, flip Trivy `exit-code: '1'` in `ci.yml`, and author production `README.md` with the NFR Priority Matrix.
- **Acceptance Criteria:** `AC-9`, `AC-10`
- **Allowed Files:** `package.json`, `package-lock.json`, `README.md`, `scripts/check-budgets.mjs`, `scripts/audit-lighthouse.mjs`, `scripts/agent/verify.ps1`, `scripts/agent/verify.sh`, `.github/workflows/ci.yml`, `tests/e2e/security-and-routes.spec.ts`
- **Verify Command:** `powershell -File scripts/agent/verify.ps1` & `npm run audit:lighthouse`

---

## Final Gates (Before Merging `v2-rebuild` → `main`)
- [x] Clean-slate **`adversarial-review`** in a fresh conversation (check diff vs. `docs/SPEC.md`, CSP, route contract, a11y, anti-slop) — *Completed & all 10 findings fixed (`4b84cc3`)*
- [ ] 4-pillar **`pre-launch-audit`** saved strictly to gitignored `.local/security-audits/`
- [ ] Vercel Preview URL verified end-to-end (all 10 preserved routes + PDFs + OG cards + Dark/Light mode + Lighthouse 95–100) before user-approved merge to `main`

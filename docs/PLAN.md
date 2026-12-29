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

## Final Gates (V1 — Shipped on `main @ cbc9567`)
- [x] Clean-slate **`adversarial-review`** in a fresh conversation (check diff vs. `docs/SPEC.md`, CSP, route contract, a11y, anti-slop) — *Completed & all 10 findings fixed (`4b84cc3`)*
- [x] 4-pillar **`pre-launch-audit`** saved strictly to gitignored `.local/security-audits/` — *Completed & all 7 findings fixed (`d8d4367`)*
- [x] Vercel Preview & Production verified end-to-end (all 10 preserved routes + PDFs + Firefox PDF.js + LinkedIn Inspector + OG cards + Dark/Light + Lighthouse) & merged to `main @ cbc9567`

---

# V2 Expansion Plan (`v2-i18n`) — Trilingual `EN / ID / AR` & Arabic RTL

> **Branch:** `v2-i18n` (cleanly branched from `main @ cbc9567`; `main` untouched).
> **Scope:** Full trilingual localization (`EN` / `ID` / `AR` with Arabic `dir="rtl"`), conditional self-hosted `IBM Plex Sans Arabic`, zero-JS header switcher + `⌘K` locale actions, reciprocal `hreflang` SEO + multilingual `sitemap.xml`, reusing canonical EN `1200×630` OG PNGs and EN Resume/CV PDFs labeled `(EN)`. `/writing` is deferred to V3.

---

## V2 Slice 1 — Pure Hexagonal i18n Domain Core, Routing & Multilingual Guardrails (`T8-v2-i18n-core`)
- **Goal:** Build the framework-agnostic V2 i18n core under `src/domain/`:
  - Extract `UiCopy` + `LocaleMeta` into `src/domain/i18n/types.ts` covering all UI chrome (nav/mobile ARIA labels, Dark/Light labels, Hero location/GPA/English/Shipped/degree/post-grad labels, Systems Role/stack ARIA, Benchmarks Dossier header, Labs badges/links, Background verify/book/mentor labels, Contact dispatch/docs/badges, VisualGallery plate counts & visual kinds, Lightbox Prev/Next/Close without English-only regex stripping, CommandPalette group badges/action hints/theme toasts/counts, CaseStudy Breadcrumb/DOSSIER/Role/Link badges/Pagination, Footer labels, localized `ProjectCategory` labels, `dir`-aware arrows `forward`/`back`/`external`, and `seo` locale metadata `en_US`/`id_ID`/`ar_SA` + JSON-LD `jobTitle`). Re-export `SectionHeadingCopy` and `UiCopy` from `src/domain/i18n/en.ts` so existing V1 `.astro` imports stay green.
  - Author complete natural Indonesian (`src/domain/i18n/id.ts`) and Modern Standard Arabic (`src/domain/i18n/ar.ts`) UI dictionaries + `src/domain/i18n/index.ts` (including `(EN)` labels on all 5 Resume/CV PDF placements in `id`/`ar` and label-first count formatting for Arabic).
  - Extend `src/domain/route-contract.ts` with pure locale route builders (`localeHomeRoute`, `localizedProjectRoute`, `localizedSectionHref`, `getAlternateRoutes` with `/404` fallback to `{ en: '/', id: '/id', ar: '/ar' }`, `V2_LOCALIZED_HTML_ROUTES`) without mutating `PRESERVED_ROUTES`.
  - Author `src/domain/i18n/localize.ts` with strict Zod 4 overlay schemas (`DossierOverlaySchema`, `ProjectOverlaySchema`) and `exactOptionalPropertyTypes`-safe pure mergers (`mergeLocalizedDossier`, `mergeLocalizedProject`) enforcing key bijection, exact array-length parity (`architecturePoints`, `honestyNotes` incl. `0 === 0`, `metrics`, `visuals`, `links`), and exact optional-field presence/absence parity (`thumbnailAlt`, `detail`, `details`, `context`).
  - Extend `src/domain/command-search.ts` with Arabic diacritic/tatweel stripping (`[\u064B-\u065F\u0670\u0640]`) and letter folding (`[أإآ]->ا`, `ة->ه`, `ى->ي`).
  - Extend `src/domain/command-index.ts` (`currentPath?: string`, keeping the 5 canonical `CommandGroup` keys and adding 2 locale-switch `navigate` commands in `'Actions'` → `20` total commands, localized labels/subtitles/keywords incl. localized group badges) and update `tests/unit/command-index.test.ts` + `tests/e2e/command-palette.spec.ts` (`18 -> 20`).
  - Extend `src/domain/content-guardrails.ts` (`validateSlingaManuscriptHonesty(project, locale)` + multilingual banned-topic & false-publication patterns across EN, ID, and AR) and add `v2-i18n` to `.github/workflows/ci.yml` `push.branches` (plus normalize Windows LF / `.gitattributes` if needed for Biome).
- **Acceptance Criteria:** `AC-11` (domain), `AC-12` (schemas & guardrails), `AC-14` (command index & Arabic search)
- **Allowed Files:** `src/domain/**`, `tests/unit/**`, `tests/e2e/command-palette.spec.ts`, `.github/workflows/ci.yml`, `.gitattributes`
- **Verify Command:** `npm run test:unit` & `powershell -File scripts/agent/verify.ps1`

---

## V2 Slice 2 — Full Verified Indonesian (`id`) & Arabic (`ar`) Content Overlays (`T9-v2-localized-content`)
- **Goal:** Author complete, high-craft technical Indonesian and Modern Standard Arabic translation overlays under `src/content/i18n/id/` and `src/content/i18n/ar/` (`dossier.json` — consolidating all dossier collections inside `dossier.json`, never creating `*credentials*.json` — plus 6 `projects/<slug>.json` per locale), wire `src/lib/localized-content.ts` using **static ES JSON imports** (Vite HMR + zero `process.cwd()` path fragility) to merge canonical Astro collections with validated overlays at build time, and lock Red-First Vitest tests (`tests/unit/i18n-contract.test.ts`) proving:
  - 100% Zod 4 overlay validation, exact key bijection, exact array-length parity (`architecturePoints`, `honestyNotes`, `metrics`, `visuals`, `links`), and exact optional-field parity (`thumbnailAlt`, `detail`, `details`, `context`).
  - Narrative fields (`profile.positioning`, `profile.tagline`, `project.problem`, `project.tagline`, `project.architecturePoints`, `lab.summary`, `milestone.summary`) differ from canonical EN (and `ar` narrative fields contain Arabic Unicode `[\u0600-\u06FF]`), while proper nouns stay authentic.
  - All 5 Resume/CV PDF UI labels in `id`/`ar` (`Header`, `Hero`, `BotSafeContact`, `Footer`, `CommandPalette`) contain `(EN)`.
  - Zero banned topics, zero dead URLs, zero raw emails, zero private phones, and explicit honest unpublished coursework manuscript wording (with zero false publication claims) for Slinga Flood EWS in both `id` and `ar`.
- **Acceptance Criteria:** `AC-12`
- **Allowed Files:** `src/content/i18n/**`, `src/lib/localized-content.ts`, `tests/unit/i18n-contract.test.ts`, `tests/unit/content-guardrails.test.ts`
- **Verify Command:** `npm run test:unit` & `powershell -File scripts/agent/verify.ps1`

---

## V2 Slice 3 — Conditional `IBM Plex Sans Arabic`, Zero-JS Switcher & Shared Locale Views (`T10-v2-arabic-typography-chrome`)
- **Goal:** Install provenance-verified `@fontsource/ibm-plex-sans-arabic` (`OFL-1.1`, `npm audit` = 0, Trivy clean), create unlayered `src/styles/arabic-fonts.css` (`font-display: optional`, metric-adjusted fallback, `:root[lang="ar"]` `--font-display`/`--font-sans` with `"Plus Jakarta Sans"` Latin proper-noun fallback, `--font-mono` with `"IBM Plex Sans Arabic"` fallback for Arabic text inside `.tabular-nums-mono`, and unlayered `--tracking-*: 0` + `:not([dir="ltr"]) { letter-spacing: 0 }` ligature protection) and `src/components/ArabicFontsHead.astro`. Expose `<slot name="head" />` in `BaseLayout.astro` (**NEVER** statically importing `ArabicFontsHead.astro` in `BaseLayout.astro`) and suppress `Instrument Serif`/`Plus Jakarta Sans` `<link rel="preload">` when `copy.locale === 'ar'`. Add the accessible semantic `EN | ID | AR` locale switcher in `Header.astro` (`hreflang`, `aria-current="page"`, `min-w-7 min-h-7` desktop / `min-h-11` mobile, bumping single-row desktop nav to `xl:` if `1024px` wraps, `0px` overflow at `375px` 200% zoom). Eliminate all 35+ hardcoded English UI strings and hardcoded EN routes across every component (incl. fixing `LightboxDialog.astro` `Close` regex, `lightbox.ts` localized visual kind + RTL ArrowLeft/ArrowRight mirroring, `command-palette.ts` localized theme toast + label-first Arabic count, `systems-filter.ts` label-first Arabic count, and `bot-safe-contact.ts` `data-mailto-subject`), wire `dir`-aware arrows and `dir="ltr"` bidi spans (`C / C++`, `3.78/4`, `01 / 03`, `⌘K`, metrics, year ranges), and extract zero-duplication `src/components/views/HomeDossierView.astro` and `src/components/views/CaseStudyView.astro`.
- **Acceptance Criteria:** `AC-13` (partial: CSS/slot/preload gating; full `/ar/*` proof in `T11`), `AC-14` (switcher & components)
- **Allowed Files:** `package.json`, `package-lock.json`, `src/styles/arabic-fonts.css`, `src/styles/global.css`, `src/layouts/BaseLayout.astro`, `src/components/**`, `src/pages/index.astro`, `src/pages/projects/[slug].astro`, `src/pages/404.astro`, `src/scripts/command-palette.ts`, `src/scripts/systems-filter.ts`, `src/scripts/lightbox.ts`, `src/scripts/bot-safe-contact.ts`, `tests/unit/logical-css.test.ts`, `tests/unit/smoke.test.ts`
- **Verify Command:** `powershell -File scripts/agent/verify.ps1`

---

## V2 Slice 4 — Static `/id` & `/ar` Routes, Reciprocal `hreflang` SEO, Multilingual Sitemap & Dist Contract (`T11-v2-routes-seo`)
- **Goal:** Wire the 4 thin locale page files (`src/pages/id/index.astro`, `src/pages/ar/index.astro`, `src/pages/id/projects/[slug].astro`, `src/pages/ar/projects/[slug].astro`), mounting `<ArabicFontsHead slot="head" />` **strictly inside `src/pages/ar/**`** and emitting all 14 new static localized HTML routes while preserving all 10 V1 English routes at `200 OK`. Upgrade `src/components/SeoHead.astro` (self-referencing canonical, 4 reciprocal `hreflang` alternates `en`/`id`/`ar`/`x-default` omitted on `noindex` `/404`, `og:locale` + two `og:locale:alternate`, canonical EN `og:image`, localized JSON-LD `Person` on Home + `CreativeWork` with `inLanguage` on Case Studies) and `src/pages/sitemap.xml.ts` (`21` HTML URLs with `xmlns:xhtml` alternates). Expand `tests/unit/dist-contract.test.ts` to mechanically prove all `32` HTTP 200 artifacts (`10` preserved + `14` localized HTML + `6` OG PNGs + `robots.txt` + `sitemap.xml`), conditional Arabic font isolation (`0` `ibm-plex-sans-arabic` refs on EN/ID; `0` `instrument-serif`/`plus-jakarta-sans` preloads on AR), `hreflang` reciprocity across all 21 indexable pages (omitted on `/404`), compiled logical CSS, and dist-wide zero raw email/guardrail checks.
- **Acceptance Criteria:** `AC-11`, `AC-13` (full conditional loading proof), `AC-15`
- **Allowed Files:** `src/pages/id/**`, `src/pages/ar/**`, `src/pages/sitemap.xml.ts`, `src/components/SeoHead.astro`, `src/layouts/BaseLayout.astro`, `tests/unit/dist-contract.test.ts`
- **Verify Command:** `npm run build; npm run test:dist` & `powershell -File scripts/agent/verify.ps1`

---

## V2 Slice 5 — RTL Browser QA, Axe-Core A11y, 200% Reflow, JS Budget & Lighthouse 95–100 (`T12-v2-rtl-qa-lighthouse`)
- **Goal:** Lock full end-to-end multilingual & Arabic RTL verification in `tests/e2e/i18n-rtl.spec.ts` and `tests/e2e/security-and-routes.spec.ts`: verify all `32` HTTP 200 routes + zero redirect on `/`, header `EN | ID | AR` switching on Home, Case Studies, and `/404` fallback, `dir="rtl"` layout & computed `letter-spacing: 0px` on Arabic headings/eyebrows, `⌘K` Arabic-normalized search & language switch, category filtering in ID & AR (`CLS === 0`), RTL lightbox ArrowLeft/ArrowRight & bot-safe email copy toast in ID & AR, `0` `@axe-core/playwright` critical/serious violations in Dark & Light modes for ID & AR, `0px` horizontal overflow across `360px`/`768px`/`1280px`/`1440px` AND `375px` at `200%` OS font scaling (`32px` root), `>= 24×24px` desktop target floor & `>= 44px` mobile hit height on EN/ID/AR, `0` console errors/warnings/CSP/3P/cookie violations, and `< 10 KiB` total gzipped client JS. Extend `scripts/audit-lighthouse.mjs` to audit all `7` EN routes + `/id`, `/ar`, `/id/projects/slinga-flood-ews`, and `/ar/projects/slinga-flood-ews` (`22` Mobile + Desktop audits: `>= 95` across all 4 categories, `CLS = 0.000`), run live browser visual QA (Desktop & Mobile, Dark & Light, `/id` & `/ar`), and update `README.md`.
- **Acceptance Criteria:** `AC-14`, `AC-16`
- **Allowed Files:** `tests/e2e/i18n-rtl.spec.ts`, `tests/e2e/security-and-routes.spec.ts`, `scripts/audit-lighthouse.mjs`, `README.md`
- **Verify Command:** `powershell -File scripts/agent/verify.ps1` & `npm run audit:lighthouse`

---

## Final Gates (Before Merging `v2-i18n` → `main`)
- [x] Clean-slate **`adversarial-review`** in a fresh conversation (diff `main..v2-i18n` against `docs/SPEC.md`, `ADR-0002`, `docs/design.md`, RTL/bidi, CSP, and route preservation) — *Completed & all 5 findings (`2` High, `3` Medium) fixed via TDD (`1faf549`)*
- [x] 4-pillar **`pre-launch-audit`** saved strictly to gitignored `.local/security-audits/` — *Completed (`audit-2026-12-30.md`, `GO` verdict; `MED-01` `docs/RUNBOOK.md` V2 ops update remediated & locked)*
- [ ] Vercel Preview URL verified end-to-end (all 10 V1 routes + 14 V2 localized routes + Arabic RTL rendering + LinkedIn/OG check + Lighthouse 95–100) before user-approved PR merge to `main`

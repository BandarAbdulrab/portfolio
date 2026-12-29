# `bandarabdulrab.dev` — Trilingual Engineering Dossier & Portfolio (v2)

> Pure static, fundamentals-first trilingual (**EN / ID / AR** with Arabic **RTL**) software and systems engineering portfolio for **Bandar Abdulrab**, built as a **Tier 2.5 Maximum Craft** Hexagonal Static Modular Monolith (`Astro 7.5` · `Strict TypeScript` · `Tailwind CSS v4` · `Zod 4` · `Satori + @resvg/resvg-js`).

- **Production Site:** [https://bandarabdulrab.dev](https://bandarabdulrab.dev)
- **Locales:** English (`/`, `dir="ltr"`), Bahasa Indonesia (`/id`, `dir="ltr"`), Modern Standard Arabic (`/ar`, `dir="rtl"`) — zero automatic redirects on `/`
- **Architecture:** Pure static SSG (`output: 'static'`, zero backend compute, zero vendor adapter lock-in)
- **Design System:** Royal Violet / Amethyst Swiss Technical Dossier (Dark & Light zero-FOUC themes, 100% CSS Logical Properties, conditional self-hosted `IBM Plex Sans Arabic` with cursive ligature protection)

---

## 1. Architecture Overview

- **Hexagonal Domain Core (`src/domain/`):** 100% framework-agnostic TypeScript modules (`schemas.ts`, `route-contract.ts`, `project-filter.ts`, `command-search.ts`, `command-index.ts`, `contact-cipher.ts`, `content-guardrails.ts`, `og-template.ts`, `i18n/{types,en,id,ar,index,localize}.ts`) with zero `astro:*` or DOM imports—unit-tested directly in Vitest.
- **Canonical Zod 4 Collections + Strict Locale Overlays (`src/content/`):** 15 canonical English JSON files remain the single source of truth for structural and security invariants (`slug`, `order`, `category` enum key, `contactCipher`, `https://` URLs, `width`/`height` pixel dimensions, `ogImagePath`, stack tags), merged at build time via static ES JSON imports (`src/lib/localized-content.ts`) with strict text-only `id` and `ar` overlays (`src/content/i18n/{id,ar}/`) enforcing 100% key, array-length, and optional-field parity.
- **Conditional Self-Hosted Typography & Arabic RTL (`src/styles/arabic-fonts.css`):** EN and ID pages load `Instrument Serif`, `Plus Jakarta Sans`, and `JetBrains Mono` (`0` Arabic font/CSS references). Arabic routes (`/ar`, `/ar/projects/<slug>`) mount `<ArabicFontsHead slot="head" />` strictly inside `src/pages/ar/**`, suppress unused Latin display/sans preloads, load self-hosted `IBM Plex Sans Arabic` (`OFL-1.1`, `font-display: optional`) with metric-adjusted fallbacks, zero `--tracking-*` to protect Arabic cursive ligatures (`letter-spacing: 0px`), and isolate technical receipts (`C / C++`, `3.78/4`, `01 / 03`, `⌘K`, metrics) with `dir="ltr"`.
- **Strict CSP Option A (`vercel.json` + `/theme-init.js`):** Zero `'unsafe-inline'` in `script-src` or `style-src` (`build.inlineStylesheets: 'never'`, `vite.build.assetsInlineLimit: 0`), synchronous external pre-paint theme loader (`/theme-init.js`), `Cross-Origin-Opener-Policy: same-origin`, immutable caching strictly on `/_astro/*`, zero third-party network requests, zero cookies, and click-time numeric XOR/offset contact email decoding.
- **Deterministic Build-Time Raster OG Cards & Multilingual SEO:** Satori + `@resvg/resvg-js` generate 7 distinct `1200×630` PNG social cards (`/og-card.png` and `/og/<slug>.png`) reused across all locales. All 21 indexable HTML pages emit self-referencing canonicals, reciprocal `hreflang` alternates (`en`/`id`/`ar`/`x-default`, omitted on `noindex` `/404`), `og:locale` + alternates, localized JSON-LD (`Person` / `CreativeWork` with `inLanguage`), and a 21-URL `xmlns:xhtml` `sitemap.xml`.
- **Native Accessibility & Minimal Vanilla TS (`< 10 KiB` gzipped total):** Zero-JS `EN | ID | AR` header switcher, native `<dialog>` RTL-aware Lightbox (`ArrowLeft`/`ArrowRight` mirroring in RTL) and `Ctrl/Cmd + K` Command Palette (`20` commands with Arabic diacritic/tatweel/hamza/ta-marbuta/alef-maqsura normalization), zero-CLS systems category filter, and debounced `aria-live="polite"` bot-safe copy toast.

---

## 2. Verified Commands

> **Prerequisite:** Node.js `>= 22.0.0` (verified on Node `24.x`). Set `ASTRO_TELEMETRY_DISABLED=1` to keep builds offline-clean.

| Task | Command |
| :--- | :--- |
| **Install (reproducible)** | `npm ci --ignore-scripts` |
| **Local Development** | `npm run dev` |
| **Production Static Build** | `npm run build` |
| **Single Verification Gate (Windows)** | `powershell -File scripts/agent/verify.ps1` |
| **Single Verification Gate (POSIX / CI)** | `./scripts/agent/verify.sh` |
| **Lint & Format Check** | `npm run lint` |
| **Astro & Strict TS Typecheck** | `npm run typecheck` |
| **Unit Tests (Domain, i18n, Assets, Logical CSS)** | `npm run test:unit` |
| **Built `dist/` Contract Tests (32 Routes, `hreflang`, Font Isolation, Zero Raw Email)** | `npm run test:dist` |
| **End-to-End, RTL, Axe-Core, 200% Reflow & Strict CSP Tests** | `npm run test:e2e` |
| **Client JS Performance Budget (`< 10 KiB` gz)** | `npm run check:budgets` |
| **Dedicated Lighthouse Audit (22 Mobile & Desktop Audits, 95–100, `CLS = 0.000`)** | `npm run audit:lighthouse` |

---

## 3. Preserved Canonical & V2 Localized URL Contract (`32` HTTP `200 OK` Routes)

All 10 published English canonical URLs (linked across LinkedIn, GitHub README, and Resume/CV PDFs) plus all 14 V2 localized HTML routes, 6 per-project OG PNGs, `/robots.txt`, and `/sitemap.xml` are mechanically verified (`200 OK`, zero redirects, strict `vercel.json` headers):

| Route | Artifact / Page | Contract Verification |
| :--- | :--- | :--- |
| `/` | EN Home Technical Dossier (`lang="en"`, `dir="ltr"`) | Self-canonical, 4 `hreflang` alternates, `Person` JSON-LD, `og-card.png` |
| `/projects/kedai-paradise-pos` | EN Kedai Paradise POS Case Study | Self-canonical + `hreflang` + `CreativeWork` JSON-LD + `/og/kedai-paradise-pos.png` |
| `/projects/kharismart-android-pos` | EN KharisMart Android POS Case Study | Self-canonical + `hreflang` + `CreativeWork` JSON-LD + `/og/kharismart-android-pos.png` |
| `/projects/mediaverse` | EN MediaVerse Cloud Case Study | Self-canonical + `hreflang` + bespoke CSP-safe SVG diagram + `/og/mediaverse.png` |
| `/projects/slinga-flood-ews` | EN Slinga Flood EWS Case Study | Self-canonical + `hreflang` + external unpublished coursework manuscript PDF + `/og/slinga-flood-ews.png` |
| `/projects/k24klik-flutter-redesign` | EN K24Klik Redesign Case Study | Self-canonical + `hreflang` + bespoke CSP-safe SVG plate + `/og/k24klik-flutter-redesign.png` |
| `/projects/godot-gamedev-exhibition` | EN Godot 4 Exhibition Case Study | Self-canonical + `hreflang` + `/og/godot-gamedev-exhibition.png` |
| `/id` & `/id/projects/<slug>` (`7` routes) | Indonesian Dossier & Case Studies (`lang="id"`, `dir="ltr"`) | Self-canonical + `hreflang`, `og:locale=id_ID`, `(EN)` PDF labels, `0` Arabic font refs |
| `/ar` & `/ar/projects/<slug>` (`7` routes) | Arabic Dossier & Case Studies (`lang="ar"`, `dir="rtl"`) | Self-canonical + `hreflang`, `og:locale=ar_SA`, conditional `IBM Plex Sans Arabic`, `letter-spacing: 0px` |
| `/docs/Bandar_Abdulrab_Resume.pdf` | 1-Page Resume PDF (Canonical EN) | Valid `%PDF-` binary served with `application/pdf` |
| `/docs/Bandar_Abdulrab_CV.pdf` | 3-Page Comprehensive CV PDF (Canonical EN) | Valid `%PDF-` binary served with `application/pdf` |
| `/og-card.png` & `/og/<slug>.png` (`7` PNGs) | Deterministic Social Preview Cards | `1200×630` raster PNG (`IHDR` & unique SHA-256 verified) |
| `/robots.txt` & `/sitemap.xml` | Crawler Policy & Multilingual Sitemap | `21` indexable HTML URLs with `xmlns:xhtml` reciprocal `hreflang` alternates |

Additional static error artifact:
- `/404.html` (`noindex, nofollow`, zero `hreflang`, HTTP `404`, locale switcher safely falls back to `/`, `/id`, `/ar`)

---

## 4. Non-Functional Requirements (NFR) Priority Matrix

| Priority | Category | Quantified Target | Deterministic Verification Gate |
| :--- | :--- | :--- | :--- |
| **P0 (Critical)** | **Performance** | Lighthouse Mobile & Desktop **95–100** across **22 audits** (all 7 EN routes + `/id`, `/ar`, `/id/projects/slinga-flood-ews`, `/ar/projects/slinga-flood-ews`), **`CLS = 0.000`**, total client JS **`< 10 KiB` gzipped** (`~5.93 KiB` actual across 7 files), EXIF-stripped WebP media (`<= 500 KiB`), `0` Arabic font bytes on EN/ID | `npm run check:budgets`, `npm run audit:lighthouse`, `tests/unit/dist-contract.test.ts`, `tests/unit/assets-contract.test.ts` |
| **P0 (Critical)** | **Accessibility & RTL Craft** | **`0` critical/serious `@axe-core/playwright` violations** across EN/ID/AR routes & open dialogs in Dark & Light modes; **`0px` horizontal overflow** across `360px–1440px` AND **`375px` at `200%` OS font scaling (`32px` root)** on all 21 routes; **`>= 24×24px` desktop** & **`>= 44px` mobile** interactive target sizing; computed **`letter-spacing: 0px`** on Arabic headings/eyebrows; full keyboard & RTL Lightbox/⌘K operability | `tests/e2e/i18n-rtl.spec.ts`, `tests/e2e/security-and-routes.spec.ts`, `tests/e2e/home.spec.ts`, `tests/e2e/case-studies.spec.ts`, `tests/e2e/command-palette.spec.ts` |
| **P0 (Critical)** | **Security & Privacy** | Strict HTTP CSP Option A (`default-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'`, **zero `'unsafe-inline'`**), `HSTS`, `COOP: same-origin`, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`; **`0` console errors/warnings**, **`0` CSP violations**, **`0` third-party requests**, **`0` cookies**; **zero raw email literals** across `dist/`; SHA-pinned CI + Gitleaks + Trivy (`exit-code: '1'`) | `tests/e2e/security-and-routes.spec.ts`, `tests/unit/dist-contract.test.ts`, `tests/unit/contact-cipher.test.ts`, `tests/unit/smoke.test.ts`, `.github/workflows/ci.yml` |
| **P1 (High)** | **Multilingual SEO & OpenGraph** | Self-canonical + 4 reciprocal `hreflang` alternates (`en`/`id`/`ar`/`x-default`, omitted on `/404`), `og:locale` + alternates, deterministic `1200×630` raster PNG `og:image`, `21`-URL `xmlns:xhtml` `sitemap.xml`, privacy-safe localized `Person`/`CreativeWork` JSON-LD | `tests/unit/dist-contract.test.ts`, `tests/e2e/security-and-routes.spec.ts` |
| **P1 (High)** | **Maintainability & Content Honesty** | Hexagonal pure TS domain core (`0` Astro/DOM imports), Zod 4 `.strict()` schemas + overlay parity, **100% CSS Logical Properties** (`margin-inline`, `padding-inline`, `border-inline-start`, `text-align: start`), multilingual banned-topic & Slinga manuscript honesty guardrails across EN/ID/AR | `tests/unit/i18n-domain.test.ts`, `tests/unit/i18n-contract.test.ts`, `tests/unit/logical-css.test.ts`, `tests/unit/content-guardrails.test.ts`, `npm run lint`, `npm run typecheck` |
| **P1 (High)** | **Cost & Portability** | **`$0/mo`** Vercel Hobby static edge hosting; zero runtime serverless adapters or proprietary build APIs (standard static `dist/` deployable on any static CDN; see `docs/RUNBOOK.md`) | `npm run build` (`output: 'static'`), `vercel.json` |

---

## 5. Repository Structure

```text
.
├── public/
│   ├── docs/               # Verified canonical Resume & CV PDFs (EN)
│   ├── images/             # EXIF-stripped WebP images & CSP-safe editorial SVG plates
│   ├── robots.txt          # Crawler policy & canonical sitemap pointer
│   └── theme-init.js       # Synchronous pre-paint zero-FOUC theme initializer
├── scripts/
│   ├── agent/              # Unified verify.ps1 / verify.sh & deterministic hooks
│   ├── audit-lighthouse.mjs# Playwright Chromium + 22-audit Lighthouse 95–100 Mobile/Desktop gate
│   └── check-budgets.mjs   # Strict < 10 KiB gzipped client JS budget gate
├── src/
│   ├── assets/fonts/       # Build-time Latin .woff (v1) buffers + OFL-LICENSES.txt for Satori OG cards
│   ├── components/         # Modular Astro UI components, ArabicFontsHead & shared views/
│   ├── content/            # Canonical Zod 4 JSON collections + strict i18n/{id,ar}/ overlays
│   ├── domain/             # Pure framework-agnostic TypeScript domain core & i18n dictionaries
│   ├── layouts/            # BaseLayout.astro (strict CSP head, head slot & global Command Palette)
│   ├── lib/                # Build-time static ES overlay resolver & Satori/Resvg OG renderer
│   ├── pages/              # /, /id, /ar, [slug] case studies, /404, OG PNGs & 21-URL sitemap.xml
│   ├── scripts/            # External compiled Vanilla TS client modules (< 10 KiB total gz)
│   └── styles/             # Tailwind v4 tokens, Dark/Light themes, Latin & conditional Arabic fonts
├── tests/
│   ├── e2e/                # Playwright + axe-core + RTL + 200% reflow + strict-CSP suites
│   └── unit/               # Vitest unit, i18n parity, property-based, logical-CSS & dist-contract suites
├── astro.config.mjs        # output: 'static', trailingSlash: 'never', inlineStylesheets: 'never'
└── vercel.json             # cleanUrls, trailingSlash: false, strict CSP Option A & /_astro cache headers
```

---

## 6. License

See [LICENSE](./LICENSE).

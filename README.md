# `bandarabdulrab.dev` — Engineering Dossier & Portfolio (v2)

> Pure static, fundamentals-first software and systems engineering portfolio for **Bandar Abdulrab**, built as a **Tier 2.5 Maximum Craft** Hexagonal Static Modular Monolith (`Astro 7.5` · `Strict TypeScript` · `Tailwind CSS v4` · `Zod 4` · `Satori + @resvg/resvg-js`).

- **Production Site:** [https://bandarabdulrab.dev](https://bandarabdulrab.dev)
- **Architecture:** Pure static SSG (`output: 'static'`, zero backend compute, zero vendor adapter lock-in)
- **Design System:** Royal Violet / Amethyst Swiss Technical Dossier (Dark & Light zero-FOUC themes, CSS Logical Properties for V2 RTL readiness)

---

## 1. Architecture Overview

- **Hexagonal Domain Core (`src/domain/`):** 100% framework-agnostic TypeScript modules (`schemas.ts`, `route-contract.ts`, `project-filter.ts`, `command-search.ts`, `command-index.ts`, `contact-cipher.ts`, `content-guardrails.ts`, `og-template.ts`, `i18n/en.ts`) with zero `astro:*` or DOM imports—unit-tested directly in Vitest.
- **Declarative Zod 4 Content Collections (`src/content/`):** Strictly validated JSON collections for 6 flagship engineering systems, 5 supporting labs, 5 verified system benchmarks, education, credentials, languages, reading influences, categorized technical stack, and trajectory milestones.
- **Strict CSP Option A (`vercel.json` + `/theme-init.js`):** Zero `'unsafe-inline'` in `script-src` or `style-src` (`build.inlineStylesheets: 'never'`, `vite.build.assetsInlineLimit: 0`), synchronous external pre-paint theme loader (`/theme-init.js`), self-hosted WOFF2 fonts via `@fontsource/*`, zero third-party network requests, zero cookies, and click-time numeric XOR/offset contact email decoding.
- **Deterministic Build-Time Raster OG Cards:** Satori + `@resvg/resvg-js` generate 7 distinct `1200×630` PNG social cards (`/og-card.png` and `/og/<slug>.png`) at build time from repo-local Latin `.woff` v1 buffers (`src/assets/fonts/`).
- **Native Accessibility & Minimal Vanilla TS (`< 10 KiB` gzipped total):** Native `<dialog>` Lightbox and `Ctrl/Cmd + K` Command Palette, zero-CLS systems category filter, and debounced `aria-live="polite"` bot-safe copy toast.

---

## 2. Verified Commands

> **Prerequisite:** Node.js `>= 22.0.0` (verified on Node `24.x`). Set `ASTRO_TELEMETRY_DISABLED=1` to keep builds offline-clean.

| Task | Command |
| :--- | :--- |
| **Install (reproducible)** | `npm ci` |
| **Local Development** | `npm run dev` |
| **Production Static Build** | `npm run build` |
| **Single Verification Gate (Windows)** | `powershell -File scripts/agent/verify.ps1` |
| **Single Verification Gate (POSIX / CI)** | `./scripts/agent/verify.sh` |
| **Lint & Format Check** | `npm run lint` |
| **Astro & Strict TS Typecheck** | `npm run typecheck` |
| **Unit Tests (Domain, Assets, Logical CSS)** | `npm run test:unit` |
| **Built `dist/` Contract Tests (Routes, PNGs, Zero Raw Email)** | `npm run test:dist` |
| **End-to-End, Axe-Core & Strict CSP Tests** | `npm run test:e2e` |
| **Client JS Performance Budget (`< 10 KiB` gz)** | `npm run check:budgets` |
| **Dedicated Lighthouse Audit (Mobile & Desktop, 95–100)** | `npm run audit:lighthouse` |

---

## 3. Preserved Canonical URL Contract

Every route below is published across LinkedIn, GitHub README, and Resume/CV PDFs and is mechanically verified (`200 OK`, strict `vercel.json` headers, zero trailing-slash redirect drift):

| Route | Artifact / Page | Contract Verification |
| :--- | :--- | :--- |
| `/` | Home Technical Dossier | Canonical `https://bandarabdulrab.dev/`, `Person` JSON-LD, `og-card.png` |
| `/projects/kedai-paradise-pos` | Kedai Paradise POS Case Study | Per-page canonical + `CreativeWork` JSON-LD + `/og/kedai-paradise-pos.png` |
| `/projects/kharismart-android-pos` | KharisMart Android POS Case Study | Per-page canonical + `CreativeWork` JSON-LD + `/og/kharismart-android-pos.png` |
| `/projects/mediaverse` | MediaVerse Cloud Case Study | Per-page canonical + bespoke CSP-safe SVG diagram + `/og/mediaverse.png` |
| `/projects/slinga-flood-ews` | Slinga Flood EWS Case Study | Per-page canonical + external unpublished coursework manuscript PDF link + `/og/slinga-flood-ews.png` |
| `/projects/k24klik-flutter-redesign` | K24Klik Redesign Case Study | Per-page canonical + bespoke CSP-safe SVG plate + `/og/k24klik-flutter-redesign.png` |
| `/projects/godot-gamedev-exhibition` | Godot 4 Exhibition Case Study | Per-page canonical + `/og/godot-gamedev-exhibition.png` |
| `/docs/Bandar_Abdulrab_Resume.pdf` | 1-Page Resume PDF | Valid `%PDF-` binary served with `application/pdf` |
| `/docs/Bandar_Abdulrab_CV.pdf` | 3-Page Comprehensive CV PDF | Valid `%PDF-` binary served with `application/pdf` |
| `/og-card.png` | Primary Social Preview Card | Deterministic `1200×630` raster PNG (`IHDR` verified) |

Additional static artifacts emitted and verified in `dist/`:
- 6 per-project `1200×630` raster PNGs at `/og/<slug>.png`
- `/robots.txt` and `/sitemap.xml`
- `/404.html` (`noindex, nofollow`, HTTP `404`)

---

## 4. Non-Functional Requirements (NFR) Priority Matrix

| Priority | Category | Quantified Target | Deterministic Verification Gate |
| :--- | :--- | :--- | :--- |
| **P0 (Critical)** | **Performance** | Lighthouse Mobile & Desktop **95–100**, **`CLS = 0.000`**, total client JS **`< 10 KiB` gzipped** (`~5.63 KiB` actual across 7 files), EXIF-stripped WebP media (`<= 500 KiB`) | `npm run check:budgets`, `npm run audit:lighthouse`, `tests/unit/assets-contract.test.ts` |
| **P0 (Critical)** | **Accessibility** | **`0` critical/serious `@axe-core/playwright` violations** across all routes in Dark & Light modes; **`0px` horizontal overflow** from `360px` to `1440px` (`360`, `768`, `1280`, `1440`); full keyboard operability (`Ctrl/Cmd+K`, `<dialog>` Esc & focus restore); WCAG AA contrast (`≥ 4.5:1` body, `≥ 3:1` UI) | `tests/e2e/home.spec.ts`, `tests/e2e/case-studies.spec.ts`, `tests/e2e/command-palette.spec.ts`, `tests/e2e/security-and-routes.spec.ts` |
| **P0 (Critical)** | **Security & Privacy** | Strict HTTP CSP Option A (`default-src 'self'; script-src 'self'; style-src 'self'; frame-ancestors 'none'`, **zero `'unsafe-inline'`**), `HSTS`, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`; **`0` console errors/warnings**, **`0` CSP violations**, **`0` third-party requests**, **`0` cookies**; **zero raw email literals** across `dist/`; Gitleaks + Trivy CI (`exit-code: '1'`) | `tests/e2e/security-and-routes.spec.ts`, `tests/unit/dist-contract.test.ts`, `tests/unit/contact-cipher.test.ts`, `.github/workflows/ci.yml` |
| **P1 (High)** | **Social & OpenGraph** | Canonical `<link>`, per-page `og:url`, deterministic `1200×630` raster PNG `og:image` (`image/png`) for `/` and all 6 case studies, Twitter `summary_large_image`, valid `robots.txt` & `sitemap.xml`, privacy-safe `Person`/`CreativeWork` JSON-LD | `tests/unit/dist-contract.test.ts`, `tests/e2e/security-and-routes.spec.ts` |
| **P1 (High)** | **Maintainability & V2 Readiness** | Hexagonal pure TS domain core (`0` Astro/DOM imports), Zod 4 `.strict()` content schemas, **100% CSS Logical Properties** (`margin-inline`, `padding-inline`, `border-inline-start`, `text-align: start`) for future Arabic RTL support, centralized `src/domain/i18n/en.ts` dictionary, `< 5 min` declarative system additions | `tests/unit/logical-css.test.ts`, `tests/unit/content-guardrails.test.ts`, `npm run lint`, `npm run typecheck` |
| **P1 (High)** | **Cost & Portability** | **`$0/mo`** Vercel Hobby static edge hosting; zero runtime serverless adapters or proprietary build APIs (standard static `dist/` deployable on any static CDN) | `npm run build` (`output: 'static'`), `vercel.json` |

---

## 5. Repository Structure

```text
.
├── public/
│   ├── docs/               # Verified Resume & CV PDFs
│   ├── images/             # EXIF-stripped WebP images & CSP-safe editorial SVG plates
│   ├── robots.txt          # Crawler policy & canonical sitemap pointer
│   └── theme-init.js       # Synchronous pre-paint zero-FOUC theme initializer
├── scripts/
│   ├── agent/              # Unified verify.ps1 / verify.sh & deterministic hooks
│   ├── audit-lighthouse.mjs# Playwright Chromium + Lighthouse 95–100 Mobile/Desktop gate
│   └── check-budgets.mjs   # Strict < 10 KiB gzipped client JS budget gate
├── src/
│   ├── assets/fonts/       # Build-time Latin .woff (v1) buffers for Satori OG cards
│   ├── components/         # Modular Astro UI components & native <dialog> shells
│   ├── content/            # Declarative Zod-validated portfolio JSON collections
│   ├── domain/             # Pure framework-agnostic TypeScript domain core
│   ├── layouts/            # BaseLayout.astro (strict CSP head & global Command Palette)
│   ├── pages/              # /, /projects/[slug], /404, /og-card.png, /og/[slug].png, /sitemap.xml
│   ├── scripts/            # External compiled Vanilla TS client modules (< 10 KiB total gz)
│   └── styles/             # Tailwind v4 tokens, Dark/Light themes, self-hosted fonts
├── tests/
│   ├── e2e/                # Playwright + axe-core + strict-CSP static server & suites
│   └── unit/               # Vitest unit, property-based, logical-CSS & dist-contract suites
├── astro.config.mjs        # output: 'static', trailingSlash: 'never', inlineStylesheets: 'never'
└── vercel.json             # cleanUrls, trailingSlash: false, strict CSP Option A headers
```

---

## 6. License

See [LICENSE](./LICENSE).

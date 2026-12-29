# Architecture (`ARCHITECTURE.md`) — `bandarabdulrab.dev` v2

- **Architecture Style:** Hexagonal Static Modular Monolith (Pure Static SSG + Zero-Adapter Edge Delivery)
- **Primary Stack:** Astro 7 (`^7.5.x`, Rust `.astro` compiler + Vite 8 / Rolldown + Sätteri Markdown) · Strict TypeScript (`astro/tsconfigs/strictest`) · Tailwind CSS v4 (`^4.2.2+` via `@tailwindcss/vite`) · Zod 4 · Satori + `@resvg/resvg-js`
- **Hosting:** Vercel Hobby (`$0/mo`, automatic CI/CD on `main`, untouched `bandarabdulrab.dev` apex DNS)
- **ADR References:** [ADR-0001](./adr/0001-stack-and-architecture.md) · [ADR-0002 (V2 Trilingual i18n & RTL)](./adr/0002-v2-trilingual-i18n-rtl.md)
- **Verified Public Content:** [CONTENT_BRIEF.md](./CONTENT_BRIEF.md)

---

## 1. C4 Level 1 — System Context Diagram

```mermaid
flowchart LR
    Recruiter["Recruiter / Hiring Manager / Engineer"]
    Scrapers["Social Scrapers (LinkedIn / WhatsApp / Discord)"]
    GitHub["GitHub Repo (BandarAbdulrab/portfolio)"]
    Vercel["Vercel Global Edge CDN (bandarabdulrab.dev)"]
    ExtTargets["External Verified Targets (GitHub Repos, Figma, EF SET, K24Klik Live, Stego Live)"]

    Recruiter -->|"HTTPS GET (HTML, WebP/AVIF, PDFs, <10 KiB JS)"| Vercel
    Scrapers -->|"HTTPS GET (OG Meta + 1200x630 PNGs)"| Vercel
    Recruiter -->|"Clicks outbound project/credential links"| ExtTargets
    GitHub -->|"Push to main triggers build & static deploy"| Vercel
```

---

## 2. C4 Level 2 — Container & Build Pipeline Architecture

```mermaid
flowchart TD
    subgraph BuildTime["Build & Verification Pipeline (Node 24 + Astro 7.5 + Vite 8 / Rolldown)"]
        Content["src/content/* (Canonical EN Core) + src/content/i18n/{id,ar}/* (Strict Locale Overlays)"]
        Zod["Zod 4 Schema & Overlay Merger Gate (src/content.config.ts + src/domain/i18n/localize.ts)"]
        Domain["Hexagonal Domain Core (src/domain/* — Pure TS, Zero Astro Imports)"]
        Pages["Astro 7 Shared Views & Thin Locale Routes (/, /id, /ar + 18 Case Studies)"]
        OGGen["Deterministic EN OG PNG Generator (Satori + @resvg/resvg-js)"]
        Fonts["Self-Hosted WOFF2: Latin (EN/ID) + Conditional IBM Plex Sans Arabic (AR Only)"]
        StaticOut["Pure Static Bundle (dist/ + public/docs/*.pdf + public/theme-init.js)"]
    end

    subgraph Edge["Vercel Edge Static Hosting (Zero Runtime Compute)"]
        Headers["vercel.json (Strict CSP Option A + HSTS + Frame/MIME Guards)"]
        CDN["Global Edge Cache (bandarabdulrab.dev)"]
    end

    subgraph Browser["Client Browser (<10 KiB Gzipped Vanilla TS)"]
        ThemeInit["/theme-init.js (Sync Pre-Paint Theme Loader)"]
        Islands["Compiled Vanilla TS Modules (Filter, Lightbox, Bot-Safe Contact, Ctrl/Cmd+K Dialog)"]
    end

    subgraph Quality["Deterministic Verification Gate (scripts/agent/verify.ps1)"]
        LintType["Biome + astro check + tsc --noEmit"]
        Unit["Vitest (Domain, Guardrails, Logical CSS, Route Contract, OG Dimensions)"]
        E2E["Playwright + @axe-core/playwright + Static CSP Server + JS Budget"]
    end

    Content --> Zod --> Domain
    Domain --> Pages
    Domain --> OGGen
    Fonts --> Pages
    Pages --> StaticOut
    OGGen --> StaticOut
    StaticOut --> CDN
    Headers --> CDN
    CDN --> ThemeInit
    CDN --> Islands
    StaticOut --> Quality
```

---

## 3. Hexagonal Module & Dependency Boundaries

Strict one-way dependency rule so business/content invariants stay fast, framework-agnostic, and 100% unit-testable in Vitest:

```mermaid
flowchart LR
    Pages["src/pages/* & src/components/* (Astro UI)"]
    Client["src/scripts/* (Browser DOM Adapters)"]
    OG["src/pages/og-card.png.ts & og/[slug].png.ts (Build Adapter)"]
    Domain["src/domain/* (Pure TS Core: schemas, queries, filter, command-search, contact-cipher, route-contract, i18n/{types,en,id,ar,index,localize})"]
    Content["src/content/* (Declarative Data)"]

    Pages --> Domain
    Client --> Domain
    OG --> Domain
    Pages --> Content
```

### Key Domain Modules (`src/domain/`)
| Module | Responsibility | Pure / Tested In |
| :--- | :--- | :--- |
| `schemas.ts` | Zod 4 strict schemas for Profile, FlagshipProject, SupportingLab, BenchmarkRow, Credential, Education, Language, ReadingInfluence, Milestone, StackGroup | Vitest (build + unit) |
| `route-contract.ts` | Single source of truth for the 10 mandatory preserved URLs & slug enum | Vitest + Playwright |
| `project-filter.ts` | Pure category extraction, counts, and deterministic filtering (`O(N)` over 6 items) | Vitest |
| `command-search.ts` | Pure weighted token/prefix scoring for `Ctrl/Cmd+K` Command Palette (`O(K · Q)`) | Vitest |
| `contact-cipher.ts` | Numeric XOR/offset char-code encoder + runtime click decoder (`mailto:` assembly) preventing Vite 8/Rolldown constant-folding into `dist/` JS/HTML | Vitest + Playwright |
| `i18n/{types,en,id,ar,index}.ts` | Typed UI chrome dictionaries (`UiCopy`), localized category labels, `dir`-aware arrows, and SEO locale metadata | Vitest + TypeScript |
| `i18n/localize.ts` | Strict Zod 4 overlay schemas (`DossierOverlaySchema`, `ProjectOverlaySchema`) and pure build-time merger enforcing 100% key/index parity for `id` & `ar` | Vitest |

---

## 3.5 V2 Trilingual Static Routing & Conditional Arabic Font Pipeline

```mermaid
flowchart TD
    RouteEN["/ & /projects/[slug] (en, ltr)"]
    RouteID["/id & /id/projects/[slug] (id, ltr)"]
    RouteAR["/ar & /ar/projects/[slug] (ar, rtl)"]
    Loader["src/lib/localized-content.ts (Static ES JSON Imports + Zod Overlay Merge)"]
    Views["Shared Views: HomeDossierView.astro & CaseStudyView.astro"]
    Base["BaseLayout.astro (lang, dir, hreflang alternates, <slot name='head' />)"]
    LatinFonts["global.css + fonts.css (Latin WOFF2 preloads ONLY when locale !== 'ar')"]
    ArabicFonts["ArabicFontsHead.astro -> arabic-fonts.css (IBM Plex Sans Arabic WOFF2 + unlayered ligature reset)"]

    RouteEN --> Loader --> Views --> Base
    RouteID --> Loader
    RouteAR --> Loader
    Base --> LatinFonts
    RouteAR -.->|"Passed via <slot name='head' /> ONLY from src/pages/ar/**"| ArabicFonts
```

- **Zero-Duplicate Pages:** All 3 locales render through the same two shared view components (`HomeDossierView.astro` and `CaseStudyView.astro`); the 6 route files under `src/pages/` are thin ~20-line locale binders.
- **Zero Extra Bytes on EN/ID & Zero Unused Preloads:** `BaseLayout.astro` **NEVER** statically imports `ArabicFontsHead.astro` (avoiding Astro 7 / Vite 8 static CSS hoisting into `/` and `/id/*`). Instead, `BaseLayout.astro` exposes `<slot name="head" />`, and only `src/pages/ar/index.astro` and `src/pages/ar/projects/[slug].astro` import and pass `<ArabicFontsHead slot="head" />`. Meanwhile, `BaseLayout.astro` emits `Instrument Serif` and `Plus Jakarta Sans` `<link rel="preload">` tags **only when `copy.locale !== 'ar'`** (keeping `JetBrains Mono` preloaded on all locales), preventing Chromium unused-preload console warnings.
- **Zero-JS Locale Switching & `/404` Fallback:** `Header.astro` renders semantic `<a href={alternateHref} hreflang={loc} aria-current={...}>` links (`EN | ID | AR`), and `CommandPalette.astro` reuses `actionType: 'navigate'` for 2 locale-switch commands in `'Actions'` (`20` total commands, `0 B` extra JS). On `noindex` `/404`, `SeoHead.astro` omits `hreflang` and `getAlternateRoutes('/404')` falls back to `{ en: '/', id: '/id', ar: '/ar' }`. `systems-filter.ts` continues matching canonical `ProjectCategory` keys on `data-filter-category` while rendering localized button labels (`0 B` extra JS).

---

## 4. Security & Strict CSP Option A Architecture

### Why Zero `'unsafe-inline'` Works Cleanly on Pure Static HTML
1. **Zero-FOUC Theme Initialization & DOM Contract Without Inline `<script>`:**
   - Instead of an inline `<script is:inline>` block, `<head>` loads a tiny (~450-byte) synchronous external script: `<script src="/theme-init.js"></script>` (no `async`, `defer`, or `type="module"`).
   - **Theme Precedence:** `localStorage.getItem('theme')` (`'dark' | 'light'`) → `window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'` → fallback `'dark'` (wrapped in defensive `try/catch` for restricted storage contexts).
   - **DOM Contract:** Sets `document.documentElement.dataset.theme = 'dark' | 'light'`, paired with Tailwind v4 `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));`.
2. **External Compiled CSS & Zero Inline Stylesheets:**
   - `astro.config.mjs` MUST set `site: 'https://bandarabdulrab.dev'`, `trailingSlash: 'never'`, and `build: { inlineStylesheets: 'never' }` so Astro never inlines `<style>` blocks `< 4 KiB` that `style-src 'self'` would block.
   - Tailwind CSS v4 (`@tailwindcss/vite >= 4.2.2`) compiles into external static CSS files under `/_astro/`.
   - Self-hosted fonts (`Instrument Serif`, `Plus Jakarta Sans`, `JetBrains Mono`, plus conditional `IBM Plex Sans Arabic` on `/ar/*`) are loaded via external `src/styles/fonts.css` and `src/styles/arabic-fonts.css` (compiled into `/_astro/*.css` under `style-src 'self'`, `font-display: optional`, `DL-002`).
   - Zero HTML `style="..."` attributes in `.astro` or SVG markup.
3. **Exact `vercel.json` Routing & HTTP Security Headers:**
   - Routing: `"cleanUrls": true, "trailingSlash": false` (matching `trailingSlash: 'never'` for `200 OK` without `308` slash redirects).
   - Headers applied to `/(.*)`:
     - `Content-Security-Policy`: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`
     - `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
     - `X-Content-Type-Options`: `nosniff`
     - `X-Frame-Options`: `DENY`
     - `Referrer-Policy`: `strict-origin-when-cross-origin`
     - `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
4. **Local CSP & Header Test Harness (`tests/e2e/static-server.mjs`):**
   - Because `astro preview` ignores `vercel.json` and `upgrade-insecure-requests` breaks plain `http://localhost`, Playwright serves `dist/` via a tiny Node HTTP static server (`tests/e2e/static-server.mjs`) that reads `vercel.json` directly, applies all headers, and strips only `upgrade-insecure-requests` on plain HTTP localhost (while a unit test verifies `upgrade-insecure-requests` is present in `vercel.json`).
   - Lighthouse runs via a dedicated `npm run audit:lighthouse` script against `tests/e2e/static-server.mjs` (kept outside per-commit `verify.ps1` to avoid CPU-jitter flakiness).

---

## 5. Deterministic Raster OG Card Pipeline (`1200×630` PNG)

Social scrapers (LinkedIn, WhatsApp, Discord, X) ignore SVG `og:image` tags and require raster images (`PNG`/`WebP`) with absolute canonical URLs (`https://bandarabdulrab.dev/...`).
- **Build-Time Static Endpoints:**
  - `src/pages/og-card.png.ts` → emits `dist/og-card.png` (Home canonical card)
  - `src/pages/og/[slug].png.ts` → emits `dist/og/<slug>.png` for all 6 flagship slugs
- **Engine & Font Format Invariant:** `satori` (`opentype.js`) **cannot parse `.woff2`**—it supports `.ttf`, `.otf`, and `.woff` (v1) only. Therefore, dedicated build-time `.ttf`/`.otf` (or `@fontsource` `.woff` v1) buffers live in `src/assets/fonts/` exclusively for Satori (`0` bytes shipped to browsers), while `@resvg/resvg-js` rasterizes deterministically to `1200×630` PNG at build time (`0` runtime serverless cost!).
- **Verification:** Automated Vitest check inspects built files in `dist/` for PNG magic header (`89 50 4E 47`) and exact IHDR width/height (`1200×630`).

---

## 6. Explicitly Rejected Alternatives

| Alternative | Why Rejected |
| :--- | :--- |
| **Next.js 15 (`output: 'export'`)** | Ships ~85–100 KiB of React hydration runtime for mostly static editorial content, hurting mobile Lighthouse performance and bloating client JS by ~10×. |
| **Astro 5 / Astro 6 instead of Astro 7.5.x** | Astro 7 (stable since June 2026, v7.5.x by Dec 2026) runs on Node 22+ (we run Node 24.16), adds a strict Rust `.astro` compiler, Vite 8 + Rolldown bundler (15–61% faster builds), and Rust Sätteri Markdown—while preserving Zod 4 Content Layer and Astro Fonts API. |
| **Astro `security.csp` + `@astrojs/vercel` `staticHeaders` (CSP Option B)** | Couples static security headers to the Vercel adapter and Build Output API. Option A (`output: 'static'` + `vercel.json` + `/theme-init.js`) achieves zero `'unsafe-inline'`, stays 100% portable across any static host, and is directly auditable in one file. |
| **React / Vue / Alpine Islands for Command Palette & Filters** | Unnecessary runtime payload for 4 small DOM interactions. Native `<dialog>` + Vanilla TypeScript modules compiled by Vite 8/Rolldown stay `< 10 KiB` gzipped total with superior native accessibility semantics. |
| **Runtime Serverless OG Image Generation (`@vercel/og`)** | Adds serverless cold starts and vendor coupling for 7 static pages whose content changes only at deploy time. Build-time Satori + Resvg produces identical deterministic PNGs with zero runtime compute. |
| **Third-Party Analytics (GA4 / Plausible / Umami)** | User selected strict zero-third-party privacy posture (`default-src 'self'`, zero external requests, zero cookies). Can be cleanly added in V3 if ever desired. |
| **3× Duplicated Locale JSON Trees or `Accept-Language` Redirects on `/`** | Duplicating structural fields (`contactCipher`, URLs, image dimensions, slugs) invites drift; redirecting `/` violates our 10-route `200 OK` preservation contract. Solved via canonical core + strict Zod 4 overlays and prefixed static routes (`/id`, `/ar`). |
| **Google Fonts CDN or Global Arabic Font Loading** | CDN fonts violate strict CSP `font-src 'self'` and zero third-party requests; loading Arabic WOFF2 globally penalizes EN/ID pages. Solved via conditional self-hosted `@fontsource/ibm-plex-sans-arabic` mounted strictly on `/ar/*`. |
| **Localized Arabic Satori OG PNGs in V2** | Satori (`opentype.js`) has RTL shaping/ligature pitfalls and would require committing heavy Arabic `.woff` v1 buffers. Reusing canonical EN `1200×630` PNGs keeps builds fast and crisp while still emitting localized `og:title`, `og:description`, and `og:locale`. |

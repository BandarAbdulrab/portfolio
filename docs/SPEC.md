# Specification (`SPEC.md`) — `bandarabdulrab.dev` (V1 Shipped + V2 Trilingual Expansion)

- **Status:** V1 Shipped (`main @ cbc9567`) | V2 Approved (Goldfish Stress-Tested)
- **Scale Tier:** Tier 2.5 (Maximum Craft Static Engineering Portfolio)
- **Branch:** `v2-i18n` (Branched cleanly from `main @ cbc9567`; `main` untouched)
- **Last Verified Production Commit:** `cbc9567` (`main`, live on `https://bandarabdulrab.dev`)

---

## 1. Problem & Goal
- **Core User Pain (1 sentence):** Engineering hiring managers, internship leads, and technical peers need to verify Bandar Abdulrab's shipped systems, architectural depth, and real benchmark receipts in under 60 seconds without wading through generic portfolio fluff or broken links.
- **Target Users:**
  1. Software engineering internship (*KP/Magang*) hiring leads in Indonesia and remote teams.
  2. Full-time Software / Systems Engineering recruiters and engineering managers in Jeddah, Saudi Arabia (post-graduation).
  3. Technical reviewers inspecting case studies linked from LinkedIn, GitHub README, 1-Page Resume PDF, and 3-Page CV PDF.
- **Success Metrics (Measurable):**
  - **100% Route Preservation:** All 10 published canonical URLs return `200 OK` with verified payloads.
  - **Lighthouse:** `95–100` across Performance, Accessibility, Best Practices, and SEO on both Mobile and Desktop (`CLS = 0.000`).
  - **Accessibility:** `0` critical or serious `@axe-core/playwright` violations across all routes in both Dark and Light modes, and `0px` horizontal overflow from `360px` to `1440px+`.
  - **Client JS Budget:** `< 10 KiB` total gzipped client JavaScript across the entire site (including filter, lightbox, theme toggle, bot-safe contact, and `Ctrl/Cmd+K` Command Palette).
  - **Security & Privacy:** Strict HTTP CSP (`default-src 'self'`, zero `'unsafe-inline'` in `script-src`), zero third-party network requests, zero cookies, zero raw email string in static HTML.

---

## 2. Scope (V1 NOW vs. V2 LATER vs. Non-Goals)

### V1 Core Actions (5 Focused Actions)
1. **Scan Engineering Dossier (`/`):** Read positioning, Verified System Benchmarks Ledger, categorized technical stack, education/credentials, trajectory, and 5 supporting labs with instant visual scannability.
2. **Filter & Deep-Dive Flagship Systems (`/projects/<slug>`):** Filter the 6 flagship systems by domain category on `/` and inspect full engineering case studies (architecture, verified metrics, honest scientific/security caveats, links, and accessible `<dialog>` image/diagram lightbox zoom).
3. **Instant Keyboard Navigation (`Ctrl/Cmd + K`):** Open a native `<dialog>` Command Palette (via shortcut or header trigger) to jump immediately to any flagship project, section, Resume/CV PDF, GitHub, LinkedIn, copy bot-safe email, or toggle theme.
4. **Access Verified Career Docs & Bot-Safe Contact:** Download `/docs/Bandar_Abdulrab_Resume.pdf` and `/docs/Bandar_Abdulrab_CV.pdf`, and contact Bandar via client-side assembled `mailto:` + one-click copy-to-clipboard toast (never exposing the raw email string in HTML).
5. **Switch Dark / Light Theme Without Flash:** Toggle between Royal Amethyst Dark and Alabaster Light themes persisted in `localStorage` with zero FOUC (`<script src="/theme-init.js">` in `<head>`) and `prefers-color-scheme` fallback.

### V2 Scope — Trilingual `EN / ID / AR` & Arabic RTL (Active Expansion on `v2-i18n`)
1. **Pure Static Trilingual Routing (`EN` / `ID` / `AR`):** Serve full Indonesian (`lang="id"`, `dir="ltr"`) at `/id` and `/id/projects/<slug>`, and full Modern Standard Arabic (`lang="ar"`, `dir="rtl"`) at `/ar` and `/ar/projects/<slug>`, while keeping all 10 published English canonical routes (`/`, 6 `/projects/<slug>`, 2 `/docs/*.pdf`, `/og-card.png`) at `200 OK` with **zero automatic redirects**.
2. **Full Content & UI Localization:** Translate 100% of UI chrome, Home technical dossier (`Profile`, `Benchmarks`, `Labs`, `Background`, `Contact`), `Ctrl/Cmd+K` Command Palette (including localized commands, group badges, and language-switch entries), and all 6 Flagship Case Studies into natural technical Indonesian and Modern Standard Arabic — keeping code/stack identifiers, URLs, and numeric telemetry clean and bidi-isolated (`dir="ltr"`).
3. **Header Language Switcher & Zero-JS Navigation:** Add an accessible semantic `EN | ID | AR` locale switcher in `Header.astro` (`aria-current="page"`, `hreflang`, linking directly to the equivalent page in each locale) plus locale-switch actions in the `⌘K` Command Palette — adding `0 B` of client JS for language switching and preserving `< 10 KiB` total gzipped JS.
4. **Conditional Self-Hosted Arabic Typography (`IBM Plex Sans Arabic`):** Self-host `@fontsource/ibm-plex-sans-arabic` (`OFL-1.1`, `font-display: optional`, metric-adjusted fallback) mounted via `BaseLayout.astro`'s `<slot name="head" />` **exclusively in `/ar/*` page files** (never statically imported by `BaseLayout.astro`, preventing Astro 7 CSS hoisting) so `/` and `/id/*` pay `0` extra CSS/font bytes; suppress Latin display/sans `<link rel="preload">` on `/ar/*` to avoid unused-preload warnings; enforce unlayered `--tracking-*: 0` ligature protection on `:root[lang="ar"]`, append `IBM Plex Sans Arabic` to `--font-mono` for Arabic text inside `.tabular-nums-mono`, isolate technical receipts with `dir="ltr"`, and mirror directional arrows (`→`/`←`, `↗`/`↖`).
5. **Multilingual SEO (`hreflang`) & Canonical EN Assets:** Emit self-referencing canonical, reciprocal `<link rel="alternate" hreflang="en|id|ar|x-default">` on all 21 indexable HTML pages (omitted on `noindex` `/404`, where Header switcher & `⌘K` locale commands fall back to `/`, `/id`, `/ar`), `og:locale` (`en_US` / `id_ID` / `ar_SA`) + two `og:locale:alternate` tags, JSON-LD `Person` (on Home, keeping `@type: 'Person'` + localized `jobTitle`/`description`/`url`) and `CreativeWork` (with `inLanguage: copy.locale`), and `xhtml:link` alternates in `sitemap.xml` across all 21 indexable HTML URLs. Reuse canonical EN `1200×630` PNG OG cards (`/og-card.png`, `/og/<slug>.png`) and canonical EN Resume/CV PDFs labeled `(EN)` across all 5 UI placements (`Header`, `Hero`, `BotSafeContact`, `Footer`, `CommandPalette`).

### V3 Future Extensions (Explicitly Deferred — Do NOT Build in V2)
- **Engineering Writing (`/writing`):** Deferred to V3 until 1–2 real technical articles are ready to publish (never ship an empty blog).
- **Localized Indonesian / Arabic Resume & CV PDFs:** Deferred until authored; V2 links cleanly to canonical EN PDFs labeled `(EN)`.
- **Localized Per-Locale OG PNGs:** Explicitly deferred; V2 reuses deterministic EN `1200×630` PNGs to avoid Satori Arabic RTL shaping defects and keep builds fast.

### Explicit Non-Goals & Strict Content Guardrails (DO NOT BUILD / DO NOT INCLUDE)
- **No backend server, database, auth, CMS admin, server-side contact form, or payment stack.**
- **No analytics, tracking cookies, third-party font CDNs (including Google Fonts for Arabic), or external runtime scripts.**
- **No `Accept-Language` middleware or auto-redirects on `/`** (English canonical URLs must always return `200 OK`).
- **No Rumahweb DNS or Vercel domain configuration edits** (`bandarabdulrab.dev` apex and `www` 308 redirect remain untouched).
- **Strict Content Exclusions (verified by automated content-guardrail unit tests across EN, ID, and AR):**
  - NEVER include: Academy football experience, Middle School, High School Class Leader / Broadcasting, Hour of Code, or 2020 IFERP webinars (in any language).
  - NEVER list unread books (*The Plant Was Never the Problem* is excluded; include only *Code* 2nd Ed. by Charles Petzold and *Ultralearning* by Scott H. Young).
  - NEVER overclaim publication for Slinga Flood EWS: always label the 6-page IMRaD PDF honestly as an **unpublished coursework technical manuscript** in EN, **manuskrip teknis mata kuliah yang belum dipublikasikan** in ID, and **مخطوطة تقنية لمقرر دراسي غير منشورة** in AR.
  - NEVER link dead/temporary live demo URLs (specifically exclude `kedaiparadise.my.id`; only `k24-klik-redesign.web.app` and `bandarabdulrab.github.io/computer-network-security-labs/practice-10-steganography-watermarking/praktikum10.html` are persistent live app demos).
  - NEVER publish private phone numbers on the public HTML site (phones remain strictly inside the downloadable Resume/CV PDFs).

---

## 3. Critical URL & Route Preservation Contract

Every route below is published across LinkedIn, GitHub README, and Resume/CV PDFs and MUST resolve cleanly (`200 OK`):

| Route | Artifact / Page | Requirement |
| :--- | :--- | :--- |
| `/` | Home Technical Dossier | Canonical `https://bandarabdulrab.dev/`, `og:image` → `https://bandarabdulrab.dev/og-card.png` |
| `/projects/kedai-paradise-pos` | Kedai Paradise POS Case Study | Per-page canonical + `https://bandarabdulrab.dev/og/kedai-paradise-pos.png` |
| `/projects/kharismart-android-pos` | KharisMart Android POS Case Study | Per-page canonical + `https://bandarabdulrab.dev/og/kharismart-android-pos.png` |
| `/projects/mediaverse` | MediaVerse Cloud Case Study | Per-page canonical + `https://bandarabdulrab.dev/og/mediaverse.png` + bespoke SVG diagram |
| `/projects/slinga-flood-ews` | Slinga Flood EWS Case Study | Per-page canonical + `https://bandarabdulrab.dev/og/slinga-flood-ews.png` + unpublished manuscript external link |
| `/projects/k24klik-flutter-redesign` | K24Klik Redesign Case Study | Per-page canonical + `https://bandarabdulrab.dev/og/k24klik-flutter-redesign.png` + bespoke SVG visual |
| `/projects/godot-gamedev-exhibition` | Godot 4 Exhibition Case Study | Per-page canonical + `https://bandarabdulrab.dev/og/godot-gamedev-exhibition.png` |
| `/docs/Bandar_Abdulrab_Resume.pdf` | 1-Page Resume PDF | Exact binary copied from verified local source (`.local/asset-sources.md`) |
| `/docs/Bandar_Abdulrab_CV.pdf` | 3-Page Comprehensive CV PDF | Exact binary copied from verified local source (`.local/asset-sources.md`) |
| `/og-card.png` | Primary Social Preview Card | Deterministic `1200×630` raster PNG generated via Satori + Resvg |

*(Additionally, `dist/` emits per-project `1200×630` PNGs at `/og/<slug>.png`, `/robots.txt`, `/sitemap.xml`, and V2 localized static routes below. All canonical routes enforce `trailingSlash: 'never'` in `astro.config.mjs` and `"cleanUrls": true, "trailingSlash": false` in `vercel.json` so every path responds `200 OK` without `308` slash redirects.)*

### V2 Localized Route Contract (`32` Total HTTP `200 OK` Routes; `21` Indexable HTML Pages)

- **Exact Route Arithmetic:** `10` V1 preserved routes (`/` + `6` EN projects + `2` PDFs + `/og-card.png`) + `14` V2 localized HTML routes (`24` core routes) + `6` per-project `/og/<slug>.png` + `/robots.txt` + `/sitemap.xml` = **`32` verified `200 OK` routes** (`21` indexable HTML pages in `sitemap.xml`, plus `noindex` `/404`).

| Route Pattern | Locale & Dir | Count | Canonical & OG Contract |
| :--- | :--- | :--- | :--- |
| `/id` | `lang="id"`, `dir="ltr"` | 1 | Self-canonical `https://bandarabdulrab.dev/id`, `hreflang` cluster (`en`/`id`/`ar`/`x-default`), `og:locale=id_ID`, `og:image` → `/og-card.png` |
| `/id/projects/<slug>` | `lang="id"`, `dir="ltr"` | 6 | Self-canonical `https://bandarabdulrab.dev/id/projects/<slug>`, `hreflang` cluster, `og:locale=id_ID`, `og:image` → `/og/<slug>.png` |
| `/ar` | `lang="ar"`, `dir="rtl"` | 1 | Self-canonical `https://bandarabdulrab.dev/ar`, `hreflang` cluster, `og:locale=ar_SA`, conditional `IBM Plex Sans Arabic`, `og:image` → `/og-card.png` |
| `/ar/projects/<slug>` | `lang="ar"`, `dir="rtl"` | 6 | Self-canonical `https://bandarabdulrab.dev/ar/projects/<slug>`, `hreflang` cluster, `og:locale=ar_SA`, conditional `IBM Plex Sans Arabic`, `og:image` → `/og/<slug>.png` |

---

## 4. Data-First Design (`Entities → Relationships → Exposure Boundaries`)

### Build-Time Domain Entities & Relationships
All portfolio data is modeled as strictly validated Zod 4 collections (`src/content.config.ts`) and pure domain types (`src/domain/`):

```mermaid
erDiagram
    PROFILE ||--o{ CREDENTIAL : holds
    PROFILE ||--o{ EDUCATION : completed
    PROFILE ||--o{ MILESTONE : charts
    PROFILE ||--o{ STACK_GROUP : uses
    PROFILE ||--o{ LANGUAGE : speaks
    PROFILE ||--o{ READING_INFLUENCE : cites
    FLAGSHIP_PROJECT ||--|{ PROJECT_METRIC : proves
    FLAGSHIP_PROJECT ||--|{ PROJECT_VISUAL : showcases
    FLAGSHIP_PROJECT ||--o{ PROJECT_LINK : exposes
    FLAGSHIP_PROJECT ||--o| BENCHMARK_ROW : summarized_in
    FLAGSHIP_PROJECT ||--o{ COMMAND_ITEM : indexed_as
    SUPPORTING_LAB ||--o{ COMMAND_ITEM : indexed_as

    PROFILE {
        string id PK
        string brand_name
        string legal_name
        string positioning
        string location_current
        string location_home
        string canonical_origin
        string github_url
        string linkedin_url
        string[] email_user_parts
        string[] email_domain_parts
    }

    FLAGSHIP_PROJECT {
        string slug PK
        int order UK
        string title
        string category
        string year_range
        string role
        string problem
        string[] architecture_points
        string[] honesty_notes
        string[] stack
        string og_image_path
    }

    PROJECT_METRIC {
        string label
        string value
        string context
    }

    PROJECT_VISUAL {
        string src
        string alt
        string caption
        int width
        int height
        string kind
    }

    PROJECT_LINK {
        string label
        string href
        string kind
    }

    SUPPORTING_LAB {
        string id PK
        string title
        string year
        string summary
        string[] stack
        string repo_url
        string live_url
        string video_url
        string thumbnail_src
    }

    BENCHMARK_ROW {
        string id PK
        string system_name
        string domain
        string target
        string verified_result
        string project_slug FK
    }

    CREDENTIAL {
        string id PK
        string title
        string score_or_grade
        string issuer
        string date
        string verify_url
    }

    EDUCATION {
        string id PK
        string institution
        string location
        string period
        string credential
        string highlight
    }

    MILESTONE {
        string id PK
        string period
        string location
        string title
        string summary
    }

    STACK_GROUP {
        string id PK
        string category
        string[] items
    }

    LANGUAGE {
        string id PK
        string name
        string proficiency
        string detail
    }

    READING_INFLUENCE {
        string id PK
        string kind
        string title
        string author_or_role
        string url
    }

    COMMAND_ITEM {
        string id PK
        string label
        string subtitle
        string group
        string action_type
        string target
        string[] keywords
    }
```

### V2 Trilingual Overlay Entity Model (`Canonical Core + Strict Locale Overlays`)

Canonical English collections under `src/content/*.json` and `src/content/projects/*.json` remain the **single source of truth** for structural and security invariants (`slug`, `order`, `category` enum key, `contactCipher`, `https://` URLs, `width`/`height` pixel dimensions, optional `cardThumbSrc`/`cardThumbWidth`/`cardThumbHeight` homepage thumbnails, `ogImagePath`, and technology stack names). `brandName` (`Bandar Abdulrab`) and `legalName` (`Bandar Qaid Ahmed Abdulrab`) remain canonical Latin on `en` and `id`, while the Arabic overlay (`src/content/i18n/ar/dossier.json`) optionally localizes `brandName` (`بندر عبدالرب`) and `legalName` (`بندر قائد احمد عبدالرب`) with dynamic `isPureLtrToken()` bidi handling and a bilingual Schema.org `Person.alternateName` bridge (`['بندر قائد احمد عبدالرب', 'Bandar Abdulrab', 'Bandar Qaid Ahmed Abdulrab']`) so Resume/CV PDFs, GitHub, LinkedIn, and Google Search stay seamlessly linked. Localized prose for `id` and `ar` lives in strict Zod 4 overlay files under `src/content/i18n/<locale>/` (always consolidating dossier collections inside `dossier.json` — never creating `*credentials*.json` which `.gitignore` blocks) and is merged at build time via static ES JSON imports in `src/lib/localized-content.ts` + pure `src/domain/i18n/localize.ts`:

- **Strict Structural Parity Invariant (enforced by `localize.ts` under `exactOptionalPropertyTypes: true`):**
  1. Exact key bijection for all maps (`labs`, `benchmarks`, `credentials`, `education`, `languages`, `reading`, `milestones`, `stack`) and all `6` project slugs.
  2. Exact array-length parity for `architecturePoints`, `honestyNotes` (including `0 === 0` on K24Klik & Godot), `metrics`, `visuals`, and `links`.
  3. Exact presence/absence parity for optional translatable fields (`thumbnailAlt`, `detail`, `details`, `context`): required when present on canonical EN, forbidden when absent on canonical EN.
  4. Merged `Profile`, `FlagshipProject`, and `SupportingLab` records stamp `locale: 'id' | 'ar'` using `exactOptionalPropertyTypes`-safe conditional property assignment.

```mermaid
erDiagram
    CANONICAL_DOSSIER ||--|{ DOSSIER_OVERLAY : "localized_by (id, ar)"
    FLAGSHIP_PROJECT ||--|{ PROJECT_OVERLAY : "localized_by (id, ar)"
    UI_DICTIONARY ||--o{ ALTERNATE_ROUTE : "renders_chrome_for"

    DOSSIER_OVERLAY {
        string locale PK "id | ar"
        object profile "positioning, tagline, locations, career goals, portraitAlt"
        map labs "id -> title, summary, thumbnailAlt?"
        map benchmarks "id -> systemName, domain, target, verifiedResult"
        map credentials "id -> title, scoreOrGrade, issuer, date, detail?"
        map education "id -> institution, location, period, credential, highlight, details?"
        map languages "id -> name, proficiency, detail"
        map reading "id -> title, authorOrRole"
        map milestones "id -> period, location, title, summary"
        map stack "id -> category"
    }

    PROJECT_OVERLAY {
        string slug PK "FK -> FLAGSHIP_PROJECT.slug"
        string locale PK "id | ar"
        string title
        string shortTitle
        string tagline
        string yearRange
        string role
        string problem
        string[] architecturePoints "exact index parity"
        string[] honestyNotes "exact index parity (incl. 0===0)"
        array metrics "label, value, context? (exact index + optional parity)"
        array visuals "alt, caption (exact index parity)"
        array links "label (exact index parity)"
    }

    UI_DICTIONARY {
        string locale PK "en | id | ar"
        string dir "ltr | rtl"
        object nav_and_switcher
        object categories_map "ProjectCategory -> localized label"
        object sections_and_ledgers
        object case_study_and_lightbox
        object command_palette_and_contact
        object arrows_and_seo
    }
```

### Data Exposure & Trust Boundaries (Static Portfolio Equivalent of RBAC/RLS)
| Data Class | Static HTML Exposure | Client JS Access | Build-Time Only | Security Invariant |
| :--- | :--- | :--- | :--- | :--- |
| Public Identity, Projects, Labs, Benchmarks, Credentials | Full public read (SSG) | Filter & `⌘K` index | Zod 4 `.strict()` validation | Automated test asserts zero banned topics & zero dead URLs |
| Contact Email (defined as split parts in `docs/CONTENT_BRIEF.md`) | **FORBIDDEN** in raw HTML/JSON/JS | Reassembled on user click via numeric XOR/offset cipher | Source config only | Automated Playwright & build-output test fails if raw email regex matches any file in `dist/` |
| Private Phone Numbers & `.env*` | **FORBIDDEN** | **FORBIDDEN** | Never stored in web repo | Phones live only inside compiled Resume/CV PDFs; Gitleaks blocks secrets |
| Local High-Res Asset Paths (stored only in gitignored `.local/asset-sources.md`) | **FORBIDDEN** | **FORBIDDEN** | One-time optimization copy | Never leak absolute OS paths into repo docs, HTML, metadata, or git logs |

---

## 5. Quantified Non-Functional Requirements (NFRs)

| Category | Requirement | Target / Verification Gate |
| :--- | :--- | :--- |
| **Performance (Critical)** | Static edge delivery on Vercel, optimized WebP/AVIF media, self-hosted fonts with fallback metrics, minimal JS | Lighthouse Mobile & Desktop **95–100**, `CLS = 0.000`, total client JS `< 10 KiB` gzipped |
| **Accessibility (Critical)** | Semantic HTML5, skip link, keyboard-only operability, visible focus rings, WCAG AA contrast (`≥ 4.5:1` body, `≥ 3:1` UI) | `0` critical/serious `@axe-core/playwright` violations across all routes in Dark & Light modes; `0px` horizontal overflow `360px–1440px+` |
| **Security & Privacy (Critical)** | Pure static `vercel.json` HTTP headers (CSP Option A: `default-src 'self'; script-src 'self'`, zero `'unsafe-inline'`, `frame-ancestors 'none'`, `HSTS`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), zero cookies, zero external requests, bot-safe contact | Automated header test + CSP violation console listener in Playwright (`0` violations) + raw email absence test |
| **Social / OpenGraph (High)** | Canonical `<link>`, per-page `og:url`, deterministic `1200×630` raster PNG `og:image` for `/` and all 6 case studies | Automated test verifying PNG magic bytes, exact `1200×630` dimensions, and valid `<meta>` tags on every built HTML file |
| **Maintainability (High)** | Declarative Zod-validated content files + Hexagonal domain logic + CSS Logical Properties + centralized `en.ts` UI copy | Adding a new project/lab takes `< 5 minutes`; `astro check && tsc --noEmit && vitest && playwright` pass via `verify.ps1` |
| **Cost & Portability (High)** | `$0/mo` Vercel Hobby static tier; zero Vercel runtime adapter lock-in (standard static `dist/` output) | Builds cleanly to `dist/` with `npm run build` |

---

## 6. Acceptance Criteria (Given / When / Then)

- [x] **AC-1 (Route Preservation):** Given a production build in `dist/`, when inspecting all 10 contracted URLs (`/`, 6 `/projects/<slug>`, 2 `/docs/*.pdf`, `/og-card.png`), then every path exists, resolves `200 OK`, and matches expected MIME/byte invariants.
- [x] **AC-2..AC-10 (V1 Shipped Baseline):** All V1 acceptance criteria verified green on `main @ cbc9567`.

### V2 Acceptance Criteria (Trilingual `EN / ID / AR` & Arabic RTL)

- [x] **AC-11 (32-Route HTTP `200 OK` Contract & Zero Redirects on `/`):** Given a production build in `dist/`, when inspecting all `10` V1 preserved routes + `14` V2 localized HTML routes (`/id`, `/ar`, `6` `/id/projects/<slug>`, `6` `/ar/projects/<slug>`) + `6` `/og/<slug>.png` + `/robots.txt` + `/sitemap.xml` (`32` routes total), then every route resolves `200 OK` with zero redirects, exact `<html lang="en|id|ar" dir="ltr|rtl">`, and `0` regressions to V1 URLs.
- [x] **AC-12 (100% Overlay Parity, Non-Verbatim Narrative Checks & Multilingual Guardrails):** Given `src/content/i18n/id/**` and `src/content/i18n/ar/**`, when Vitest runs, then every canonical slug/id, every `architecturePoints`/`honestyNotes`/`metrics`/`visuals`/`links` index, and every optional translatable field (`thumbnailAlt`, `detail`, `details`, `context`) passes strict Zod 4 parity; narrative fields (`profile.positioning`, `profile.tagline`, `project.problem`, `project.tagline`, `project.architecturePoints`, `lab.summary`, `milestone.summary`) differ from canonical EN (and `ar` contains Arabic Unicode `[\u0600-\u06FF]`); all 5 Resume/CV PDF UI placements include `(EN)` in `id`/`ar`; zero banned topics/dead URLs/raw emails exist in EN/ID/AR or `dist/`; and Slinga Flood EWS explicitly states its unpublished coursework manuscript status (with zero false publication claims) in all 3 locales.
- [x] **AC-13 (Conditional Arabic Typography, Ligature Integrity & Zero Unused Preloads):** Given built HTML in `dist/`, then `/` and `/id` (and their case studies) contain **zero** references to `ibm-plex-sans-arabic` CSS/WOFF2, while `/ar` and `/ar/projects/<slug>` mount `<ArabicFontsHead slot="head" />`, omit Latin `Instrument Serif`/`Plus Jakarta Sans` preloads (`0` Chromium unused-preload console warnings), load external `arabic-fonts` CSS + `IBM Plex Sans Arabic` WOFF2 preloads (`font-display: optional`, zero third-party network requests), render Arabic headings/eyebrows/prose with computed `letter-spacing: 0px` (preserving cursive ligatures) and `IBM Plex Sans Arabic` fallback inside `.tabular-nums-mono`, and isolate technical receipts (`C / C++`, `3.78/4`, `01 / 03`, `⌘K`, metrics, year ranges) with `dir="ltr"`.
- [x] **AC-14 (Zero-JS Switcher, Arabic-Normalized `⌘K` Search & Localized Interactivity):** Given any page in EN, ID, or AR (including `/404` falling back to `/`, `/id`, `/ar`), when clicking the header `EN | ID | AR` switcher or executing one of the 2 locale-switch commands in `Ctrl/Cmd+K` (`20` commands total across the 5 canonical groups), then navigation lands on the exact corresponding page in the target locale; `command-search.ts` normalizes Arabic diacritics/hamza/ta-marbuta/alef-maqsura and matches localized group labels; category filtering (`CLS === 0`), RTL lightbox zoom (with mirrored ArrowLeft/ArrowRight), theme toggle (localized toast), and bot-safe email copy toast all function cleanly in ID and AR while keeping total site-wide client JS `< 10 KiB` gzipped.
- [x] **AC-15 (Reciprocal `hreflang` SEO & 21-URL Multilingual Sitemap):** Given all `21` indexable HTML pages and `dist/sitemap.xml`, then every page emits a self-referencing canonical `<link>`, all 4 reciprocal `<link rel="alternate" hreflang="en|id|ar|x-default">` tags (omitted on `noindex` `/404`), `og:locale` (`en_US`/`id_ID`/`ar_SA`) + two `og:locale:alternate` tags, canonical EN `og:image`, and clean JSON-LD (`Person` on Home + `CreativeWork` with `inLanguage` on Case Studies, zero raw email/phone); `sitemap.xml` lists all 21 HTML URLs with `xmlns:xhtml` alternates.
- [x] **AC-16 (RTL Accessibility, 200% Reflow & Lighthouse 95–100):** Given `/id`, `/ar`, and localized case studies in both Dark and Light modes across `360px`, `768px`, `1280px`, `1440px`, and `375px` at `200%` OS font scaling (`32px` root), then Playwright records `0` `@axe-core/playwright` critical/serious issues, `0` console errors/warnings/CSP/3P/cookie violations, `0px` horizontal overflow, `>= 24×24px` desktop target floor & `>= 44px` mobile hit height across visible interactive controls, and `npm run audit:lighthouse` passes `95–100` across all 4 categories with exact `CLS = 0.000` on all 7 EN routes + `/id`, `/ar`, `/id/projects/slinga-flood-ews`, and `/ar/projects/slinga-flood-ews` (`22` Mobile + Desktop audits).

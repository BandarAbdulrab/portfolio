# Specification (`SPEC.md`) — `bandarabdulrab.dev` v2 Rebuild

- **Status:** Approved
- **Scale Tier:** Tier 2.5 (Maximum Craft Static Engineering Portfolio)
- **Branch:** `v2-rebuild` (Clean greenfield rebuild; `main` untouched)
- **Last Verified Commit:** `da52a11` (pre-rebuild baseline on `main`)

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

### V2 Expected Extensions (Do NOT Build in V1; Preserve Clean Boundaries)
- **Engineering Writing (`/writing`):** Markdown/MDX technical articles powered by Astro 7's Rust Sätteri pipeline.
- **Trilingual Support (EN / ID / Arabic `LTR` + `RTL`):** Enforced from day 1 via CSS Logical Properties (`margin-inline`, `padding-inline`, `border-inline-start`, `text-align: start`) and a centralized typed UI dictionary (`src/domain/i18n/en.ts`) + optional `locale` field in content schemas.
- **Sub-5-Minute System Additions:** Adding a 7th flagship project, lab, or benchmark row requires editing only declarative typed content files—zero layout rewrites.

### Explicit Non-Goals & Strict Content Guardrails (DO NOT BUILD / DO NOT INCLUDE)
- **No backend server, database, auth, CMS admin, server-side contact form, or payment stack.**
- **No analytics, tracking cookies, third-party font CDNs, or external runtime scripts.**
- **No Rumahweb DNS or Vercel domain configuration edits** (`bandarabdulrab.dev` apex and `www` 308 redirect remain untouched).
- **No code reuse from `main`.**
- **Strict Content Exclusions (verified by automated content-guardrail unit tests):**
  - NEVER include: Academy football experience, Middle School, High School Class Leader / Broadcasting, Hour of Code, or 2020 IFERP webinars.
  - NEVER list unread books (*The Plant Was Never the Problem* is excluded; include only *Code* 2nd Ed. by Charles Petzold and *Ultralearning* by Scott H. Young).
  - NEVER overclaim publication for Slinga Flood EWS: always label the 6-page IMRaD PDF honestly as an **unpublished coursework technical manuscript**.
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

*(Additionally, `dist/` emits per-project `1200×630` PNGs at `/og/<slug>.png`, `/robots.txt`, and `/sitemap.xml`. All canonical routes enforce `trailingSlash: 'never'` in `astro.config.mjs` and `"cleanUrls": true, "trailingSlash": false` in `vercel.json` so every path responds `200 OK` without `308` slash redirects.)*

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

- [ ] **AC-1 (Route Preservation):** Given a production build in `dist/`, when inspecting all 10 contracted URLs (`/`, 6 `/projects/<slug>`, 2 `/docs/*.pdf`, `/og-card.png`), then every path exists, resolves `200 OK`, and matches expected MIME/byte invariants.
- [ ] **AC-2 (Content Fidelity & Guardrails):** Given the validated content collections, when unit tests run, then all 6 flagship systems, 5 supporting labs, 5 benchmark rows, education/credentials, and 3 trajectory milestones are present, zero banned items/dead URLs appear anywhere in `dist/`, and Slinga's manuscript is explicitly labeled as an unpublished coursework technical manuscript.
- [ ] **AC-3 (Bot-Safe Contact):** Given any rendered HTML/JSON/JS file in `dist/`, when scanned for the raw email address regex (case-insensitive), then zero raw matches exist (numeric XOR/offset encoding prevents Vite/Rolldown constant-folding); when a user clicks "Copy Email" or "Compose Email" in Playwright, then click-time assembly produces the valid email/mailto payload and triggers an accessible `aria-live="polite"` copy toast without spawning an OS mail client.
- [ ] **AC-4 (Zero-FOUC Theme & Contrast):** Given a user with `localStorage.theme = 'light'`, `'dark'`, or OS `prefers-color-scheme`, when any page loads, then a synchronous `<script src="/theme-init.js">` (no `async`/`defer`/`module`) sets `<html data-theme="dark|light">` before first paint (`localStorage.theme` → `prefers-color-scheme: light` → `'dark'` default), and both Dark and Light modes pass WCAG AA (`@axe-core/playwright` = 0 critical/serious issues).
- [ ] **AC-5 (Systems Category Filter):** Given the Home page Systems Index with canonical categories (`All`, `Full-Stack Web & Security`, `Native Android (Kotlin)`, `Cloud & DevOps`, `IoT, Edge & Machine Learning`, `Flutter, Firebase & UI/UX`, `Game Engineering (Godot 4)`), when the user selects a category, then only matching flagship systems remain visible, the live count text updates, and Playwright's `PerformanceObserver` records `layout-shift` sum `=== 0`.
- [ ] **AC-6 (Accessible Lightbox Zoom):** Given a flagship case study visual or bespoke architecture diagram, when clicked or activated via keyboard, then a native `<dialog>` lightbox opens with high-res preview, caption, `Esc` close, and focus restoration to the triggering button.
- [ ] **AC-7 (Keyboard Command Palette `Ctrl/Cmd + K`):** Given any page on the site, when the user presses `Ctrl+K` / `Cmd+K` or clicks the header `Search` button, then a native `<dialog>` Command Palette opens, filters actions/projects in real time, supports `↑`/`↓`/`Enter`/`Esc`, shows a helpful empty state for unmatched queries, and executes navigation, email copy, or theme toggle cleanly.
- [ ] **AC-8 (Deterministic Raster 1200×630 OG PNGs):** Given `npm run build`, when Satori + Resvg run, then `dist/og-card.png` and `dist/og/<slug>.png` (all 6 slugs) are valid `1200×630` PNGs referenced by absolute canonical `https://bandarabdulrab.dev/...` `og:image` tags on their corresponding pages.
- [ ] **AC-9 (Strict CSP Option A & Zero Third-Party Requests):** Given a page served with the headers declared in `vercel.json`, when loaded in Playwright across all routes, then `0` console errors, `0` CSP violations, `0` external third-party HTTP requests, and `0` cookies are recorded.
- [ ] **AC-10 (Responsive & Performance Craft):** Given viewports at `360px`, `768px`, `1280px`, and `1440px`, when rendered in Playwright and audited by Lighthouse, then `document.documentElement.scrollWidth <= window.innerWidth` (`0px` overflow), total client JS `< 10 KiB` gzipped, and Lighthouse scores `95–100` across all 4 categories.

# ADR-0002: Trilingual EN / ID / AR Static Localization, Overlay Content Architecture & Conditional Self-Hosted Arabic Typography

- **Status:** `accepted`
- **Date:** `2026-12-30`
- **Deciders:** Bandar Abdulrab
- **Builds Upon:** [ADR-0001](./0001-stack-and-architecture.md) *(unchanged; remains accepted)*

> **Immutability Rule (MADR 4.0):** Once `accepted`, NEVER edit this decision. If circumstances change later, create a new ADR and mark this one `superseded by ADR-XXXX`.

## Context and Problem Statement
V1 of `bandarabdulrab.dev` shipped live on `main @ cbc9567` with 10 preserved English canonical URLs, strict CSP Option A (`default-src 'self'`, zero `'unsafe-inline'`), 100% CSS Logical Properties, `< 10 KiB` gzipped client JS (`5.63 KiB`), and `99–100` Lighthouse (`CLS = 0.000`).

To serve two primary hiring audiences directly in their native languages — software engineering internship (*KP/Magang*) leads in **Indonesia** (`id`) and full-time engineering managers in **Jeddah, Saudi Arabia** (`ar`, `dir="rtl"`) — V2 adds full trilingual localization across UI chrome, Home dossier, `Ctrl/Cmd+K` Command Palette, and all 6 flagship case studies without breaking any V1 route, security, or performance invariant. `/writing` is explicitly deferred to V3 until 1–2 real technical articles are ready.

## Decision Drivers
- **100% V1 Route Preservation:** All 10 published English URLs (`/`, 6 `/projects/<slug>`, 2 `/docs/*.pdf`, `/og-card.png`) MUST stay `200 OK` with zero locale redirects.
- **Zero Structural Drift:** Outbound URLs, image pixel dimensions, `contactCipher` arrays, slugs, and stack tags must never diverge across locales.
- **Strict CSP Option A & Zero Third-Party Requests:** Self-hosted Arabic WOFF2 fonts only (`font-src 'self'`, `style-src 'self'`, `font-display: optional`), with zero extra CSS or font bytes downloaded on English (`/`) or Indonesian (`/id/*`) routes.
- **Authentic Arabic RTL Craft:** Connected Arabic typography (`IBM Plex Sans Arabic`) without broken cursive ligatures (`letter-spacing: 0` on Arabic text), explicit `dir="ltr"` bidi isolation on technical receipts/metrics, and directional arrow mirroring.
- **Zero/Near-Zero Client JS Growth:** Language switching via pure semantic `<a href hreflang>` links (`0 B` JS) and canonical `ProjectCategory` keys for client-side filtering (`0 B` extra JS), preserving `< 10 KiB` total gzipped client JS.

## Considered Options
1. **Option A (`Chosen`): Prefixed Static Locale Routes (`/id`, `/ar`, `/id/projects/<slug>`, `/ar/projects/<slug>`) + Canonical Structural Core with Strict Zod 4 Locale Overlays (`src/content/i18n/{id,ar}/`) + Conditional `@fontsource/ibm-plex-sans-arabic` (`OFL-1.1`) + Shared EN Canonical `1200×630` OG PNGs.**
2. **Option B:** Full 3× duplicated content trees (`src/content/{en,id,ar}/...`) with localized Satori Arabic OG PNGs and `Accept-Language` middleware redirects on `/`.
3. **Option C:** Inline `{ en, id, ar }` translation maps inside every existing JSON file + global loading of `IBM Plex Sans Arabic` in `src/styles/fonts.css` for all routes.
4. **Option D:** Client-side runtime i18n JSON fetching (`fetch('/i18n/ar.json')`) with dynamic `document.documentElement.dir = 'rtl'` switching on `/`.

## Decision Outcome
**Chosen Option:** **Option A**, because:
- **Zero-redirect prefixed static routes** keep all 10 published English URLs `200 OK`, give search engines and recruiters clean shareable `/id` and `/ar` URLs with reciprocal `hreflang` (`en`, `id`, `ar`, `x-default`) and `sitemap.xml` `xhtml:link` entries, and require `0 B` of client JS to switch languages.
- **Canonical Structural Core + Strict Zod 4 Locale Overlays** keeps all 15 existing V1 JSON files intact as the single source of truth for non-linguistic invariants (slugs, `order`, `contactCipher`, `https://` URLs, `width`/`height` dimensions, `ogImagePath`, stack names), while a pure build-time merger (`src/domain/i18n/localize.ts`) mechanically enforces 100% key and index completeness for `id` and `ar` at Vitest and build time.
- **Conditional `ArabicFontsHead.astro` via `<slot name="head" />` + `src/styles/arabic-fonts.css`:** `BaseLayout.astro` NEVER statically imports `ArabicFontsHead.astro` (avoiding Astro 7 / Vite 8 static CSS hoisting into `/` and `/id/*`). Only `src/pages/ar/index.astro` and `src/pages/ar/projects/[slug].astro` mount `<ArabicFontsHead slot="head" />`, and `BaseLayout.astro` emits `Instrument Serif` / `Plus Jakarta Sans` `<link rel="preload">` ONLY when `copy.locale !== 'ar'` (preventing unused-preload browser warnings). Unlayered `arabic-fonts.css` zeroes Tailwind `--tracking-*` variables on `:root[lang="ar"]` to protect cursive ligatures, appends `"IBM Plex Sans Arabic"` to `--font-mono` so Arabic text inside `.tabular-nums-mono` stays crisp, and keeps `"Plus Jakarta Sans"` in the Latin fallback chain for proper nouns.
- **Reusing canonical EN `1200×630` OG PNGs** (`/og-card.png`, `/og/<slug>.png`) avoids Satori bidirectional Arabic shaping bugs, keeps builds sub-3s, and avoids committing large Arabic `.woff` v1 binaries to Git.

### Consequences
- **Good:** Zero breaking changes to V1 URLs or existing content JSONs; impossible for localized pages to drift on URLs, cipher payloads, or image dimensions; `0 B` extra font payload on EN/ID routes; pure URL navigation works even with JS disabled; total client JS stays `~5.7 KiB` gzipped (`> 4 KiB` headroom).
- **Bad / Trade-offs:** Adding a 7th flagship system now requires authoring 1 canonical JSON + 2 text-only overlay JSONs (`id` and `ar`), though Zod 4 immediately pinpoints any missing field. Localized `/id` and `/ar` social shares display English technical receipt OG cards (with localized `og:title`, `og:description`, and `og:locale`).
- **Neutral:** Deferring `/writing` to V3 keeps V2 tightly scoped and lets V3 reuse the exact same `locale` routing and `BaseLayout` architecture when real engineering articles are ready.

## Confirmation (How Enforced)
1. `tests/unit/i18n-contract.test.ts` proves 100% overlay completeness, exact array-length parity (`architecturePoints`, `honestyNotes`, `metrics`, `visuals`, `links`), exact optional-field presence/absence parity (`thumbnailAlt`, `detail`, `details`, `context`), narrative non-verbatim-English + Arabic Unicode (`[\u0600-\u06FF]`) checks, `(EN)` PDF label enforcement across all 5 UI placements, and Slinga unpublished coursework manuscript honesty + banned-topic guardrails across all 3 locales.
2. `tests/unit/dist-contract.test.ts` asserts all 10 preserved EN routes + all 14 new localized HTML routes + 6 OG PNGs + `robots.txt` + `sitemap.xml` (`32` HTTP 200 routes; `21` indexable HTML pages), reciprocal `hreflang` tags on all 21 indexable pages (and omitted on `/404`), `/` and `/id` contain zero `ibm-plex-sans-arabic` references while `/ar` loads `arabic-fonts` cleanly without Latin display preloads, and zero raw email or physical directional CSS leaks anywhere in `dist/`.
3. `tests/e2e/i18n-rtl.spec.ts`, `tests/e2e/security-and-routes.spec.ts`, and `npm run audit:lighthouse` enforce `dir="rtl"`, `letter-spacing: 0px` on Arabic text, `0` `@axe-core/playwright` violations in Dark & Light modes, `0px` overflow at `360px–1440px` and `375px` `200%` font scaling, `>= 24×24px` desktop target floor & `>= 44px` mobile hit height, `0` console warnings/errors or CSP violations, `< 10 KiB` total gzipped JS, and Lighthouse `95–100` (`CLS = 0.000`).

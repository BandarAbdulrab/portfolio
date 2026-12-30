# Decision Log (`DECISION_LOG.md`)

> Append-only tactical & architectural decision memory. **Always record explicitly REJECTED alternatives** so future sessions and teammates never waste time re-proposing dead ends.

---

### `[2026-12-29]` DL-001: Astro 7.5 + Strict TypeScript + Tailwind CSS v4 + Pure Static CSP Option A
- **Context / Trigger:** Greenfield v2 rebuild of `bandarabdulrab.dev` on `v2-rebuild` targeting Tier 2.5 craft (`95–100` Lighthouse, `< 10 KiB` client JS, strict CSP, deterministic `1200×630` PNG OG cards, and zero vendor lock-in).
- **Decision:** Lock **Astro 7 (`^7.5.x`, pure `output: 'static'`)**, **Strict TypeScript (`astro/tsconfigs/strictest`)**, **Tailwind CSS v4 (`^4.2.2+` via `@tailwindcss/vite`)**, **Pure Static `vercel.json` HTTP Security Headers (CSP Option A)** with an external synchronous `/theme-init.js` zero-FOUC loader, **Native `<dialog>` Vanilla TS** for Lightbox and `Ctrl/Cmd+K` Command Palette, and **Satori + `@resvg/resvg-js`** build-time raster OG PNG generation.
- **Rejected Alternatives:**
  - *Astro 5 / Astro 6:* Superseded by mature Astro 7.5.x (released June 2026; Rust `.astro` compiler, Vite 8 + Rolldown, Rust Sätteri Markdown, Node 24 compatible).
  - *CSP Option B (`security.csp` + `@astrojs/vercel` `staticHeaders: true`):* Rejected to avoid Vercel build-adapter coupling when pure static `vercel.json` + `/theme-init.js` already achieves zero `'unsafe-inline'` in `script-src`.
  - *Next.js 15 static export:* Rejected due to ~85–100 KiB React hydration payload violating our `< 10 KiB` JS budget.
  - *Client-side React/Vue islands for Command Palette:* Rejected because native `<dialog>` + Vanilla TS delivers better accessibility and ~10× smaller bundle size.
  - *Third-party analytics (Umami/Vercel Analytics):* Rejected to keep `default-src 'self'` with zero external requests and zero cookies.
- **Invariants Created:**
  - Zero `'unsafe-inline'` in `script-src`; `/theme-init.js` stays external.
  - `src/domain/*` must never import `astro:*` or DOM globals so Vitest stays pure and instant.
  - All layout CSS must use CSS Logical Properties (`inline`/`block`) for V2 Arabic RTL readiness.
- **Links:** [ADR-0001](./adr/0001-stack-and-architecture.md)

---

### `[2026-12-29]` DL-002: External `@fontsource/*` CSS, `<script is:inline src="/theme-init.js">`, and Disabled Astro Telemetry
- **Context / Trigger:** Iteration 0 (`T0-skeleton`, `0c0545b`) empirical verification of strict CSP Option A (`style-src 'self'`, `script-src 'self'`, `font-src 'self'`) on Astro 7.5.4 + Vite 8.4.6 + Biome 2.6.12.
- **Decision:**
  1. Load self-hosted Latin WOFF2 fonts via `@fontsource/instrument-serif`, `@fontsource/plus-jakarta-sans`, and `@fontsource/jetbrains-mono` imported in external `src/styles/fonts.css` (compiled into `/_astro/*.css` with `build.inlineStylesheets: 'never'`).
  2. Reference the synchronous pre-paint theme script in `src/layouts/BaseLayout.astro` via `<script is:inline src="/theme-init.js"></script>` so Astro 7.5 leaves the external `public/` script unbundled and render-blocking without inline code.
  3. Set `ASTRO_TELEMETRY_DISABLED=1` in `scripts/agent/verify.ps1`, `scripts/agent/verify.sh`, and `.github/workflows/ci.yml`, and scope `biome.json` away from Markdown docs with `.astro` template-variable overrides.
- **Rejected Alternatives:**
  - *Astro `<Font />` component:* Injects inline `<style>` `@font-face` blocks that violate `style-src 'self'` without `'unsafe-inline'` or build-coupled CSP hashes.
  - *Unmarked `<script src="/theme-init.js">` in Astro 7.5:* Rejected by Astro 7.5's Vite plugin (requires `is:inline` for `public/` scripts to avoid bundling as deferred ES module).
  - *`!important` inside `@media (prefers-reduced-motion: reduce)`:* Unnecessary under Tailwind v4 cascade layers—unlayered rules already beat `@layer utilities` with zero Biome warnings.
- **Invariants Created:**
  - Zero inline `<style>` tags or `style="..."` attributes in built HTML (`tests/e2e/smoke.spec.ts` asserts both `=== 0`).
  - `ASTRO_TELEMETRY_DISABLED=1` keeps local/CI builds privacy-clean and prevents `@astrojs/telemetry` from writing `%APPDATA%\astro\Config`.
- **Links:** `astro.config.mjs`, `src/styles/fonts.css`, `src/layouts/BaseLayout.astro`, `vercel.json`

---

### `[2026-12-29]` DL-003: Pure `zod/v4` Domain Schemas, SHA-256 Verified XOR+Offset Contact Cipher & Array/Glob Content Loaders
- **Context / Trigger:** Slice 1 (`T1-domain-content`, `95c7f58`) implementing the framework-agnostic Hexagonal domain core and Astro 7.5 Content Layer collections.
- **Decision:**
  1. Import `zod/v4` directly inside `src/domain/schemas.ts` (using Zod 4 native `z.url({ protocol: /^https$/ })` and `.strict()` schemas) and pass those schemas straight into `src/content.config.ts` (`glob` for 6 per-slug flagship JSONs under `src/content/projects/`, `file` for 9 `{ id }`-array JSON collections under `src/content/`).
  2. Encode the contact email via numeric XOR + offset char-code arrays (`contact-cipher.ts`) in `src/content/profile.json`, and verify exact correctness in `tests/unit/contact-cipher.test.ts` by comparing `SHA-256(decodeEmail(profile.contactCipher))` against the expected digest (plus 100-case deterministic property fuzzing).
  3. Normalize command palette queries using Unicode-aware `/[^\p{L}\p{N}+]+/gu` so `C++`, Arabic, and Indonesian tokens work cleanly without mangling.
- **Rejected Alternatives:**
  - *Importing `astro/zod` inside `src/domain/schemas.ts`:* Violates Hexagonal purity and couples unit tests to Astro runtime exports, even though `astro/zod` re-exports the exact same `zod/v4` package (`4.6.7`).
  - *Splitting email strings into `'user' + '@' + 'domain'` literals:* Vite 8 / Rolldown constant-folds static concatenations back into raw strings in `dist/`, and keeping the target address in tests leaks it into source files.
  - *Zod 3 chained `z.string().url()`:* Deprecated in Zod 4 (`ts(6385)` hint under `astro check`).
- **Invariants Created:**
  - `src/domain/**` has zero `astro:*`/`astro/` imports and zero DOM globals (mechanically enforced in `tests/unit/content-guardrails.test.ts`).
  - Zero raw email literals anywhere in `src/` or `tests/`, verified mechanically alongside banned topics, dead `kedaiparadise.my.id`, private phones, OS paths, and Slinga unpublished coursework manuscript honesty.
- **Links:** `src/domain/schemas.ts`, `src/domain/contact-cipher.ts`, `src/domain/content-guardrails.ts`, `src/content.config.ts`

---

### `[2026-12-29]` DL-004: Pre-Optimized EXIF-Stripped Static WebPs, Pure RIFF/WebP Verification & Pure Presentation-Attribute Editorial SVGs
- **Context / Trigger:** Slice 2 (`T2-media-assets`, `00c48ad`) ingesting Resume/CV PDFs, 12 verified source images, and 2 bespoke architecture/UX SVG plates under strict CSP Option A and `CLS = 0.000`.
- **Decision:**
  1. Pre-optimize all 12 source images once via `sharp` (`.rotate()` to bake EXIF orientation → `.resize({ withoutEnlargement: true })` → `.webp({ effort: 6 })` without `.withMetadata()`, stripping all EXIF/XMP) into `public/images/*.webp` (`6.9–132.0 KiB`, ~`903 KiB` total).
  2. Extend `ProfileSchema` (`portraitWidth`/`portraitHeight`) and `SupportingLabSchema` (`thumbnailWidth`/`thumbnailHeight` + `.superRefine()` coupling) in `src/domain/schemas.ts` so every `<img>` rendered in Slices 3–4 pulls exact measured dimensions from `src/content/**` with zero hardcoded magic numbers.
  3. Author `public/images/mediaverse-architecture.svg` and `public/images/k24klik-system-plate.svg` (`1200×720`) strictly with SVG presentation attributes (`fill`, `stroke`, `font-family`, etc.) — zero `style="..."`, zero `<style>`, zero `<script>`, zero external URLs — and verify both PDFs, all 12 WebPs (via pure RIFF/VP8/VP8L/VP8X header parsing), and both SVGs in `tests/unit/assets-contract.test.ts`.
- **Rejected Alternatives:**
  - *Committing raw multi-MB JPEGs/PNGs under `src/assets/` for Astro `<Image />` re-encoding every build:* Bloats Git history, risks leaking smartphone EXIF/GPS metadata, and slows CI builds unnecessarily when static WebPs already hit `6.9–132 KiB`.
  - *Using `<style>` blocks or inline `style="..."` inside bespoke SVGs:* Violates CSP Option A (`style-src 'self'`, zero `'unsafe-inline'`).
  - *Hardcoding `portrait.webp` and lab thumbnail dimensions inside Slice 3 `.astro` components:* Creates dimension drift risk and CLS regressions if an image is updated later.
- **Invariants Created:**
  - `1:1` bijection between `/images/*` paths referenced in `src/content/**` and files in `public/images/` (zero dead links, zero orphan files).
  - Every WebP has valid `RIFF....WEBP` bytes, zero `EXIF`/`XMP ` chunks, `<= 500 KiB` cap, and exact `width`/`height` parity with `src/content/**`.
  - Both bespoke SVGs have `<title>...</title>`, `role="img"`, exact `viewBox`/`width`/`height` parity, and zero inline styles/scripts/external refs.
- **Links:** `src/domain/schemas.ts`, `tests/unit/assets-contract.test.ts`, `public/images/mediaverse-architecture.svg`, `public/images/k24klik-system-plate.svg`

---

### `[2026-12-29]` DL-005: `vite.build.assetsInlineLimit: 0`, Cancelable `portfolio:mailto` Event & Single-Table Responsive Benchmarks
- **Context / Trigger:** Slice 3 (`T3-home-editorial`, `0398e82`) building the Royal Violet Swiss Editorial Home page (`/`) with 3 small client ES modules (`theme-toggle.ts`, `systems-filter.ts`, `bot-safe-contact.ts`) under strict CSP Option A (`script-src 'self'`, zero `'unsafe-inline'`).
- **Decision:**
  1. Set `vite: { build: { assetsInlineLimit: 0 } }` in `astro.config.mjs` so Astro 7's `plugin-scripts.js` emits every hoisted `<script>` chunk (`< 4 KiB`) as an external `/_astro/*.js` ES module rather than inlining `<script type="module">...</script>` into HTML.
  2. Pass the numeric contact cipher exclusively via `data-cipher-*` attributes on `BotSafeContact.astro`, decode on click only inside `src/scripts/bot-safe-contact.ts`, dispatch a cancelable `portfolio:mailto` `CustomEvent` before calling `window.location.assign(href)`, and debounce the single `aria-live="polite"` copy toast.
  3. Render `BenchmarksLedger.astro` as a single semantic `<table>` (`thead.sr-only md:not-sr-only`, `tr.grid md:table-row`) instead of duplicating DOM markup for mobile cards, and mechanically enforce zero physical directional CSS/Tailwind utilities (`ml-*`, `pr-*`, `border-l`, `text-left`, etc.) across `src/` via `tests/unit/logical-css.test.ts`.
- **Rejected Alternatives:**
  - *Allowing Astro 7 default script inlining + CSP SHA-256 hashes:* Couples static `vercel.json` headers to per-build script hashes and broke `script-src 'self'` immediately during Slice 3 E2E verification (`3` `script-src-elem: inline` violations).
  - *Rendering an inline `mailto:` href or duplicating desktop table + mobile card DOM trees:* Leaked `mailto:` into static HTML or doubled screen-reader/DOM surface area.
  - *Nested `<div><div><dt>...</dt></div></div>` inside `<dl>` or overriding visible `<kbd>` text via mismatched `aria-label`:* Flagged immediately as serious WCAG violations (`definition-list`, `dlitem`, `label-content-name-mismatch`) by `@axe-core/playwright`.
- **Invariants Created:**
  - `vite.build.assetsInlineLimit: 0` MUST remain set in `astro.config.mjs` so future client scripts (Slice 4 lightbox, Slice 5 command palette) stay externalized under `script-src 'self'`.
  - Zero physical CSS/Tailwind directional utilities, zero `<style>` tags, zero `style=` attributes, and zero raw email literals in `src/styles`, `src/layouts`, `src/components`, `src/pages`, and `src/scripts` (`tests/unit/logical-css.test.ts`).
- **Links:** `astro.config.mjs`, `src/scripts/bot-safe-contact.ts`, `src/components/BenchmarksLedger.astro`, `tests/unit/logical-css.test.ts`, `tests/e2e/home.spec.ts`

---

### `[2026-12-29]` DL-006: Native `<dialog>` Inner Flex Wrapper, Pre-Seeded Visual Slot & Matted `object-contain` Case Study Plates
- **Context / Trigger:** Slice 4 (`T4-case-studies`, `e674e52`) implementing all 6 static `/projects/<slug>` case studies and a CSP-safe image/diagram zoom lightbox (`794 B` gzipped).
- **Decision:**
  1. Keep `<dialog data-lightbox-dialog>` at default UA display (`dialog:not([open]) { display: none }`) with `p-0` on the outer shell and place `flex flex-col` on a child container, so closed dialogs never leak on paint while backdrop clicks cleanly resolve as `event.target === dialog`.
  2. Pre-seed `<img data-lightbox-image>` from `visuals[0]` (guaranteed non-empty by `FlagshipProjectSchema`) and update only DOM attributes/text inside `src/scripts/lightbox.ts` (zero `.style` writes), restoring focus to the triggering `<button>` via the native `'close'` event.
  3. Render `VisualGallery.astro` plates inside a matted `object-contain` Swiss gallery frame (preserving `object-cover` only on compact Home cards in `SystemsIndex.astro`) so wide engineering schematics (e.g. Slinga rig blueprint) and portrait hardware photos never crop in case-study previews.
- **Rejected Alternatives:**
  - *Applying Tailwind `flex` directly on `<dialog>`:* Overrides UA `dialog:not([open]) { display: none }`, causing closed dialogs to render visibly on initial paint.
  - *Empty `<img src="">` placeholder inside closed `<dialog>`:* Triggers redundant invalid image requests or broken-image attributes before first open.
  - *Third-party JS lightbox / focus-trap library (~15–30 KiB):* Bloats the `< 10 KiB` total JS budget and often mutates inline `style="..."` attributes violating CSP Option A.
- **Invariants Created:**
  - All 6 canonical `/projects/<slug>` routes statically emit `200 OK` with sequential prev/next dossier pagination and `0` inline `<style>`/`style=` attributes even while `<dialog>` is open.
  - Total site-wide gzipped client JS sits at `3.36 KiB` across 5 files (leaving `> 6.6 KiB` headroom for Slice 5 `Ctrl/Cmd+K` Command Palette).
- **Links:** `src/pages/projects/[slug].astro`, `src/components/VisualGallery.astro`, `src/components/LightboxDialog.astro`, `src/scripts/lightbox.ts`, `tests/e2e/case-studies.spec.ts`

---

### `[2026-12-29]` DL-007: SSR `<li role="option">` Command Palette, Scrollable Listbox `tabindex="0"` & `Enter` Focus-Restoration Click Guard
- **Context / Trigger:** Slice 5 (`T5-command-palette`, `e2ce4d9`) implementing the global native `<dialog>` Keyboard Command Palette (`Ctrl/Cmd+K` and header Search button) across all routes (`/`, 6 `/projects/<slug>`, `/404`) under strict CSP Option A and WCAG AA.
- **Decision:**
  1. Render all 18 deterministic `CommandItem` entries (built via pure `src/domain/command-index.ts`) directly as SSR `<li role="option" data-cmd-*>` nodes inside `src/components/CommandPalette.astro` mounted in `BaseLayout.astro`, passing `profile.contactCipher` via `data-cipher-*` attributes so bot-safe `Copy Email` works on every route (not only `/` where `BotSafeContact.astro` mounts).
  2. Put `overflow-y-auto` and `tabindex="0"` directly on `<ul role="listbox">` (instead of an unfocusable wrapper `<div>`) so keyboard/Safari users can scroll the list region (`scrollable-region-focusable` WCAG 2.1.1 compliance) while keeping combobox focus + `aria-activedescendant` on `<input>`.
  3. Guard `[data-command-palette-trigger]` clicks against Chromium `<dialog>` synchronous focus-restoration click leaks when executing an action via `Enter` (`if (event.detail === 0 && Date.now() - lastKeyboardCloseAt < 250) return;`), while keeping `dialog.close()` synchronous and real mouse clicks (`event.detail >= 1`) immediate.
- **Rejected Alternatives:**
  - *Embedding a `<script type="application/json">` command payload + `innerHTML` client rendering:* Introduces inline `<script>` tags in HTML and runtime DOM templating bloat under strict CSP Option A.
  - *Dispatching `portfolio:copy-email` to `BotSafeContact.astro`:* Fails silently on `/projects/<slug>` and `/404` where `BotSafeContact.astro` is not mounted.
  - *Nesting `<button>` or `<a>` inside `<li role="option">`:* Triggers serious ARIA `nested-interactive` violations in `@axe-core/playwright`.
  - *Deferring `dialog.close()` via `setTimeout` on `Enter`:* Introduces async timing races for screen readers and automated E2E assertions compared to filtering leaked `event.detail === 0` synthetic clicks.
- **Invariants Created:**
  - `src/domain/command-index.ts` remains 100% pure (zero `astro:*`/DOM imports, zero raw email literals).
  - Total site-wide gzipped client JS sits at `5.86 KiB` across 7 files (`command-palette.ts` + `command-search.ts` = `2.39 KiB` gz), keeping `> 4.1 KiB` headroom under the `< 10 KiB` budget.
- **Links:** `src/domain/command-index.ts`, `src/components/CommandPalette.astro`, `src/scripts/command-palette.ts`, `src/components/Header.astro`, `src/layouts/BaseLayout.astro`, `tests/unit/command-index.test.ts`, `tests/e2e/command-palette.spec.ts`

---

### `[2026-12-29]` DL-008: Repo-Local Latin WOFF v1 Satori Buffers, Pure `og-template.ts` & CSP-Safe `application/ld+json`
- **Context / Trigger:** Slice 6 (`T6-og-seo`, `78fdb73`) building deterministic `1200×630` raster PNG OG cards, per-page SEO metadata, XML sitemap, and `tests/unit/dist-contract.test.ts` under strict CSP Option A and zero third-party network calls.
- **Decision:**
  1. Stage 5 verified Latin `.woff` (v1) font buffers (`105.8 KiB` total) copied from `@fontsource/*` directly in `src/assets/fonts/` and read them via `path.resolve(process.cwd(), 'src/assets/fonts')` in build-time endpoints (`src/pages/og-card.png.ts` and `src/pages/og/[slug].png.ts` using `satori@0.67.2` + `@resvg/resvg-js@2.6.2`).
  2. Keep `src/domain/og-template.ts` 100% pure (zero `astro:*`, DOM, or `node:fs` imports), using `formatFooterStack()` greedy width capping (`54` chars) + `flexShrink: 0` on canonical URLs so every card renders single-line Swiss editorial receipts and footers without wrapping or glyph tofu.
  3. Emit `<script is:inline type="application/ld+json">` inside `src/components/SeoHead.astro` (`Person` on `/`, `CreativeWork` with `Person` author on `/projects/<slug>`, omitted + `noindex, nofollow` on `/404`), escaping `<` to `\u003c` and excluding all `email`/`telephone`/`mailto:` fields.
  4. Generate `dist/sitemap.xml` via a 30-line static endpoint (`src/pages/sitemap.xml.ts`) driven by `FLAGSHIP_SLUGS` + `canonicalUrl()`.
- **Rejected Alternatives:**
  - *Passing `.woff2` files or reading deep `node_modules/@fontsource/*` paths via `import.meta.url`:* `satori`/`opentype.js` fails on `.woff2`, and `import.meta.url` breaks when Vite bundles Astro prerender chunks under `dist/`.
  - *Runtime `@vercel/og` serverless functions:* Introduces cold starts, runtime compute, and Vercel adapter lock-in for 7 static pages.
  - *`@astrojs/sitemap` integration:* Adds an unnecessary dependency and extra trailing-slash configuration surface compared to a 30-line `route-contract.ts`-backed endpoint.
- **Invariants Created:**
  - `tests/unit/dist-contract.test.ts` mechanically enforces all 10 preserved routes + 6 `/og/<slug>.png` + `/robots.txt` + `/sitemap.xml`, PNG 8-byte magic + exact `1200×630` IHDR + unique SHA-256 digests across all 7 cards, canonical/OG/Twitter/JSON-LD tags, zero inline `<style>`/`style=`, and a dist-wide zero raw email + guardrail scan across every emitted text artifact.
  - Empirically confirmed via Playwright (`16/16` pass): `<script type="application/ld+json">` produces `0` CSP violations under `script-src 'self'`.
- **Links:** `src/domain/og-template.ts`, `src/pages/og-card.png.ts`, `src/pages/og/[slug].png.ts`, `src/pages/sitemap.xml.ts`, `public/robots.txt`, `src/components/SeoHead.astro`, `tests/unit/dist-contract.test.ts`

---

### `[2026-12-29]` DL-009: `font-display: optional` + WOFF2 Preloads (`CLS = 0.000`), `lg:` Header Nav, Scoped `svgo` Overrides & Playwright-CDP Lighthouse Gate
- **Context / Trigger:** Slice 7 (`T7-polish-audit`, `10dbddd`) enforcing `< 10 KiB` gzipped JS budget, Lighthouse `95–100` with exact `CLS = 0.000` across Mobile & Desktop, strict CSP/header proofs across all 18 contracted routes, `0` npm vulnerabilities, and Trivy CI enforcement (`exit-code: '1'`).
- **Decision:**
  1. Replace `@fontsource/*` default `font-display: swap` imports in `src/styles/fonts.css` with WOFF2-only `@font-face` rules using `font-display: optional`, add metric-adjusted local fallback faces (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`) in `src/styles/fonts.css` & `src/styles/global.css`, and emit `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the 3 primary above-the-fold WOFF2 faces in `src/layouts/BaseLayout.astro`.
  2. Shift the single-row desktop nav breakpoint in `src/components/Header.astro` from `md:` (`768px`) to `lg:` (`1024px`) so `768px` tablets use the compact two-row nav with `0px` horizontal overflow (fixing a `105px` overflow caught by `tests/e2e/security-and-routes.spec.ts`).
  3. Launch Playwright's bundled Chromium (`chromium.executablePath()`) directly on an ephemeral CDP port with a cleaned-up temp `--user-data-dir` inside `scripts/audit-lighthouse.mjs` (using `lighthouse@13.9.1` against `tests/e2e/static-server.mjs`), keeping Lighthouse as a dedicated `npm run audit:lighthouse` gate outside per-commit `verify.ps1`.
  4. Resolve all 5 transitive `npm audit` advisories (`css-what <=8.0.0`, `domutils <=4.0.2`, `css-select <=6.0.0` under `astro -> svgo`) via scoped `package.json` `overrides` (`css-select@^7.0.0`, `css-what@^8.1.0`, `domutils@^4.1.2`), verify `svgo.optimize()` + `npm audit` (`0 vulnerabilities`), and flip `.github/workflows/ci.yml` Trivy `exit-code: '1'`.
- **Rejected Alternatives:**
  - *Keeping `@fontsource/*` default `font-display: swap` without WOFF2 preloads:* Produced real Lighthouse CLS (`0.001–0.235`) when narrow `Instrument Serif` swapped over `Georgia` and collapsed case-study `<h1>` line wraps.
  - *Running `npm audit fix --force`:* Would downgrade `astro@7.5.4` to `astro@5.15.9`, breaking Astro 7.5 + Vite 8 + Zod 4 architecture.
  - *Using `chrome-launcher` / system Chrome or placing Lighthouse inside per-commit `verify.ps1`:* Breaks portability across Windows/CI runners and introduces CPU-jitter flakiness on per-commit runs.
- **Invariants Created:**
  - `scripts/check-budgets.mjs` runs automatically inside `verify.ps1` and `verify.sh`, failing non-zero if `dist/` has `0` JS files or `>= 10,240 B` (`10 KiB`) gzipped total (`5.86 KiB` / `5,996 B` actual).
  - `tests/e2e/security-and-routes.spec.ts` mechanically locks all 18 `200 OK` contracted routes + `404`/`405`/path-traversal guards + strict CSP Option A headers + `0` console errors/warnings/CSP violations/3P requests/cookies + `0px` overflow across `360px`/`768px`/`1280px`/`1440px`.
  - `npm run audit:lighthouse` enforces `>= 95` Perf/A11y/BP/SEO and exact `CLS = 0.000` across all 7 canonical HTML routes in both Mobile & Desktop (`14/14` verified: 13× `100/100/100/100` + 1× `99/100/100/100`).
- **Links:** `scripts/check-budgets.mjs`, `scripts/audit-lighthouse.mjs`, `tests/e2e/security-and-routes.spec.ts`, `src/styles/fonts.css`, `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `.github/workflows/ci.yml`, `README.md`

---

### `[2026-12-29]` DL-010: Clean-Slate Adversarial Review Fixes — SHA-Pinned CI + `trivy.yaml`, `source("../")` Tailwind Scope, Declarative `aria-pressed:*` & WHATWG `noopener` Popup Semantics
- **Context / Trigger:** Final Gate 1 clean-slate `adversarial-review` (`4b84cc3`) surfaced 1 CRITICAL, 5 HIGH, and 4 MEDIUM defects across CI supply-chain pinning, Command Palette popup navigation & symbol-only search, active filter-pill hover cascade, Tailwind v4 scanning `tests/`/`docs/`, phantom `zod`, `404.astro` spec drift, `--passWithNoTests`, DRY duplication, and Light-mode theme label flash.
- **Decision:**
  1. Pin every GitHub Action in `.github/workflows/ci.yml` to immutable 40-char commit SHAs (upgrading `aquasecurity/trivy-action` from affected `0.30.0` → `v0.36.0` `ed142fd...`) and add `trivy.yaml` ignoring build-time `LGPL-3.0-or-later` (`@img/sharp-*`, `0` bytes shipped to `dist/`) while keeping `GPL`/`AGPL` enforced at `HIGH`/`CRITICAL`.
  2. Scope Tailwind CSS v4 in `src/styles/global.css` via `@import "tailwindcss" source("../");` so `tests/` and `docs/` never leak physical directional rules (`ml-4`, `pr-2`, `border-l`, `text-left`, `float-right`) or Playwright locators into `dist/_astro/*.css` (`33,415 B` → `31,279 B`), and enforce compiled `dist/_astro/*.css` logical-CSS checks in `tests/unit/dist-contract.test.ts`.
  3. Remove the broken `if (!opened) window.location.assign(target)` fallback in `src/scripts/command-palette.ts` (WHATWG HTML §7.2.2 mandates `window.open(..., 'noopener,noreferrer')` returns `null` even on success), distinguish empty (`query.trim().length === 0`) from symbol-only queries (`[]`) in `src/domain/command-search.ts`, and drive filter-pill active/hover states purely via Tailwind `aria-pressed:*` in `src/components/SystemsIndex.astro`.
  4. Declare `"zod": "^4.6.7"` explicitly in `package.json`, remove `--passWithNoTests` from `test:dist`, wire `enCopy.notFound` + `/#systems` + body `⌘K` trigger in `src/pages/404.astro`, render pre-paint CSS `.theme-label-dark`/`.theme-label-light` in `src/components/Header.astro`, and deduplicate cipher dataset parsing (`parseCipherDataset()` in `src/domain/contact-cipher.ts`), build-time Satori/Resvg rendering (`src/lib/og-render.ts`), and `parsePngDimensions` across tests.
- **Rejected Alternatives:**
  - *Disabling Trivy's `license` scanner altogether:* Weakens copyleft supply-chain detection (`GPL`/`AGPL`/`SSPL`) when a narrow `trivy.yaml` exception for build-time `LGPL-3.0-or-later` keeps all strong copyleft protections active.
  - *Keeping `if (!opened)` fallback on `window.open(..., 'noopener,noreferrer')`:* Unconditionally hijacks the opener tab to external/PDF URLs in every compliant browser.
  - *Maintaining manual `ACTIVE_PILL_CLASSES` / `INACTIVE_PILL_CLASSES` JS arrays:* Causes hover-class drift against SSR markup and adds unnecessary client JS compared to `aria-pressed:*` utilities.
- **Invariants Created:**
  - `tests/unit/smoke.test.ts` mechanically locks 40-char SHA pinning in `.github/workflows/ci.yml`, `trivy.yaml` presence, explicit `zod` in `package.json`, and strict `test:dist` without `--passWithNoTests`.
  - `tests/unit/dist-contract.test.ts` enforces zero physical directional CSS rules in compiled `dist/_astro/*.css`.
  - Total client JS shrank from `5.86 KiB` → **`5.63 KiB` (`5,760 B`) gzipped** across 7 files (`4.38 KiB` headroom under `< 10 KiB`).
- **Links:** `.github/workflows/ci.yml`, `trivy.yaml`, `package.json`, `src/styles/global.css`, `src/scripts/command-palette.ts`, `src/domain/command-search.ts`, `src/domain/contact-cipher.ts`, `src/lib/og-render.ts`, `src/components/SystemsIndex.astro`, `src/components/Header.astro`, `src/pages/404.astro`

---

### `[2026-12-30]` DL-011: Pre-Launch Audit Hardening — `200%` OS Font Reflow, `24px` Desktop Targets, SIL OFL 1.1 Notice, Edge Caching/COOP & `--ignore-scripts`
- **Context / Trigger:** Final Gate 2 (`pre-launch-audit`, saved privately under gitignored `.local/security-audits/`) returned `CONDITIONAL GO` with 0 Critical blockers and 7 hardening items (`HIGH-01`, `MED-01..03`, `LOW-01..03`).
- **Decision:**
  1. **WCAG 2.2 Reflow (`375px` + `200%` OS font scaling, `32px` root):** Add `flex-wrap` + shrinkable brand/control groups in `src/components/Header.astro`, switch mobile `BenchmarksLedger.astro` `<table>` to `block md:table` with `md:whitespace-nowrap`, and add `min-w-0` + wrapping flex rows (preserving valid `<dl> > <div> > <dt>/<dd>` semantics) in `src/components/BackgroundLedger.astro` and `src/components/BotSafeContact.astro`.
  2. **WCAG 2.2 SC 2.5.8 Target Size:** Upgrade desktop standalone action links in `BenchmarksLedger.astro`, `SupportingLabs.astro`, and `BackgroundLedger.astro` from `md:min-h-0`/`sm:min-h-0` to `md:min-h-6`/`sm:min-h-6` (`24px`), retaining `min-h-11` (`44px`) on mobile.
  3. **Font License & Ops Readiness:** Add standalone SIL OFL 1.1 notice (`src/assets/fonts/OFL-LICENSES.txt`) covering all 5 committed `.woff` Satori font binaries and author static-edge `docs/RUNBOOK.md` (1-click Vercel rollback, `da52a11` v1 baseline, CDN failover header mapping, Rumahweb DNS/HSTS invariants, and synthetic monitoring).
  4. **Supply-Chain & Edge Headers:** Switch CI/POSIX installs to `npm ci --ignore-scripts` (`.github/workflows/ci.yml`, `scripts/agent/verify.sh`), add `Cross-Origin-Opener-Policy: same-origin` on `/(.*)` and `Cache-Control: public, max-age=31536000, immutable` strictly on `/_astro/(.*)` in `vercel.json`, and harden `tests/e2e/static-server.mjs` to reject protocol-relative `//...` request lines (`404`, no `Location` redirect) and mirror `/_astro/(.*)` cache headers.
- **Rejected Alternatives:**
  - *Applying `overflow-x: hidden` on `<body>` to mask `200%` zoom overflow:* Clips text off-screen and violates WCAG 2.2 SC 1.4.10 Reflow.
  - *Forcing `44px` height on desktop ledger links:* Inflates Swiss ledger row density unnecessarily when `24px` (`min-h-6`) cleanly satisfies WCAG 2.2 SC 2.5.8 on desktop while mobile keeps `44px` (`min-h-11`).
  - *Setting global `Cross-Origin-Resource-Policy: same-origin` or `Cache-Control: immutable` on `/docs/*.pdf` / `/og-card.png`:* Risks breaking cross-origin social/OG card embedding and prevents timely updates to Resume/CV PDFs and OG images.
- **Invariants Created:**
  - `tests/e2e/security-and-routes.spec.ts` mechanically enforces `0px` horizontal overflow across all 7 canonical routes at `375×812` + `32px` root (`Page.setFontSizes`), `>= 24×24px` across all visible desktop interactive controls at `1440×900`, `COOP: same-origin` on all routes, immutable `Cache-Control` strictly on `/_astro/*`, and `404` on raw `GET //evil.example.com`.
  - `tests/unit/assets-contract.test.ts` enforces `OFL-LICENSES.txt` parity with all 5 `.woff` files; `tests/unit/smoke.test.ts` locks `--ignore-scripts`, `docs/RUNBOOK.md`, and `vercel.json` `COOP`/caching rules.
- **Links:** `src/components/Header.astro`, `src/components/BenchmarksLedger.astro`, `src/components/SupportingLabs.astro`, `src/components/BackgroundLedger.astro`, `src/components/BotSafeContact.astro`, `src/assets/fonts/OFL-LICENSES.txt`, `docs/RUNBOOK.md`, `.github/workflows/ci.yml`, `scripts/agent/verify.sh`, `vercel.json`, `tests/e2e/static-server.mjs`

---

### `[2026-12-30]` DL-012: Final Gate 3 CI Fixes — `.gitignore` Negation for Public `src/content/credentials.json` & Trivy Compound SPDX Matching
- **Context / Trigger:** First remote GitHub Actions CI run (`52574508588`) on PR #1 (`v2-rebuild`) surfaced two environment-only issues that local runs could not see:
  1. `.gitignore` matched `*credentials*.json`, silently excluding `src/content/credentials.json` (public certifications collection, zero secrets) from Git while leaving it present locally (`ENOENT` in CI Vitest and `[file-loader] File not found` in Astro build).
  2. Trivy v0.70's `license.ignored` flagged build-time `@img/sharp-*` compound SPDX expressions (`Apache-2.0 AND LGPL-3.0-or-later`, `Apache-2.0 AND LGPL-3.0-or-later AND MIT`) when only `LGPL-3.0-or-later` was listed.
- **Decision:**
  1. Add an explicit narrow negation `!/src/content/credentials.json` immediately below `*credentials*.json` in `.gitignore` and track `src/content/credentials.json` in Git, keeping `*credentials*.json` blocked everywhere else in the repo.
  2. Extend `trivy.yaml` `license.ignored` with permissive components (`Apache-2.0`, `MIT`) and the exact `@img/sharp-*` compound SPDX strings (`"Apache-2.0 AND LGPL-3.0-or-later"`, `"Apache-2.0 AND LGPL-3.0-or-later AND MIT"`), preserving `HIGH`/`CRITICAL` enforcement on strong copyleft (`GPL`, `AGPL`, `SSPL`, etc.).
- **Rejected Alternatives:**
  - *Removing `*credentials*.json` globally from `.gitignore`:* Weakens secret-leak prevention for accidental cloud/service credential files.
  - *Disabling Trivy's `license` scanner in CI:* Sacrifices automated strong-copyleft compliance checking for future dependency updates.
- **Invariants Created:**
  - All 15 content JSON files under `src/content/**` (including `src/content/credentials.json`) are tracked in Git and validated identically in CI and Vercel Preview builds.
  - Trivy remains enforced at `exit-code: '1'` across `vuln,secret,license` (`CRITICAL,HIGH`).
- **Links:** `.gitignore`, `src/content/credentials.json`, `trivy.yaml`

---

### `[2026-12-30]` DL-013: V2 Trilingual `EN / ID / AR` & Arabic RTL Expansion Architecture (Deferring `/writing` to V3)
- **Context / Trigger:** V2 `plan-and-grill` discovery interview following V1 production launch (`main @ cbc9567`) to serve Indonesian internship leads (`id`) and Jeddah/Saudi full-time recruiters (`ar`, `dir="rtl"`).
- **Decision:**
  1. Scope V2 strictly to **full trilingual localization (`EN / ID / AR`)** across UI chrome, Home dossier, `Ctrl/Cmd+K` Command Palette, and all 6 Flagship Case Studies; defer `/writing` to V3 until 1–2 real technical articles are ready.
  2. Serve pure static prefixed routes (`/id`, `/ar`, `/id/projects/<slug>`, `/ar/projects/<slug>`) with **zero automatic redirects on `/`** so all 10 published English canonical routes remain `200 OK`, backed by reciprocal `hreflang` (`en`/`id`/`ar`/`x-default`) and `sitemap.xml` `xhtml:link` alternates.
  3. Keep the 15 canonical V1 JSON files intact as the single source of truth for structural/security invariants (`slug`, `order`, `category` enum key, `contactCipher`, `https://` URLs, `width`/`height` dimensions, `ogImagePath`, stack names) and author strict Zod 4 text-only overlays under `src/content/i18n/{id,ar}/` merged by pure `src/domain/i18n/localize.ts`.
  4. Self-host `@fontsource/ibm-plex-sans-arabic` (`OFL-1.1`, `font-display: optional`) mounted via `BaseLayout.astro`'s `<slot name="head" />` **strictly inside `src/pages/ar/**`** (never statically imported by `BaseLayout.astro`, preventing Astro 7 / Vite 8 CSS hoisting; suppress Latin `Instrument Serif`/`Plus Jakarta Sans` preloads on `/ar/*` to prevent Chromium unused-preload warnings). Use unlayered `src/styles/arabic-fonts.css` to zero Tailwind `--tracking-*` variables (protecting Arabic cursive ligatures), append `"IBM Plex Sans Arabic"` to `--font-mono` (so Arabic text in `.tabular-nums-mono` stays crisp), keep `"Plus Jakarta Sans"` in the Latin fallback chain for proper nouns, and wrap technical receipts (`C / C++`, `3.78/4`, `01 / 03`, `⌘K`, metrics) in `dir="ltr"`.
  5. Reuse canonical EN `1200×630` PNG OG cards (`/og-card.png`, `/og/<slug>.png`) and canonical EN Resume/CV PDFs (labeled `(EN)` across all 5 UI placements in `ID`/`AR`), implement header `EN | ID | AR` switching as pure `<a href hreflang>` links (`0 B` extra JS, with `/404` falling back to `/`, `/id`, `/ar`), normalize Arabic diacritics/hamza/ta-marbuta/alef-maqsura in `command-search.ts`, and use label-first count formatting in Arabic (`المعروض: 6`, `الأوامر: 20`).
- **Rejected Alternatives:**
  - *Launching `/writing` alongside i18n with empty/placeholder posts:* Dilutes craft and expands V2 scope before real articles exist.
  - *Full 3× duplicated content trees (`en/`, `id/`, `ar/`) or inline `{ en, id, ar }` fields inside V1 JSONs:* Duplicates structural invariants (URLs, pixel dimensions, cipher payloads) or mutates all 15 V1 files unnecessarily.
  - *`Accept-Language` middleware redirects on `/`:* Violates the 10-route `200 OK` canonical URL preservation invariant and introduces Vercel runtime/edge routing coupling.
  - *Loading Google Fonts CDN or loading `IBM Plex Sans Arabic` globally on all routes:* Violates strict CSP Option A (`font-src 'self'`, zero 3P requests) or adds unnecessary CSS/font bytes to EN/ID pages.
  - *Generating Arabic Satori OG PNGs in V2:* Risks Satori RTL shaping/ligature defects and bloats Git with Arabic `.woff` v1 buffers.
- **Invariants Created:**
  - All 10 V1 English routes stay `200 OK` alongside 14 new localized routes (`24` static routes total).
  - EN/ID built HTML MUST contain `0` references to `ibm-plex-sans-arabic`; AR built HTML MUST render Arabic headings/eyebrows at `letter-spacing: 0px`.
  - Slinga Flood EWS unpublished coursework manuscript honesty and banned-topic guardrails are mechanically enforced in EN, ID, and AR.
- **Links:** [ADR-0002](./adr/0002-v2-trilingual-i18n-rtl.md), `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/PLAN.md`, `docs/design.md`

---

### `[2026-12-30]` DL-014: Acyclic `SUPPORTED_LOCALES` in `route-contract.ts`, Strict Optional-Field Parity in `localize.ts`, Lightweight Arabic Search Folding & `.gitattributes` LF Enforcement
- **Context / Trigger:** V2 Slice 1 (`T8-v2-i18n-core`, `6448dfc`) implementing the pure Hexagonal i18n domain core under `exactOptionalPropertyTypes: true`, `< 10 KiB` client JS budget, and Windows Biome LF checks.
- **Decision:**
  1. Define `SUPPORTED_LOCALES` (`['en', 'id', 'ar']`) and `NON_DEFAULT_LOCALES` (`['id', 'ar']`) in `src/domain/route-contract.ts` (consumed by `src/domain/schemas.ts`), keeping the domain import graph strictly acyclic while preserving the exact 10 `PRESERVED_ROUTES`.
  2. Enforce exact key bijection, exact array-length parity (including `honestyNotes: 0 === 0`), and exact optional-field presence/absence parity (`thumbnailAlt`, `detail`, `details`, `context`) in `src/domain/i18n/localize.ts` via conditional property spreads compatible with `exactOptionalPropertyTypes: true`.
  3. Normalize Arabic queries in `src/domain/command-search.ts` via 4 lightweight Unicode regex passes (stripping diacritics `[\u064B-\u065F\u0670]` + tatweel `\u0640`, folding `[أإآ]->ا`, `ة->ه`, `ى->ي`), adding only `~149 B` gzipped (`5.77 KiB` total client JS).
  4. Add `.gitattributes` (`* text=auto eol=lf` + explicit `binary` rules for PDF/WebP/PNG/WOFF assets) so Windows checkouts stay permanently LF-clean for Biome without CRLF drift.
- **Rejected Alternatives:**
  - *Defining `Locale` only in `schemas.ts` and importing `schemas.ts` inside `route-contract.ts`:* Creates a circular dependency between `route-contract.ts` and `schemas.ts`.
  - *Allowing missing optional fields in overlays to silently fall back to English prose:* Risks shipping untranslated English captions/context strings on `/id` and `/ar` pages without build failures.
  - *Adding an external Arabic stemmer/NLP package to `command-search.ts`:* Would add `15–40 KiB` to the client bundle, breaching our `< 10 KiB` total gzipped client JS budget.
- **Invariants Created:**
  - `en.ts` re-exports `UiCopy` and `SectionHeadingCopy` from `./types.js`; all 5 Resume/CV PDF UI placements (`nav.resume`, `hero.secondaryCta`, `hero.cvCta`) include `(EN)` in `id` and `ar`.
  - `buildCommandIndex` emits `20` Zod-valid commands across the `5` canonical `CommandGroup` keys (with `2` locale-switch `navigate` commands in `'Actions'` falling back to `/`, `/id`, `/ar` on `/404`).
  - `validateSlingaManuscriptHonesty(project, locale)` and `scanTextForGuardrailViolations` enforce content honesty and banned-topic exclusions across EN, ID, and AR.
- **Links:** `.gitattributes`, `src/domain/route-contract.ts`, `src/domain/i18n/*`, `src/domain/command-search.ts`, `src/domain/command-index.ts`, `src/domain/content-guardrails.ts`, `tests/unit/i18n-domain.test.ts`

---

### `[2026-12-30]` DL-015: `astro:content`-Free Static ES Overlay Resolver (`src/lib/localized-content.ts`) & Consolidated `dossier.json` Overlays
- **Context / Trigger:** V2 Slice 2 (`T9-v2-localized-content`, `ac943d4`) authoring complete Indonesian (`id`) and Modern Standard Arabic (`ar`) content overlays (14 JSON files) and wiring build-time resolution testable directly inside plain Node Vitest (`vitest.config.ts`).
- **Decision:**
  1. Consolidate all 9 non-project collections (`profile`, `labs`, `benchmarks`, `credentials`, `education`, `languages`, `reading`, `milestones`, `stack`) into `src/content/i18n/{id,ar}/dossier.json` plus 6 `src/content/i18n/{id,ar}/projects/<slug>.json` files (`14` files total, zero `*credentials*.json` matching `.gitignore:12`, zero duplicated structural URLs/dimensions/ciphers/stack).
  2. Implement `src/lib/localized-content.ts` with static ES JSON imports (leveraging `resolveJsonModule: true` from `astro/tsconfigs/base.json`) and eager module-init Zod 4 validation (`DossierOverlaySchema.parse` / `ProjectOverlaySchema.parse`), exposing pure canonical-in resolvers (`resolveLocalizedDossier`, `resolveLocalizedProject`, `resolveLocalizedProjects`, `resolveLocalizedHomeData`) that take canonical `DossierBundle` / `FlagshipProject[]` inputs from Astro's `getCollection(...)` in views (Slices 3–4) or canonical JSON fixtures in Vitest.
- **Rejected Alternatives:**
  - *Importing `astro:content` (statically or via literal `await import('astro:content')`) inside `src/lib/localized-content.ts`:* Vite's `import-analysis` plugin fails to resolve virtual `astro:content` imports inside plain Node Vitest, blocking direct unit testing of the real loader module.
  - *Loading overlay JSONs via `node:fs/promises` + `process.cwd()`:* Loses Vite 8 HMR, adds path fragility across bundled build chunks, and hides missing overlay files until runtime instead of failing at TS/Vite compile time.
- **Invariants Created:**
  - `tests/unit/i18n-contract.test.ts` mechanically enforces exact 14-file inventory, zero `*credentials*.json`, zero duplicated `https://`/`/images/`/`contactCipher`/`ogImagePath`, static ES import purity (zero `node:fs`/`process.cwd`/`astro:` in `src/lib/localized-content.ts`), 100% Zod/key/array-length/optional-field parity, narrative non-verbatim EN + Arabic Unicode (`[\u0600-\u06FF]`), `(EN)` PDF labels across all 5 UI placements (incl. `CommandPalette`), and Slinga unpublished coursework manuscript honesty across EN, ID, and AR.
- **Links:** `src/content/i18n/**`, `src/lib/localized-content.ts`, `tests/unit/i18n-contract.test.ts`

---

### `[2026-12-30]` DL-016: Slot-Forwarded Conditional Arabic Fonts, Arabic `unicode-range`, WCAG 2.5.3 Switcher/Lightbox Naming, Selective `dir="ltr"` Isolation & `xl:` Header Breakpoint
- **Context / Trigger:** V2 Slice 3 (`T10-v2-arabic-typography-chrome`, `d66ee3c`) installing `@fontsource/ibm-plex-sans-arabic@6.0.0` (`OFL-1.1`, `0` vulnerabilities), adding the zero-JS `EN | ID | AR` header switcher, localizing all chrome/scripts, and extracting shared `HomeDossierView.astro` & `CaseStudyView.astro`.
- **Decision:**
  1. Forward `<slot name="head" slot="head" />` from `HomeDossierView.astro` and `CaseStudyView.astro` into `BaseLayout.astro` (never statically importing `ArabicFontsHead.astro` or `arabic-fonts.css` in layouts or shared views), and declare `@fontsource/ibm-plex-sans-arabic` weights `400`/`500`/`600`/`700` in unlayered `src/styles/arabic-fonts.css` using the official Arabic `unicode-range` with `font-display: optional`, metric-adjusted fallback, `--font-mono` Arabic fallback, and `:root[lang="ar"] :not([dir="ltr"]) { letter-spacing: 0; }`.
  2. Render `Header.astro` locale switcher links with visible `<span>{shortLabel}</span><span class="sr-only"> — {nativeName}</span>` (no mismatching `aria-label`), remove the broken English-only `Close` regex + overriding `aria-label` on `LightboxDialog.astro`'s `[data-lightbox-close]` (matching `CommandPalette.astro` so visible `Esc` never triggers axe-core `label-content-name-mismatch`), and bump single-row desktop nav + desktop Resume pill in `Header.astro` from `lg:` (`1024px`) to `xl:` (`1280px`).
  3. Apply `dir="ltr"` unconditionally on canonical Latin tokens (stack tags `<li>`, `BA`, `brandName`, `legalName`, `3.78/4`, `EF C2`, `⌘K`, `Esc`, numeric indices/counters) and conditionally via `!/[\u0600-\u06FF]/` on localized values (year ranges, metric values, benchmark cells, dates) so Arabic-containing receipts (`1.38 ± 0.60 سم`, `2026 (نوفمبر – ديسمبر 2026)`) stay naturally RTL with `letter-spacing: 0`.
- **Rejected Alternatives:**
  - *Using `aria-label={copy.languageSwitcher.switchTo[loc]}` on `EN | ID | AR` links or `aria-label={copy.lightbox.closeLabel}` on `[data-lightbox-close]` alongside visible `Esc`:* Triggers WCAG 2.5.3 `label-content-name-mismatch` in `@axe-core/playwright` (`ID` not in `Bahasa Indonesia`, `AR` not in `العربية`, `Esc` not in `Close visual preview`).
  - *Omitting `unicode-range` on `IBM Plex Sans Arabic` `@font-face` or applying `dir="ltr"` blindly to all metric/year values:* Forces Latin proper nouns into IBM Plex's missing Latin subset or inverts Arabic units/dates while bypassing `:not([dir="ltr"])` ligature protection.
  - *Keeping single-row desktop nav at `lg:` (`1024px`) with the new `EN | ID | AR` switcher + localized nav labels:* Exceeds `960px` inner width at `1024px` in `id`/`ar`, causing row wrapping.
- **Invariants Created:**
  - `tests/unit/logical-css.test.ts` mechanically enforces unlayered `arabic-fonts.css`, zero static `ArabicFontsHead`/`arabic-fonts.css` imports in `BaseLayout.astro` and shared views, Latin preload suppression on `ar`, zero broken `Close` regex, and zero hardcoded EN chrome across `src/components/**`.
  - `tests/unit/smoke.test.ts` mechanically tests `systems-filter.ts` (`label-first` vs `prefix-unit`), `command-palette.ts` (`label-first` count + localized theme toast), `lightbox.ts` (RTL `ArrowLeft`/`ArrowRight` mirroring), and `bot-safe-contact.ts` (`data-mailto-subject`).
  - Empirically verified `0` `ibm-plex-sans-arabic` references in built EN `dist/` and `5.93 KiB` (`6,075 B`) total gzipped client JS (`4.07 KiB` headroom under `< 10 KiB`).
- **Links:** `src/styles/arabic-fonts.css`, `src/components/ArabicFontsHead.astro`, `src/layouts/BaseLayout.astro`, `src/components/Header.astro`, `src/components/LightboxDialog.astro`, `src/components/views/HomeDossierView.astro`, `src/components/views/CaseStudyView.astro`, `src/scripts/*`, `tests/unit/logical-css.test.ts`, `tests/unit/smoke.test.ts`

---

### `[2026-12-30]` DL-017: Thin Static Locale Routes, Page-Scoped `<ArabicFontsHead slot="head" />`, Unified `getAlternateRoutes()` SEO/Sitemap & 32-Route Dist Proof
- **Context / Trigger:** V2 Slice 4 (`T11-v2-routes-seo`, `70481cd`) emitting all 14 localized `/id/**` and `/ar/**` static HTML routes, reciprocal `hreflang` metadata, `21`-URL `xmlns:xhtml` sitemap, and mechanical verification of Astro 7 conditional Arabic font isolation.
- **Decision:**
  1. Wire 4 thin Astro page files (`src/pages/id/index.astro`, `src/pages/ar/index.astro`, `src/pages/id/projects/[slug].astro`, `src/pages/ar/projects/[slug].astro`) delegating to `HomeDossierView.astro` and `CaseStudyView.astro`; mount `<ArabicFontsHead slot="head" />` strictly inside `src/pages/ar/**` so Vite emits an isolated `ArabicFontsHead.*.css` chunk never linked by EN or ID HTML.
  2. Resolve localized `Profile` inside `src/pages/{id,ar}/projects/[slug].astro` via `getDossierOverlay(locale).profile` merged onto canonical `profileEntries[0].data` alongside `resolveLocalizedProjects(...)`, avoiding unnecessary loads of non-project dossier collections on case study routes.
  3. Pass `copy` from `BaseLayout.astro` into `SeoHead.astro` and drive both HTML `<link rel="alternate" hreflang>` (omitted on `noindex` `/404`) and `src/pages/sitemap.xml.ts` (`xmlns:xhtml` across all `21` `INDEXABLE_HTML_ROUTES`) from the single pure `getAlternateRoutes()` helper; emit `og:locale` + 2 `og:locale:alternate`, canonical EN `og:image`, and localized JSON-LD (`Person` on Home + `CreativeWork` with `inLanguage` on Case Studies).
- **Rejected Alternatives:**
  - *Dynamic `[locale]` catch-all routing for all 3 locales:* Risks mutating or colliding with the 10 preserved root-level English routes (`/`, `/projects/<slug>`) and makes conditional `<ArabicFontsHead>` static import isolation impossible without Vite hoisting Arabic CSS onto EN/ID.
  - *Computing `hreflang` pairs separately in `SeoHead.astro` and `sitemap.xml.ts`:* Invites URL drift between HTML `<head>` alternates and `sitemap.xml` `<xhtml:link>` blocks.
  - *Loading all 9 dossier collections in `[slug].astro` to localize only `Profile`:* Adds unnecessary build-time collection reads when only `profile` + `projects` are needed for `CaseStudyView.astro`, `Footer.astro`, and `SeoHead.astro`.
- **Invariants Created:**
  - `tests/unit/dist-contract.test.ts` mechanically proves all `32` HTTP 200 artifacts (+ `/404.html`), directed `hreflang` reciprocity across all `21` indexable pages (omitted on `/404.html`), empirical conditional Arabic font isolation (`0` `ibm-plex-sans-arabic` refs in EN/ID HTML & linked CSS; `0` Latin display/sans preloads on `/ar/**`), `21`-URL `xmlns:xhtml` sitemap, logical compiled CSS, and dist-wide zero raw email + multilingual guardrails.
- **Links:** `src/pages/id/**`, `src/pages/ar/**`, `src/pages/sitemap.xml.ts`, `src/components/SeoHead.astro`, `src/layouts/BaseLayout.astro`, `tests/unit/dist-contract.test.ts`

---

### `[2026-12-30]` DL-018: Arabic WCAG 2.5.3 Theme-Toggle Naming, 200% Hero Reflow Hardening & 32-Route / 22-Audit Multilingual QA Gates
- **Context / Trigger:** V2 Slice 5 (`T12-v2-rtl-qa-lighthouse`, `a126a5c`) locking full trilingual & Arabic RTL Playwright E2E coverage, 32-route HTTP invariants, 21-route `200%` OS font-scaling reflow, EN/ID/AR WCAG 2.2 target sizing, and 22-audit Mobile + Desktop Lighthouse (`95–100`, `CLS = 0.000`).
- **Decision:**
  1. Update `arCopy.nav.themeToggleLabel` in `src/domain/i18n/ar.ts` from definite `'التبديل بين المظهر الداكن والفاتح'` to `'تبديل المظهر: داكن أو فاتح'` so the visible indefinite labels (`داكن` / `فاتح`) match exact word boundaries in the accessible name, resolving serious WCAG 2.5.3 `label-content-name-mismatch` caught by `@axe-core/playwright` on `/ar` in both Dark & Light modes.
  2. Harden `src/components/HeroDossier.astro` with `min-w-0` on both grid columns (`div.lg:col-span-8`, `aside.lg:col-span-4`), `editorial-wrap text-4xl sm:text-6xl lg:text-7xl` on `<h1>`, and `max-w-full text-center editorial-wrap` on the 3 Hero CTA links, eliminating `56px` horizontal overflow on `/ar` at `375px` + `200%` OS font scale (`32px` root) where Latin fallback `Plus Jakarta Sans` at `text-5xl` (`96px`) + Arabic PDF CTA buttons stretched the grid track to `399px`.
  3. Split `tests/e2e/security-and-routes.spec.ts` into parallel test blocks (`32`-route `maxRedirects: 0` HTTP contract, `21`-route console/CSP/3P/cookie/`360px–1440px` matrix, `21`-route `375px` + `200%` CDP reflow, EN/ID/AR `>= 24×24px` desktop & `>= 44px` mobile target sizing, and `< 10 KiB` JS budget CLI), pair it with `tests/e2e/i18n-rtl.spec.ts` (switcher + `/404`, `letter-spacing: 0px`, conditional font loading, Arabic-normalized `⌘K`, RTL lightbox mirroring, localized filter/contact, Dark & Light axe-core), and extend `scripts/audit-lighthouse.mjs` to `11` routes (`22` Mobile + Desktop audits).
- **Rejected Alternatives:**
  - *Changing visible Arabic theme button labels to definite `الداكن`/`الفاتح` or removing `aria-label`:* Definite standalone button text is less idiomatic than `داكن`/`فاتح`, and removing `aria-label` loses screen-reader context on `<640px` mobile where the visible text span is hidden (`hidden sm:inline`).
  - *Suppressing `/ar` 200% zoom overflow with `overflow-x: hidden`:* Clips heading/button text off-screen and violates WCAG 2.2 SC 1.4.10 Reflow.
  - *Running all 21 routes sequentially inside a single Playwright test block:* Risks hitting Playwright's `30s` default timeout on slower CI runners compared to parallelizing independent contract tests.
- **Invariants Created:**
  - All `32` contracted routes pass `200 OK` with `maxRedirects: 0`; all `21` indexable EN/ID/AR pages pass `0` console errors/warnings (zero unused-preload warnings), `0` CSP/3P/cookie violations, and `0px` horizontal overflow across `360px–1440px` AND `375px` + `200%` OS font scaling.
  - `npm run audit:lighthouse` passes `22/22` audits (`11/11` Desktop `100/100/100/100`, `11/11` Mobile `98–100/100/100/100`, exact `CLS = 0.000`).
- **Links:** `tests/e2e/i18n-rtl.spec.ts`, `tests/e2e/security-and-routes.spec.ts`, `scripts/audit-lighthouse.mjs`, `src/domain/i18n/ar.ts`, `src/components/HeroDossier.astro`, `README.md`

---

### `[2026-12-30]` DL-019: V2 Final Gates 1 & 2 — 5-Block Arabic `unicode-range` Fallback Scoping, UAX #9 LRI…PDI Bidi Isolation, Shared Profile Merger & V2 32-Route Runbook
- **Context / Trigger:** V2 Final Gate 1 clean-slate `adversarial-review` (`1faf549`) surfaced 2 HIGH + 3 MEDIUM defects via Chromium CDP `CSS.getPlatformFontsForNode` and UAX #9 visual-order probing, and V2 Final Gate 2 `pre-launch-audit` (saved privately in gitignored `.local/security-audits/audit-2026-12-30.md`) flagged 1 MEDIUM ops-readiness gap in `docs/RUNBOOK.md`.
- **Decision:**
  1. Scope `@font-face { font-family: "IBM Plex Sans Arabic Fallback" }` and all 4 `IBM Plex Sans Arabic` weights in `src/styles/arabic-fonts.css` to the 5 contiguous Arabic Unicode blocks (`U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF`), eliminating both Latin font shadowing (`Segoe UI` intercepting `Plus Jakarta Sans` on `/ar/**`) and 5× 120-segment CSS bloat (`ArabicFontsHead.*.css` shrank 70% from `5,980 B` → `1,815 B`, lifting `mobile /ar` Lighthouse Perf to `97` with `CLS = 0.000`).
  2. Adjust Arabic desktop header optical sizing (`sm:text-xl` on `ar` in `src/components/Header.astro` + concise `arCopy.nav.resume: 'السيرة PDF (EN)'`) so the wider `Plus Jakarta Sans` wordmark keeps the Arabic desktop header cleanly single-row at `1280px–1440px`.
  3. Isolate all bidi-sensitive numeric/operator/range/Latin-receipt expressions inside Arabic overlays (`src/content/i18n/ar/**` and `arCopy.categories['Cloud & DevOps']`) with ASCII-escaped UAX #9 Left-to-Right Isolate pairs (`\u2066...\u2069`), replace rightward ASCII `->` in Arabic sentences with `←`, and lock balanced LRI/PDI + visual-order invariants in `tests/unit/i18n-contract.test.ts` and `tests/e2e/i18n-rtl.spec.ts`.
  4. Extract `mergeLocalizedProfile` (`src/domain/i18n/localize.ts`) + `resolveLocalizedProfile` (`src/lib/localized-content.ts`) for `src/pages/{id,ar}/projects/[slug].astro`, export shared `isPureLtrToken` (`src/domain/i18n/index.ts`), remove dead WCAG-retired `UiCopy` keys (`languageSwitcher.switchTo`, `lightbox.closeLabel`), and update `docs/RUNBOOK.md` (+ `tests/unit/smoke.test.ts`) for V2's `32` routes, `cbc9567` rollback target, and `/id` + `/ar` synthetic probes.
- **Rejected Alternatives:**
  - *Keeping the 120-segment Google Fonts `unicode-range` verbatim across all 5 `@font-face` blocks:* Bloated render-blocking `ArabicFontsHead.*.css` to `5,980 B` and added `~110ms` TBT on `mobile /ar` (`Perf 94`), whereas the 5 contiguous Arabic Unicode blocks cut CSS by 70% and brought `mobile /ar` to `97 / 100 / 100 / 100` (`CLS = 0.000`).
  - *Runtime DOM regex-splitting for `<bdi dir="ltr">` wrapping of Arabic metrics:* Adds client JS or fragile HTML injection compared to build-time `\u2066...\u2069` JSON escapes (zero client JS, zero GitHub Trojan-Source raw bidi-control diffs, automatically stripped by `command-search.ts`).
  - *Leaving `docs/RUNBOOK.md` scoped to V1's 18 routes:* Leaves on-call/post-deploy verification blind to V2's 14 localized routes and conditional Arabic font isolation.
- **Invariants Created:**
  - `tests/unit/logical-css.test.ts` & `tests/e2e/i18n-rtl.spec.ts` mechanically enforce Arabic `unicode-range` on `IBM Plex Sans Arabic Fallback`, CDP `Plus Jakarta Sans` rendering on Arabic Latin headings, and UAX #9 visual left-to-right ordering for `≥ 90`, `-39.2%`, `1.38 ± 0.60`, and `~530–570`.
  - `tests/unit/i18n-contract.test.ts` enforces balanced LRI/PDI isolates, zero bare bidi traps (`>=`, `±`, `-N%`, `~N`, `N–M`, `->`, `15-Fold`), and `resolveLocalizedProfile` delegation on `[slug].astro`.
  - `tests/unit/smoke.test.ts` locks V2 `/id`, `/ar`, `cbc9567`, and `32`-route coverage in `docs/RUNBOOK.md`.
- **Links:** `src/styles/arabic-fonts.css`, `src/components/Header.astro`, `src/content/i18n/ar/**`, `src/domain/i18n/*`, `src/lib/localized-content.ts`, `src/pages/{id,ar}/projects/[slug].astro`, `docs/RUNBOOK.md`, `tests/unit/i18n-contract.test.ts`, `tests/e2e/i18n-rtl.spec.ts`, `tests/unit/smoke.test.ts`

---

### `[2026-12-31]` DL-020: Arabic Localized Identity, Card-Sized Homepage Thumbnails (`-63.6%`), Saudi Font Provenance Check & Quiet Luxury Swiss Editorial Polish
- **Context / Trigger:** Post-V2 refinement on branch `feat/ar-saudi-polish-perf` following real Chrome 3G Network profiling (`627 kB` transferred, `482 kB` from 7 below-the-fold WebPs) and user feedback on `/ar` Arabic name localization, Saudi Ministry of Culture font evaluation, and high-craft editorial polish without bloating JS or violating `docs/design.md`.
- **Decision:**
  1. **Arabic Localized Identity with Bilingual SEO Bridge:** Allow optional `brandName` and `legalName` overrides in `ProfileOverlaySchema` (`src/domain/i18n/localize.ts`), setting `brandName: "بندر عبدالرب"` (header/hero/footer/`og:site_name`/`<title>`) and `legalName: "بندر قائد احمد عبدالرب"` (portrait card) strictly on `/ar`, applying dynamic `dir={isPureLtrToken(...) ? 'ltr' : undefined}` in `Header.astro`, `HeroDossier.astro`, and `Footer.astro`, and emitting `alternateName: ["بندر قائد احمد عبدالرب", "Bandar Abdulrab", "Bandar Qaid Ahmed Abdulrab"]` in `SeoHead.astro` JSON-LD so EN/ID, PDFs, GitHub, LinkedIn, and Google Search remain seamlessly linked.
  2. **Saudi Font Provenance Decision:** Attempted to acquire official `الخط السعودي` from `moc.gov.sa` (connection timed out) and `engage.moc.gov.sa` (`HTTP 403 Forbidden`). Rather than installing unverified third-party TTF mirrors, retained verified self-hosted `@fontsource/ibm-plex-sans-arabic` (`OFL-1.1`), which is already the Saudi Digital Government Authority (DGA / كود المنصات) official web typeface; kept `500`-weight fonts (`jetbrains-mono-500`, `plus-jakarta-sans-500`) after auditing `86` active `font-medium` usages across components.
  3. **Card-Sized Homepage WebP Thumbnails (`public/images/thumbs/`):** Added reproducible `scripts/generate-thumbs.mjs` (`sharp`) generating 7 EXIF-stripped thumbnails (`800×500` 16:10 crops for the 5 flagship WebP cards + `600px`-wide aspect-preserving thumbnails for the 2 Labs WebPs), reducing homepage below-the-fold image bytes from `468.9 KiB` → `170.5 KiB` (`-298.5 KiB` / `-63.6%`) while keeping all 17 canonical full-res `/images/*` files untouched for `/projects/<slug>` case studies, Lightbox zoom, and external links. Wired optional all-or-none `cardThumbSrc` / `cardThumbWidth` / `cardThumbHeight` into `ProjectVisualSchema` and `SupportingLabSchema`.
  4. **Quiet Luxury Swiss Editorial Polish (0 B extra JS):** Added tactile hairline surface elevation (`.surface-dossier`, `.cta-primary-edge`), 2px Royal Violet top header rule + tinted `BA` monogram, GPU-only `group-hover:scale-[1.02]` & RTL-mirrored arrow nudge on project cards, static 6px emerald availability dot + balanced hero positioning + grouped PDF CTAs (`HeroDossier.astro`), Labs logical accent hover rail, bespoke Royal Violet `::selection`, and clean `@media print` rules—strictly enforcing zero gradients and zero glassmorphism.
- **Rejected Alternatives:**
  - *Overwriting `public/images/*.webp` in place with smaller thumbnails:* Degrades Lightbox zoom quality on `/projects/<slug>` case studies and alters existing image dimensions.
  - *Pulling `الخط السعودي` from an unofficial community GitHub mirror after official `moc.gov.sa` timed out / `403`ed:* Violates supply-chain provenance discipline for binary `.ttf` font files whose official license text could not be directly verified.
  - *Dropping `jetbrains-mono-500` and `plus-jakarta-sans-500`:* Only saves `~34.5 KiB` while softening typographic hierarchy across `86` `font-medium` elements across eyebrows, KPIs, and table headers.
- **Invariants Created:**
  - `tests/unit/assets-contract.test.ts` enforces all 7 `/images/thumbs/*.webp` thumbnails (`<= 45 KiB` each, valid RIFF/WEBP, zero EXIF/XMP, exact dimension parity, zero orphans, and Zod all-or-none `cardThumb*` validation) alongside all 17 untouched full-res `/images/*` assets.
  - `tests/unit/logical-css.test.ts` mechanically bans gradients (`linear|radial|conic-gradient`, `bg-gradient-`) and glassmorphism (`backdrop-filter`, `backdrop-blur`), and verifies `::selection`, `@media print`, `.surface-dossier`, dynamic `isPureLtrToken` on names, and `cardThumbSrc` rendering.
  - `tests/unit/i18n-contract.test.ts`, `tests/unit/dist-contract.test.ts`, and `tests/e2e/i18n-rtl.spec.ts` lock Arabic localized identity (`بندر عبدالرب` / `بندر قائد احمد عبدالرب`), bilingual JSON-LD `alternateName`, and `/images/thumbs/` homepage delivery across all 3 locales with `5.93 KiB` gzipped JS (`0 B` added) and `107/107` tests green.
- **Links:** `scripts/generate-thumbs.mjs`, `public/images/thumbs/*`, `src/domain/schemas.ts`, `src/domain/i18n/localize.ts`, `src/content/i18n/ar/dossier.json`, `src/content/labs.json`, `src/content/projects/*.json`, `src/styles/global.css`, `src/components/{Header,HeroDossier,SystemsIndex,SupportingLabs,BenchmarksLedger,BotSafeContact,Footer,SeoHead}.astro`, `src/components/views/CaseStudyView.astro`, `tests/unit/{assets,i18n,dist}-contract.test.ts`, `tests/unit/logical-css.test.ts`, `tests/e2e/i18n-rtl.spec.ts`

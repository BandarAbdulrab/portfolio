# UI Design & Anti-Slop System (`design.md`) — `bandarabdulrab.dev` v2

> **Aesthetic Direction:** **Royal Violet / Amethyst Technical Dossier — Swiss Editorial Grid**
> Serious, fundamentals-first engineering voice. Hairline rules, asymmetric 12-column clarity, tabular metrics receipts, and deliberate typography. Read before authoring or modifying any `.astro` or `.css` file.

---

## 1. Explicitly Banned AI Clichés ("Zero Tolerance")
- **NO** purple-to-pink or cyan-to-violet gradients, gradient text, neon outer glows, glassmorphism cards, or floating blurred background blobs.
- **NO** default `Inter` / `Roboto` everywhere without clear typographic hierarchy.
- **NO** fake testimonials, unverified vanity stat banners, emoji in navigation bars or section headings, or tiny unreadable ALL-CAPS micro-badges everywhere.
- **NO** generic spinning loaders or decorative scroll-jacking parallax that hurts reading speed.
- **NO** non-semantic `<div onClick>` or `<span onClick>` interactive triggers — strictly use native `<button>`, `<a href>`, `<dialog>`, `<nav>`, `<main>`, `<section>`, `<article>`.
- **NO** physical directional CSS properties (`margin-left`, `padding-right`, `border-left`, `left`, `right`, `text-align: left`) — **use CSS Logical Properties exclusively** (`margin-inline-start`, `padding-inline-end`, `border-inline-start`, `inset-inline-start`, `text-align: start`) so V2 Arabic (`dir="rtl"`) works without layout rewrites.

---

## 2. Royal Violet / Amethyst Color Tokens (5 Rules of Dark Mode + Alabaster Light Mode)

All text and UI controls strictly satisfy **WCAG AA (`≥ 4.5:1` body text, `≥ 3:1` large text & UI components)** in both modes:

| Semantic Token | Dark Mode (Fallback Default / Midnight Slate) | Light Mode (Warm Alabaster) | Usage & Elevation Rule |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#111116` *(never pure `#000`)* | `#F8F7FA` | Page canvas (base elevation) |
| `--bg-surface` | `#181820` | `#FFFFFF` | Dossier cards, ledger containers (+1 elevation) |
| `--bg-raised` | `#21212C` | `#F0EEF5` | Active filter pills, code/metric chips, table header (+2 elevation) |
| `--bg-dialog` | `#282836` | `#FFFFFF` | Native `<dialog>` Command Palette & Lightbox (+3 elevation) |
| `--border-hairline` | `#2C2C3C` | `#DCD7E8` | Swiss editorial 1px hairline grid dividers (decorative) |
| `--border-strong` | `#605D7B` *(≥ 3.1:1 on `#181820`)* | `#8E86A8` *(≥ 3.2:1 on `#FFFFFF`)* | Interactive input/button boundaries (WCAG 1.4.11 ≥ 3:1) |
| `--text-primary` | `#ECEAF2` *(~90% softened white)* | `#171520` | Headlines, body prose (`> 13:1` contrast) |
| `--text-secondary` | `#B2AEC4` | `#4B465E` | Descriptions, metadata (`> 7:1` contrast) |
| `--text-muted` | `#9691AA` *(≥ 4.79:1 even on `#282836` dialog)* | `#645E7A` *(≥ 5.6:1 on `#F8F7FA`)* | Section indices, captions, `⌘K` subtitles (`≥ 4.5:1` everywhere) |
| `--accent-text` | `#B69EFF` *(desaturated amethyst)* | `#5B21B6` *(deep royal violet)* | Inline links, active coordinates, focus markers (`≥ 6.5:1`) |
| `--accent-solid` | `#6941E6` | `#5B21B6` | Primary CTA fill with `#FFFFFF` text (`≥ 5.4:1`) |
| `--accent-solid-hover` | `#7B56F0` | `#4C1D95` | Primary CTA hover |
| `--accent-subtle` | `rgba(167, 139, 250, 0.12)` | `rgba(91, 33, 182, 0.08)` | Subtle active highlight tint (no glow) |
| `--status-verified` | `#6EE7B7` *(muted emerald)* | `#047857` | Verified PASS receipts in Benchmarks Ledger |
| `--focus-ring` | `#C4B5FD` | `#5B21B6` | 2px solid `outline` with `outline-offset: 2px` |

---

## 3. Typography System (Self-Hosted WOFF2 via `@fontsource/*` + External CSS)

Zero external font requests (strict CSP `'self'`). Automatic fallback font metrics eliminate CLS (`0.000`).

- **Display / Editorial Headlines:** `Instrument Serif` (Regular 400 + Italic 400) — used sparingly for the Hero name/thesis and Case Study H1 titles to deliver unmistakable editorial character without sacrificing technical seriousness.
- **UI & Technical Prose:** `Plus Jakarta Sans` (400, 500, 600, 700) — clean geometric readability for case studies, navigation, and credentials.
- **Monospace / Telemetry & Receipts:** `JetBrains Mono` (400, 500) with `font-variant-numeric: tabular-nums` — used for section coordinates (`01 / SYSTEMS`), verified benchmarks, stack tags, dates, keyboard shortcut hints (`⌘K`), and LOC/MAE metrics.
- **Headline Polish:** `text-wrap: balance` on H1/H2; `text-wrap: pretty` on case-study paragraphs; max prose measure `65ch`.

### V2 Arabic (`lang="ar"`, `dir="rtl"`) Typography & Bidi Craft Rules
- **Conditional Self-Hosted Typeface (Zero Hoisting):** Load `@fontsource/ibm-plex-sans-arabic` (`OFL-1.1`, weights `400`, `500`, `600`, `700`, `arabic` WOFF2 subset, `font-display: optional`) via `src/styles/arabic-fonts.css` + `src/components/ArabicFontsHead.astro` passed through `BaseLayout.astro`'s `<slot name="head" />` **strictly from `src/pages/ar/**`** (`BaseLayout.astro` NEVER statically imports `ArabicFontsHead.astro`). Preload only weights actively painted above the fold (`arabic-400` + `arabic-600` + `jetbrains-mono-400`) and suppress `Instrument Serif` / `Plus Jakarta Sans` preloads on `/ar/*` so Chromium emits `0` unused-preload warnings.
- **Arabic Display, Body & Monospace Pairing:** On `:root[lang="ar"]` (unlayered in `arabic-fonts.css`):
  - `--font-display`: `"IBM Plex Sans Arabic", "IBM Plex Sans Arabic Fallback", "Plus Jakarta Sans", "Plus Jakarta Sans Fallback", "Segoe UI", Tahoma, sans-serif` (preserving crisp Latin proper nouns like `Bandar Abdulrab`, `MediaVerse`, `KharisMart` inside Arabic headings).
  - `--font-sans`: `"IBM Plex Sans Arabic", "IBM Plex Sans Arabic Fallback", "Plus Jakarta Sans", "Plus Jakarta Sans Fallback", ui-sans-serif, system-ui, sans-serif`.
  - `--font-mono`: `"JetBrains Mono", "JetBrains Mono Fallback", "IBM Plex Sans Arabic", "IBM Plex Sans Arabic Fallback", ui-monospace, monospace` (so tabular digits/ASCII stay `JetBrains Mono` while Arabic text inside `.tabular-nums-mono` eyebrows, table headers, metric labels, and toasts renders cleanly in `IBM Plex Sans Arabic` instead of OS Courier/Arial).
- **Cursive Ligature Protection (Unlayered Tailwind v4 Override):** Positive `letter-spacing` (`tracking-wider`, `tracking-widest`) disconnects joined Arabic letters. Unlayered `src/styles/arabic-fonts.css` (beating Tailwind `@layer theme` and `@layer utilities`) resets `--tracking-tight: 0; --tracking-wider: 0; --tracking-widest: 0;` on `:root[lang="ar"]` plus `:root[lang="ar"] :not([dir="ltr"]) { letter-spacing: 0; }`.
- **Bidi Isolation (`dir="ltr"`):** Wrap Latin/numeric technical tokens — every stack tag `<li>` (e.g. `C / C++`, preventing `++C` flip), numeric ratios/deltas (`3.78/4`, `01 / 03`, `1.38 ± 0.60 cm`, `-39.2%`, `P95 < 100ms`, `2025/2026`), `EF C2`, `BA`, `⌘K` `<kbd>`, and URLs — in explicit HTML `dir="ltr"` spans.
- **Directional Arrow Mirroring & Arabic Count Formatting:** Render `copy.arrows.forward` (`→` in LTR, `←` in RTL), `copy.arrows.back` (`←` in LTR, `→` in RTL), and `copy.arrows.external` (`↗` in LTR, `↖` in RTL). Mirror `ArrowLeft`/`ArrowRight` stepping in `src/scripts/lightbox.ts` when `document.documentElement.dir === 'rtl'`. Use label-first count formatting in Arabic (`المعروض: 6`, `الأوامر: 20`) to avoid 4-form Arabic pluralization mismatches in `systems-filter.ts` and `command-palette.ts`.
- **Header Locale Switcher (`EN | ID | AR`) & Breakpoint Safety:** Render a compact semantic `<nav aria-label={copy.languageSwitcher.label}>` with 3 `<a href hreflang>` links (`aria-current="page"` on active locale), explicit `min-w-7 min-h-7` (`>= 28×28px`, satisfying WCAG 2.2 SC 2.5.8 `>= 24×24px`) on desktop and `min-h-11 px-2.5` on mobile. Bump single-row desktop nav in `Header.astro` from `lg:` (`1024px`) to `xl:` (`1280px`) if localized nav items + switcher exceed `960px` at `1024px`, keeping `0px` horizontal overflow at `360px–1440px` and `375px` + `200%` OS font scaling (`32px` root).

---

## 4. Swiss Editorial Layout & Structural Rhythm

- **Header (Sticky, 1px hairline bottom):** Wordmark (`Bandar Abdulrab`), clean anchor links (`Systems`, `Benchmarks`, `Labs`, `Background`, `Contact`), interactive Command Palette pill (`Search` + `⌘K` kbd hint), and Theme Toggle button (with explicit `aria-pressed` & accessible label).
- **Hero (Asymmetric 12-Column Technical Dossier):**
  - Left 8 cols: Coordinate tag (`SYSTEMS DOSSIER · PURBALINGGA ↔ JEDDAH`), editorial display thesis, concise positioning statement, primary CTA (`Inspect Flagship Systems`), secondary CTAs (`Resume PDF`, `CV PDF`), and compact verified availability line (KP/Magang + Post-Grad Jeddah).
  - Right 4 cols: Crisp high-contrast framed portrait (`portrait.webp`, explicit width/height, subtle 1px hairline frame — zero glowing aura) + compact live-verified metadata block (`GPA 3.78`, `EF SET C2`, `6 Shipped Systems`).
- **Section Cadence (Hairline-separated, numbered coordinates):**
  - `01 / FLAGSHIP SYSTEMS` — Category filter bar (`All`, `Full-Stack Web & Security`, `Native Android (Kotlin)`, `Cloud & DevOps`, `IoT, Edge & Machine Learning`, `Flutter, Firebase & UI/UX`, `Game Engineering (Godot 4)`) + 2-column editorial dossier cards showing metric receipts, stack, role, and direct case-study link.
  - `02 / VERIFIED BENCHMARKS LEDGER` — Monospace tabular-nums table comparing Engineering Target vs. Verified Result across all 5 benchmarked systems (responsive stacked cards on `360px` mobile without horizontal overflow).
  - `03 / SUPPORTING LABS & BREADTH` — Compact hairline list/grid of the 5 supporting labs with repo/live/video links.
  - `04 / EDUCATION, CREDENTIALS, STACK & TRAJECTORY` — Structured 2-column editorial ledger: Education (UIN Saizu + Ishbelia), Verified Credentials (EF SET with verify link, ITS FBICC, Onyx Pro ERP), Languages, Categorized Stack, Reading & Influence (*Code*, *Ultralearning*, Mohamed Moshrif), and 3-Milestone Trajectory.
  - `05 / CONTACT & DOCUMENTS` — Bot-safe contact panel (Assemble & Open `mailto:` button + One-Click Copy Email button with accessible `aria-live="polite"` toast) + GitHub, LinkedIn, Resume PDF, CV PDF.

---

## 5. 9 Laws of UX + Mandatory 10 Normal-User Edge Cases

- **Jakob's Law:** Familiar top navigation, standard `Ctrl/Cmd+K` Command Palette semantics, predictable anchor links and browser back behavior.
- **Hick's & Fitts's Laws:** Clear visual hierarchy with generous touch targets (`≥ 44×44px` on mobile for filter pills, theme toggle, copy buttons, and palette items).
- **Doherty Threshold (`< 400ms`):** Zero network round-trips for filtering, `⌘K` search, lightbox open, theme toggle, or email copy—instant `< 16ms` feedback.
- **Motion Discipline:** Animate `transform` and `opacity` only (`150–220ms ease-out`); honor `@media (prefers-reduced-motion: reduce)` by disabling transitions/animations cleanly.

### 10 Edge Cases Verified Across Every Screen
1. **Empty states:** `⌘K` search with no matching query displays a clear `"No matching systems or actions"` state with a one-click reset; category filter never leaves an unexplained void.
2. **Slow 3G internet:** Explicit `width`, `height`, and `aspect-ratio` on every image/SVG; `loading="eager"` + `fetchpriority="high"` on above-the-fold portrait only, `loading="lazy"` + `decoding="async"` below the fold; zero CLS.
3. **Offline mid-action:** All interactive controls (filtering, `⌘K`, theme toggle, email copy, lightbox) work 100% offline with zero network calls; external links open clearly with `rel="noopener noreferrer"`.
4. **Double-clicking actions:** Copy Email button debounces toast timers cleanly without stacking duplicate DOM announcements; Theme Toggle & Lightbox are idempotent on rapid clicks.
5. **200-character overflow text:** All card titles, URLs, metric badges, and `⌘K` rows enforce `overflow-wrap: anywhere` / clean clamping so long strings never break grid tracks.
6. **Wrong inputs / unknown query:** `⌘K` trims whitespace, ignores special regex characters safely (plain substring/token scoring, zero ReDoS), and handles empty/symbol-only queries gracefully.
7. **Expired/blocked `localStorage`:** `/theme-init.js` and Theme Toggle wrap `localStorage` access in defensive feature checks (for strict private-browsing/iframe contexts) and fall back cleanly to `prefers-color-scheme`.
8. **Browser Back button:** Navigating from `/` → `/projects/<slug>` → Back preserves scroll position and clean history; closing `<dialog>` via `Esc` or backdrop does not corrupt browser history.
9. **Custom `404.astro` Error Page:** Editorial Royal Violet 404 page with clear message, quick links to Home and Flagship Systems, and `⌘K` trigger—zero stack traces.
10. **`360px` mobile viewport + 200% OS accessibility font scaling:** Benchmarks ledger switches cleanly to responsive key-value rows below `md`, `⌘K` dialog fits `100%` within `360px` width, and `scrollWidth <= innerWidth` is enforced by Playwright across all routes.

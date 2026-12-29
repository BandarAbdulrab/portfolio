# ADR-0001: Astro 7 Static SSG, Strict TypeScript, Tailwind CSS v4, CSP Option A & Build-Time Satori OG Pipeline

- **Status:** `accepted`
- **Date:** `2026-12-29`
- **Deciders:** Bandar Abdulrab

> **Immutability Rule (MADR 4.0):** Once `accepted`, NEVER edit this decision. If circumstances change later, create a new ADR and mark this one `superseded by ADR-XXXX`.

## Context and Problem Statement
`bandarabdulrab.dev` is undergoing a clean greenfield v2 rebuild on branch `v2-rebuild` (zero code reuse from `main`, zero changes to Rumahweb DNS or Vercel domain config). The site must preserve 10 published canonical URLs, deliver a distinctive Royal Violet / Amethyst editorial anti-slop UI with a `Ctrl/Cmd+K` Command Palette, score `95–100` on Lighthouse, pass strict WCAG AA (`axe-core`) and CSP checks, emit `1200×630` raster PNG OpenGraph cards, and remain cleanly extensible for V2 `/writing` and trilingual EN/ID/Arabic (`LTR`/`RTL`).

## Decision Drivers
- `$0/mo` Vercel Hobby static hosting with zero serverless cold starts and zero vendor adapter lock-in
- `< 10 KiB` gzipped total client JS budget for effortless `95–100` Lighthouse Mobile/Desktop and `0.000 CLS`
- Strict compile-time & schema-time safety (`astro check`, `tsc --noEmit`, Zod 4) for fast AI-assisted Red-Green-Refactor TDD
- Zero `'unsafe-inline'` in `script-src`, zero third-party network requests, zero cookies, bot-safe contact
- Future-proof foundation for V2 `/writing` (Markdown/MDX) and Arabic `RTL` via CSS Logical Properties

## Considered Options
1. **Option A (`Chosen`): Astro 7 (`^7.5.x`, pure `output: 'static'`) + Strict TypeScript (`astro/tsconfigs/strictest`) + Tailwind CSS v4 (`^4.2.2+` via `@tailwindcss/vite`) + Pure Static `vercel.json` CSP (Option A) + Native `<dialog>` Vanilla TS Islands + Build-Time Satori/Resvg PNG OG Generator.**
2. **Option B:** Astro 6 + `@astrojs/vercel` (`staticHeaders: true`) with Astro managed CSP hashes.
3. **Option C:** Next.js 15 (`output: 'export'`) + React + Tailwind CSS v4.
4. **Option D:** Eleventy (11ty) + Vanilla CSS + manual static PNGs.

## Decision Outcome
**Chosen Option:** **Option A**, because Astro 7.5.x (mature since June 2026 on Node 24.16) combines a strict Rust `.astro` compiler, Vite 8 + Rolldown bundling, Zod 4 Content Layer, and self-hosted fonts with near-zero client JS. Pairing pure static output with an external `/theme-init.js` script and explicit `vercel.json` HTTP headers delivers zero `'unsafe-inline'` CSP without Vercel adapter lock-in, while native `<dialog>` + Vanilla TS keeps the Command Palette, category filter, lightbox, and bot-safe contact well under `10 KiB` gzipped.

### Consequences
- **Good:** Sub-second static builds via Rust/Rolldown; 100% pure unit testing of `src/domain/*` in Vitest; zero runtime compute cost; deterministic `1200×630` PNG OG cards always stay in sync with verified content; clean path to V2 `/writing` and `LTR`/`RTL` i18n.
- **Bad / Trade-offs:** Requires Node `22+` (satisfied locally with Node `24.16.0` and on Vercel/GitHub Actions) and `@tailwindcss/vite` `>= 4.2.2` for Vite 8 peer compatibility; native `<dialog>` animations require careful `prefers-reduced-motion` handling.
- **Neutral:** Pure static architecture means dynamic server features (if ever added in V3) would require introducing a separate edge endpoint or Astro adapter via a future ADR.

## Confirmation (How Enforced)
1. `package.json` pins Astro `^7.5.x`, `@tailwindcss/vite` `^4.2.2+`, and `tsconfig.json` extends `astro/tsconfigs/strictest`.
2. `scripts/agent/verify.ps1` runs Gitleaks, Biome lint, `astro check`, `tsc --noEmit`, Vitest (domain + route contract + guardrail + OG PNG tests), production build, and Playwright + `@axe-core/playwright` + CSP header verification.
3. Build-budget check asserts total gzipped client JS `< 10 KiB` and zero raw email string matches in `dist/`.

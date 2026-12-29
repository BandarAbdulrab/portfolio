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

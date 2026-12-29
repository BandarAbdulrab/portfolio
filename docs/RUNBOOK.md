# Operational Runbook (`RUNBOOK.md`) — `bandarabdulrab.dev` (v2 Trilingual)

> Static-edge incident response, rollback, failover, and post-deploy verification playbook for `bandarabdulrab.dev` (V2 Trilingual **EN / ID / AR** + Arabic **RTL**).
> **Rule #1 during an incident:** Stop the bleeding (instant rollback or CDN failover) first; diagnose root cause second.

---

## 1. Service Profile & Architecture Summary

- **Production Origin:** `https://bandarabdulrab.dev` (`www.bandarabdulrab.dev` redirects `308` to apex via Vercel)
- **Locales:** English (`/`, `dir="ltr"`), Bahasa Indonesia (`/id`, `dir="ltr"`), Modern Standard Arabic (`/ar`, `dir="rtl"`) — zero automatic `Accept-Language` redirects on `/`
- **Hosting Tier:** Vercel Hobby Global Edge CDN (`$0/mo`, pure static `output: 'static'` build from `dist/`)
- **Runtime Surface:** Zero server compute, zero databases, zero runtime APIs, zero cookies, zero third-party network calls
- **Registrar / Authoritative DNS:** Rumahweb (apex + `www` records pointing to Vercel)
- **CI / Security Pipeline:** GitHub Actions (`.github/workflows/ci.yml` — Gitleaks, Biome, `astro check` + `tsc`, Vitest unit & 32-route `dist/` contract, Playwright + axe-core + RTL + 200% reflow + CSP, `< 10 KiB` JS budget, Trivy vuln/secret/license)

---

## 2. Preserved Canonical & V2 Localized URL Contract (`32` HTTP `200 OK` Routes)

All 10 published English URLs plus all 14 V2 localized HTML routes, 6 per-project OG PNGs, `/robots.txt`, and `/sitemap.xml` (`32` routes total) MUST return `HTTP 200` (`maxRedirects: 0`) with strict security headers and zero trailing-slash redirect drift:

| Route | Expected `Content-Type` | Payload / Verification Invariant |
| :--- | :--- | :--- |
| `/` | `text/html; charset=utf-8` | Canonical `https://bandarabdulrab.dev/`, 4 `hreflang` alternates, `Person` JSON-LD, `0` Arabic font refs, `0` raw email |
| `/projects/kedai-paradise-pos` | `text/html; charset=utf-8` | `CreativeWork` JSON-LD (`inLanguage: en`), `/og/kedai-paradise-pos.png` |
| `/projects/kharismart-android-pos` | `text/html; charset=utf-8` | `CreativeWork` JSON-LD (`inLanguage: en`), `/og/kharismart-android-pos.png` |
| `/projects/mediaverse` | `text/html; charset=utf-8` | `CreativeWork` JSON-LD (`inLanguage: en`), `/images/mediaverse-architecture.svg` |
| `/projects/slinga-flood-ews` | `text/html; charset=utf-8` | `CreativeWork` JSON-LD (`inLanguage: en`), unpublished coursework manuscript wording |
| `/projects/k24klik-flutter-redesign` | `text/html; charset=utf-8` | `CreativeWork` JSON-LD (`inLanguage: en`), `/images/k24klik-system-plate.svg` |
| `/projects/godot-gamedev-exhibition` | `text/html; charset=utf-8` | `CreativeWork` JSON-LD (`inLanguage: en`), `/og/godot-gamedev-exhibition.png` |
| `/id` & `/id/projects/<slug>` (`7` routes) | `text/html; charset=utf-8` | `lang="id" dir="ltr"`, self-canonical + 4 `hreflang`, `og:locale=id_ID`, `(EN)` PDF labels, `0` Arabic font refs |
| `/ar` & `/ar/projects/<slug>` (`7` routes) | `text/html; charset=utf-8` | `lang="ar" dir="rtl"`, self-canonical + 4 `hreflang`, `og:locale=ar_SA`, conditional `IBM Plex Sans Arabic`, `letter-spacing: 0px`, `(EN)` PDF labels |
| `/docs/Bandar_Abdulrab_Resume.pdf` | `application/pdf` | `%PDF-` header, renders inline in Chrome/Firefox/Safari |
| `/docs/Bandar_Abdulrab_CV.pdf` | `application/pdf` | `%PDF-` header, renders inline in Chrome/Firefox/Safari |
| `/og-card.png` | `image/png` | Deterministic `1200×630` PNG (`IHDR` verified) |

Secondary static artifacts verified on every build:
- 6 per-project `1200×630` PNGs: `/og/<slug>.png`
- `/robots.txt` (`text/plain`), `/sitemap.xml` (`application/xml`, `21` indexable URLs with `xmlns:xhtml` alternates), and `/404.html` (HTTP `404`, `noindex, nofollow`, zero `hreflang`, switcher falls back to `/`, `/id`, `/ar`)

---

## 3. Pre-Merge & Post-Deploy Verification Checklist

Execute on the **Vercel Preview URL** before merging to `main`, and spot-check on `https://bandarabdulrab.dev` immediately after production promotion:

1. **HTTP Status, Zero Redirects & Security Headers (`vercel.json`):**
   - Confirm `200 OK` (no `301`/`302`/`308` redirect) on all 10 preserved EN routes, `/id`, `/ar`, `/id/projects/slinga-flood-ews`, `/ar/projects/slinga-flood-ews`, and `404` on `/this-route-does-not-exist`.
   - Confirm `Content-Security-Policy` (zero `'unsafe-inline'`, `upgrade-insecure-requests`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin`.
   - Confirm `/_astro/*` responses carry `Cache-Control: public, max-age=31536000, immutable` while HTML, `/docs/*.pdf`, and `/og-card.png` do **not** carry `immutable`.
2. **Inline PDF Viewer Compatibility:**
   - Open `/docs/Bandar_Abdulrab_Resume.pdf` and `/docs/Bandar_Abdulrab_CV.pdf` directly in Chrome, Firefox, and Safari to confirm inline rendering works under production CSP (`object-src 'none'`; `frame-ancestors 'none'`).
3. **Trilingual Interactive, RTL & Conditional Font Smoke:**
   - Switch `EN → ID → AR` via the header switcher on `/` and `/projects/slinga-flood-ews`; verify single-row Arabic desktop header, `Plus Jakarta Sans` on `Bandar Abdulrab`, connected `IBM Plex Sans Arabic` ligatures, and clean RTL bidi rendering (`1.38 ± 0.60 سم`, `~530–570 ألف روبية`, `(-39.2%)`, `≥ 90`).
   - Toggle Dark/Light mode across locale transitions and reload (confirm zero FOUC).
   - Open `Ctrl/Cmd+K` Command Palette on `/ar`, verify Arabic-normalized search (`السيره`, `فيضانات`, `المظهر`), `Copy Email`, and `Esc` focus restoration.
   - Verify DevTools Network (`0` third-party requests; `0` `ibm-plex-sans-arabic` requests on `/` & `/id`), Console (`0` errors/warnings, `0` CSP violations), and Application (`0` cookies).
4. **Social Preview & Performance:**
   - Verify `https://bandarabdulrab.dev/og-card.png` and localized `/id` + `/ar` social metadata (`og:locale`, `og:title`, canonical EN `og:image`) in social debuggers (LinkedIn Post Inspector / OpenGraph preview).
   - Run local `npm run audit:lighthouse` (`22` Mobile & Desktop audits: `>= 95` Perf/A11y/BP/SEO, `CLS = 0.000`).

---

## 4. Incident Playbook: Broken Production Deploy or Header Regression

### Step 1 — Instant Rollback (< 60 Seconds, Zero Git Rewriting)
1. **Vercel Instant Rollback (Primary):**
   - Open Vercel Dashboard → Project `portfolio` → **Deployments**.
   - Locate the last known-good Production deployment (including the verified V1 production baseline at Git commit `cbc9567`, or the legacy v1 archive at `da52a11`).
   - Click **⋮ → Instant Rollback** to atomically re-point `bandarabdulrab.dev` to the previous immutable static snapshot.
2. **Git Revert Fallback (Permanent Fix in Repo):**
   - Revert the offending commit cleanly on a branch (`git revert <sha>`), pass `powershell -File scripts/agent/verify.ps1` (or `./scripts/agent/verify.sh`), and merge to `main`. Never force-push `main`.

### Step 2 — Verify Recovery
- Re-check `/`, `/id`, `/ar`, and `/docs/Bandar_Abdulrab_Resume.pdf` via `curl -I https://bandarabdulrab.dev` and confirm `HTTP/2 200` + expected security headers.

---

## 5. Static CDN Failover Plan (Extended Vercel Outage)

Because `astro.config.mjs` enforces pure `output: 'static'` with zero `@astrojs/vercel` runtime adapter, the entire trilingual site is a self-contained `dist/` directory (`~3.5 MiB` raw / `~2.0 MiB` gz, `69` files) portable to any static CDN in minutes:

1. **Build Locally or in CI:**
   ```bash
   ASTRO_TELEMETRY_DISABLED=1 npm ci --ignore-scripts
   ASTRO_TELEMETRY_DISABLED=1 npm run build
   ```
2. **Deploy `dist/` to Standby Static Host (Cloudflare Pages, Netlify, or GitHub Pages):**
   - **Cloudflare Pages / Netlify:** Deploy `dist/` and translate `vercel.json` headers into `public/_headers`:
     ```text
     /*
       Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
       Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
       X-Content-Type-Options: nosniff
       X-Frame-Options: DENY
       Referrer-Policy: strict-origin-when-cross-origin
       Permissions-Policy: camera=(), microphone=(), geolocation=()
       Cross-Origin-Opener-Policy: same-origin

     /_astro/*
       Cache-Control: public, max-age=31536000, immutable
     ```
   - Ensure clean URLs (extensionless `/id`, `/ar`, `/projects/<slug>`, `/{id,ar}/projects/<slug>`) and custom `404.html` are enabled.
3. **DNS Cutover (Only Upon Explicit Owner Decision):**
   - Only switch Rumahweb DNS records if Vercel's outage exceeds acceptable downtime (see Section 6).

---

## 6. Rumahweb DNS & Vercel Domain Invariants

- **Strict Preservation Rule:** Never modify Rumahweb DNS records (`A` / `ALIAS` / `CNAME` / `TXT`) or Vercel custom domain bindings (`bandarabdulrab.dev` + `www.bandarabdulrab.dev` `308` redirect) during routine deployments or code refactors.
- **HSTS Preload Caution:** `Strict-Transport-Security` declares `max-age=63072000; includeSubDomains; preload`. Any failover host MUST serve a valid TLS certificate for `bandarabdulrab.dev` and `www.bandarabdulrab.dev` BEFORE DNS cutover, or browsers will hard-block HTTP fallback.
- **TTL Awareness:** Before any planned registrar/CDN migration, lower Rumahweb record TTL to `300s` at least 24 hours in advance.

---

## 7. External Synthetic Uptime Monitoring Blueprint

Because the site runs no backend health server, monitor availability externally from outside Vercel (e.g., Uptime Kuma, Better Stack, or a scheduled GitHub Actions workflow every 30 minutes):

- **Critical Probes (Alert on non-200, redirect, or header drift):**
  - `GET https://bandarabdulrab.dev/` → `200`, `text/html`, contains `Bandar Abdulrab`, header `content-security-policy` present
  - `GET https://bandarabdulrab.dev/id` → `200`, `text/html`, contains `lang="id"`
  - `GET https://bandarabdulrab.dev/ar` → `200`, `text/html`, contains `lang="ar" dir="rtl"`
  - `GET https://bandarabdulrab.dev/projects/slinga-flood-ews` → `200`, `text/html`
  - `GET https://bandarabdulrab.dev/ar/projects/slinga-flood-ews` → `200`, `text/html`
  - `GET https://bandarabdulrab.dev/docs/Bandar_Abdulrab_Resume.pdf` → `200`, `application/pdf`, starts with `%PDF-`
  - `GET https://bandarabdulrab.dev/docs/Bandar_Abdulrab_CV.pdf` → `200`, `application/pdf`, starts with `%PDF-`
  - `GET https://bandarabdulrab.dev/og-card.png` → `200`, `image/png`, non-empty PNG
- **Weekly Full Contract Sweep:** Verify all `32` contracted HTTP `200 OK` routes (`10` preserved EN + `14` V2 localized HTML + `6` OG PNGs + `/sitemap.xml` + `/robots.txt`) return `200 OK` with zero redirects and TLS certificate expiry is `> 14 days`.

---

## 8. Blameless Postmortem Protocol (Within 48 Hours of Any Incident)

1. Document the UTC timeline (detection, mitigation/rollback, full recovery) and user impact (affected routes/locales/regions).
2. Identify root cause and contributing factors without blame.
3. Land **at least one permanent deterministic guardrail** (Vitest contract assertion, Playwright E2E test, CI check, or header rule) so the failure mode cannot recur.

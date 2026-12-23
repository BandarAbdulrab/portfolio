# bandarabdulrab.dev — Personal Engineering Portfolio

My personal engineering portfolio and digital CV hosted on **Vercel** at **[bandarabdulrab.dev](https://bandarabdulrab.dev)**, built with **Astro** and **Tailwind CSS** for near-zero client JavaScript, instant Edge delivery, WCAG AA accessibility, and effortless maintainability.

---

## Architecture & Tech Stack

- **Framework:** [Astro 5](https://astro.build) (100% static HTML generation — ships zero framework runtime JS to the browser)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com) with class-based **Dark / Light Mode** toggle (zero flash of unstyled theme via inline `<head>` script)
- **Assets:** All project screenshots compressed to lightweight **WebP** (`6–89 KB` each) + crisp inline/static SVG architecture previews
- **Hosting & CI/CD:** GitHub → **Vercel Edge Network** (automatic production deploys on every push to `main`, HTTPS enforced)
- **Domain:** `bandarabdulrab.dev` (DNS pointed to Vercel)

---

## Non-Functional Requirements (NFR) Priority Matrix

Engineering discipline starts with explicitly prioritizing quality attributes—and documenting what is intentionally deferred so the system stays lean:

| Tier | NFR | Why It Matters Here | Concrete Implementation | KPI / Target |
| :--- | :--- | :--- | :--- | :--- |
| **Critical** | **Performance** | Recruiters evaluate portfolios in seconds; slow sites lose attention immediately | Static Astro HTML, zero JS framework payload, WebP-compressed images, Vercel Edge CDN | **Lighthouse 95–100** across Performance, Best Practices, SEO; LCP < 1.5 s |
| **Critical** | **Usability & Accessibility** | Clean readability across phones and desktops is the core product | Semantic HTML5 (`main`, `nav`, `article`), skip link, WCAG AA high-contrast light/dark palettes, keyboard focus rings, responsive 375px–1440px | **Zero WCAG AA accessibility warnings** |
| **Critical** | **Security & Privacy** | Static site with zero database, yet still needs clean transport and anti-spam hygiene | Strict HTTP security headers + CSP in `vercel.json`, HTTPS enforced, zero tracking cookies, client-side assembled `mailto:` + copy button | **100% static attack surface**; zero raw email harvesting |
| **High** | **Deployability** | Seamless updates whenever a new project or paper ships | GitHub-connected Vercel CI/CD auto-deploying on `main` push | `git push` → live production **< 60 seconds** |
| **High** | **Maintainability** | Portfolio evolves across internships, thesis, and career milestones | Single typed data file (`src/data/projects.ts`) generates homepage cards and all `/projects/[slug]` case-study pages | Adding or updating a project takes **< 5 minutes** |
| **Medium** | **Portability** | Should deploy cleanly to any static CDN if needed later | Pure static build output (`dist/`) with zero vendor lock-in | Portable to Vercel, Cloudflare Pages, or Netlify with zero code changes |
| **Low / Deferred** | **Scalability, Resilience, Auditability** | No backend state, authentication, or database transactions exist on a static portfolio | Intentionally omitted (no Docker/K8s/backend over-engineering) | Explicitly documented architectural boundary |

---

## Local Development

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Build static production output to dist/
npm run build

# Preview production build locally
npm run preview
```

---

## Updating Projects (e.g., Dec 25 Slinga ML Journal)

All flagship projects, metrics, badges, and supporting labs live in **`src/data/projects.ts`**. Updating a project status or adding a manuscript link takes under 2 minutes and triggers an automatic Vercel rebuild on `git push`.

---

## License

MIT License — © 2026 Bandar Abdulrab

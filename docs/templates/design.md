# UI Design & Anti-Slop Rules (`design.md`)

> Prevents generic AI-generated interfaces. Read before generating or modifying any frontend screen.

## 1. Explicitly Banned AI Clichés ("Stop Using")
- Generic purple/indigo-to-pink gradients, gradient text, neon glows, glossy floating blobs
- Default `Inter` everywhere without deliberate typographic hierarchy
- Fake testimonials, stat vanity banners, emoji in navigation bars, tiny ALL-CAPS labels
- Generic spinning loaders (use **skeleton loaders** matching real layout geometry)
- Non-semantic `<div onClick>` interactive elements (use native `<button>`, `<a>`, `<label>`, `<dialog>`)

## 2. 5 Rules for Dark Mode (Never Just Invert Light Mode)
1. **Skip pure `#000000`:** Base page canvas `#121417` (Light: `#F4F5F8`).
2. **Higher elevation = lighter surface:** Page `#121417` → Card `#1C1F24` → Raised `#262A31` → Sheet/Modal `#30353D`.
3. **Soften white text:** Primary `#E6E8EB` (~87% luminance); secondary muted grey.
4. **Desaturate brand accents** so buttons never visually vibrate against dark surfaces.
5. **WCAG AA Contrast:** Strictly `≥ 4.5:1` for body text, `≥ 3:1` for large text/UI components.

## 3. 9 Laws of UX + High-Craft Polish
- **Jakob's Law:** Use familiar navigation patterns; don't reinvent basic controls.
- **Hick's & Fitts's Laws:** One clear primary CTA per screen, sized generously (`≥ 24×24px`, `44×44px` mobile) within thumb reach.
- **Doherty Threshold (`< 0.4s`):** Skeleton loaders + optimistic UI updates on mutations + undo toasts.
- **Miller's Law & Goal-Gradient:** Split long forms into steps with pre-started progress indicators; keep onboarding CTA coordinates fixed across steps.
- **Precision Details:** Tabular numerals (`font-variant-numeric: tabular-nums`) for tables/prices, balanced headlines (`text-wrap: balance`), purposeful interruptible motion (animate `transform`/`opacity` only; respect `prefers-reduced-motion`).

## 4. Mandatory 10 Normal-User Edge Cases (Verify Every Screen)
1. **Empty states** (helpful CTA, never a blank void)
2. **Slow 3G internet** (skeletons, zero frozen screen)
3. **Offline mid-action** (offline banner + queued retry where safe)
4. **Double-clicking Submit/Pay** (disable button + loading state + backend idempotency key)
5. **200-character overflow text** (max lengths + `truncate` ellipsis)
6. **Wrong inputs** (inline validation on blur + accessible error messages)
7. **Expired session** (silent refresh or clean redirect preserving intent)
8. **Browser Back button mid-form** (no duplicate submit, preserve safe state)
9. **Custom 404 / Error boundary** (friendly message + Home CTA, zero stack traces)
10. **`375px` mobile viewport + large OS accessibility font scaling** (zero horizontal scroll or overlap)

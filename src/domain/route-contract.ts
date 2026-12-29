export const CANONICAL_ORIGIN = 'https://bandarabdulrab.dev' as const;

export const FLAGSHIP_SLUGS = [
  'kedai-paradise-pos',
  'kharismart-android-pos',
  'mediaverse',
  'slinga-flood-ews',
  'k24klik-flutter-redesign',
  'godot-gamedev-exhibition',
] as const;

export type FlagshipSlug = (typeof FLAGSHIP_SLUGS)[number];

export const PROJECT_CATEGORIES = [
  'Full-Stack Web & Security',
  'Native Android (Kotlin)',
  'Cloud & DevOps',
  'IoT, Edge & Machine Learning',
  'Flutter, Firebase & UI/UX',
  'Game Engineering (Godot 4)',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const RESUME_PDF_ROUTE = '/docs/Bandar_Abdulrab_Resume.pdf' as const;
export const CV_PDF_ROUTE = '/docs/Bandar_Abdulrab_CV.pdf' as const;
export const PRIMARY_OG_ROUTE = '/og-card.png' as const;

export function projectRoute(slug: FlagshipSlug): `/projects/${FlagshipSlug}` {
  return `/projects/${slug}`;
}

export function projectOgPath(slug: FlagshipSlug): `/og/${FlagshipSlug}.png` {
  return `/og/${slug}.png`;
}

export const PRESERVED_ROUTES = [
  '/',
  ...FLAGSHIP_SLUGS.map((slug) => projectRoute(slug)),
  RESUME_PDF_ROUTE,
  CV_PDF_ROUTE,
  PRIMARY_OG_ROUTE,
] as const;

export const PER_PROJECT_OG_ROUTES = FLAGSHIP_SLUGS.map((slug) => projectOgPath(slug));

const FLAGSHIP_SLUG_SET: ReadonlySet<string> = new Set(FLAGSHIP_SLUGS);

export function isFlagshipSlug(value: string): value is FlagshipSlug {
  return FLAGSHIP_SLUG_SET.has(value);
}

export function canonicalUrl(routePath: string): string {
  const trimmed = routePath.trim();
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const normalized =
    withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, '') : withLeadingSlash;
  return `${CANONICAL_ORIGIN}${normalized}`;
}

export const CANONICAL_ORIGIN = 'https://bandarabdulrab.dev' as const;

export const SUPPORTED_LOCALES = ['en', 'id', 'ar'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const NON_DEFAULT_LOCALES = ['id', 'ar'] as const;
export type NonDefaultLocale = (typeof NON_DEFAULT_LOCALES)[number];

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

const SUPPORTED_LOCALE_SET: ReadonlySet<string> = new Set(SUPPORTED_LOCALES);
const FLAGSHIP_SLUG_SET: ReadonlySet<string> = new Set(FLAGSHIP_SLUGS);

export function isSupportedLocale(value: string): value is Locale {
  return SUPPORTED_LOCALE_SET.has(value);
}

export function isFlagshipSlug(value: string): value is FlagshipSlug {
  return FLAGSHIP_SLUG_SET.has(value);
}

export function localeHomeRoute(locale: Locale): '/' | '/id' | '/ar' {
  return locale === 'en' ? '/' : `/${locale}`;
}

export function localizedProjectRoute(slug: FlagshipSlug, locale: Locale): string {
  return locale === 'en' ? projectRoute(slug) : `/${locale}${projectRoute(slug)}`;
}

export function localizedSectionHref(sectionId: string, locale: Locale): string {
  const cleanId = sectionId.replace(/^#/, '');
  return `${localeHomeRoute(locale)}#${cleanId}`;
}

export const V2_LOCALIZED_HTML_ROUTES: readonly string[] = [
  '/id',
  '/ar',
  ...FLAGSHIP_SLUGS.map((slug) => localizedProjectRoute(slug, 'id')),
  ...FLAGSHIP_SLUGS.map((slug) => localizedProjectRoute(slug, 'ar')),
];

export const INDEXABLE_HTML_ROUTES: readonly string[] = [
  '/',
  ...FLAGSHIP_SLUGS.map((slug) => projectRoute(slug)),
  ...V2_LOCALIZED_HTML_ROUTES,
];

const HOME_ALTERNATES: Readonly<Record<Locale, string>> = {
  en: '/',
  id: '/id',
  ar: '/ar',
};

function stripQueryHashAndTrailingSlash(rawPath: string): string {
  const withoutHash = rawPath.trim().split('#')[0] ?? '';
  const withoutQuery = withoutHash.split('?')[0] ?? '';
  if (withoutQuery.length === 0) {
    return '/';
  }
  const withLeadingSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  return withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, '') : withLeadingSlash;
}

export function getAlternateRoutes(currentPath: string): Readonly<Record<Locale, string>> {
  const normalized = stripQueryHashAndTrailingSlash(currentPath);

  if (normalized === '/' || normalized === '/id' || normalized === '/ar') {
    return HOME_ALTERNATES;
  }

  const projectMatch = /^(?:\/(?:id|ar))?\/projects\/([a-z0-9-]+)$/.exec(normalized);
  const matchedSlug = projectMatch?.[1];
  if (matchedSlug && isFlagshipSlug(matchedSlug)) {
    return {
      en: localizedProjectRoute(matchedSlug, 'en'),
      id: localizedProjectRoute(matchedSlug, 'id'),
      ar: localizedProjectRoute(matchedSlug, 'ar'),
    };
  }

  // Fallback safely (e.g. /404 or unknown path) to canonical locale home routes
  return HOME_ALTERNATES;
}

export function canonicalUrl(routePath: string): string {
  const trimmed = routePath.trim();
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const normalized =
    withLeadingSlash.length > 1 ? withLeadingSlash.replace(/\/+$/, '') : withLeadingSlash;
  return `${CANONICAL_ORIGIN}${normalized}`;
}

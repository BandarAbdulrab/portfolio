import { describe, expect, it } from 'vitest';
import {
  CANONICAL_ORIGIN,
  canonicalUrl,
  FLAGSHIP_SLUGS,
  getAlternateRoutes,
  INDEXABLE_HTML_ROUTES,
  isFlagshipSlug,
  isSupportedLocale,
  localeHomeRoute,
  localizedProjectRoute,
  localizedSectionHref,
  NON_DEFAULT_LOCALES,
  PER_PROJECT_OG_ROUTES,
  PRESERVED_ROUTES,
  PROJECT_CATEGORIES,
  projectOgPath,
  projectRoute,
  SUPPORTED_LOCALES,
  V2_LOCALIZED_HTML_ROUTES,
} from '../../src/domain/route-contract.js';

describe('route-contract', () => {
  it('pins the canonical apex origin', () => {
    expect(CANONICAL_ORIGIN).toBe('https://bandarabdulrab.dev');
  });

  it('defines the exact 6 canonical flagship slugs in order', () => {
    expect(FLAGSHIP_SLUGS).toEqual([
      'kedai-paradise-pos',
      'kharismart-android-pos',
      'mediaverse',
      'slinga-flood-ews',
      'k24klik-flutter-redesign',
      'godot-gamedev-exhibition',
    ]);
  });

  it('defines the exact 6 canonical project categories', () => {
    expect(PROJECT_CATEGORIES).toEqual([
      'Full-Stack Web & Security',
      'Native Android (Kotlin)',
      'Cloud & DevOps',
      'IoT, Edge & Machine Learning',
      'Flutter, Firebase & UI/UX',
      'Game Engineering (Godot 4)',
    ]);
  });

  it('locks all 10 mandatory preserved public URLs without trailing slashes', () => {
    expect(PRESERVED_ROUTES).toEqual([
      '/',
      '/projects/kedai-paradise-pos',
      '/projects/kharismart-android-pos',
      '/projects/mediaverse',
      '/projects/slinga-flood-ews',
      '/projects/k24klik-flutter-redesign',
      '/projects/godot-gamedev-exhibition',
      '/docs/Bandar_Abdulrab_Resume.pdf',
      '/docs/Bandar_Abdulrab_CV.pdf',
      '/og-card.png',
    ]);

    expect(new Set(PRESERVED_ROUTES).size).toBe(10);
    for (const route of PRESERVED_ROUTES) {
      expect(route.startsWith('/')).toBe(true);
      if (route !== '/') {
        expect(route.endsWith('/')).toBe(false);
      }
    }
  });

  it('derives per-project routes, OG image paths, and canonical URLs consistently', () => {
    expect(PER_PROJECT_OG_ROUTES).toEqual(FLAGSHIP_SLUGS.map((slug) => `/og/${slug}.png`));

    for (const slug of FLAGSHIP_SLUGS) {
      expect(projectRoute(slug)).toBe(`/projects/${slug}`);
      expect(projectOgPath(slug)).toBe(`/og/${slug}.png`);
    }

    expect(canonicalUrl('/')).toBe('https://bandarabdulrab.dev/');
    expect(canonicalUrl('/projects/mediaverse')).toBe(
      'https://bandarabdulrab.dev/projects/mediaverse',
    );
    expect(canonicalUrl('/projects/mediaverse/')).toBe(
      'https://bandarabdulrab.dev/projects/mediaverse',
    );
    expect(canonicalUrl('og-card.png')).toBe('https://bandarabdulrab.dev/og-card.png');
  });

  it('validates flagship slugs strictly via isFlagshipSlug', () => {
    for (const slug of FLAGSHIP_SLUGS) {
      expect(isFlagshipSlug(slug)).toBe(true);
    }
    expect(isFlagshipSlug('')).toBe(false);
    expect(isFlagshipSlug('MediaVerse')).toBe(false);
    expect(isFlagshipSlug('unknown-project')).toBe(false);
    expect(isFlagshipSlug('toString')).toBe(false);
  });

  it('defines V2 trilingual locale constants, route builders, and 14 localized / 21 indexable HTML routes', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'id', 'ar']);
    expect(NON_DEFAULT_LOCALES).toEqual(['id', 'ar']);

    expect(isSupportedLocale('en')).toBe(true);
    expect(isSupportedLocale('id')).toBe(true);
    expect(isSupportedLocale('ar')).toBe(true);
    expect(isSupportedLocale('fr')).toBe(false);
    expect(isSupportedLocale('')).toBe(false);

    expect(localeHomeRoute('en')).toBe('/');
    expect(localeHomeRoute('id')).toBe('/id');
    expect(localeHomeRoute('ar')).toBe('/ar');

    expect(localizedProjectRoute('mediaverse', 'en')).toBe('/projects/mediaverse');
    expect(localizedProjectRoute('mediaverse', 'id')).toBe('/id/projects/mediaverse');
    expect(localizedProjectRoute('mediaverse', 'ar')).toBe('/ar/projects/mediaverse');

    expect(localizedSectionHref('systems', 'en')).toBe('/#systems');
    expect(localizedSectionHref('systems', 'id')).toBe('/id#systems');
    expect(localizedSectionHref('systems', 'ar')).toBe('/ar#systems');

    expect(V2_LOCALIZED_HTML_ROUTES).toHaveLength(14);
    expect(new Set(V2_LOCALIZED_HTML_ROUTES).size).toBe(14);
    expect(V2_LOCALIZED_HTML_ROUTES).toContain('/id');
    expect(V2_LOCALIZED_HTML_ROUTES).toContain('/ar');
    for (const slug of FLAGSHIP_SLUGS) {
      expect(V2_LOCALIZED_HTML_ROUTES).toContain(`/id/projects/${slug}`);
      expect(V2_LOCALIZED_HTML_ROUTES).toContain(`/ar/projects/${slug}`);
    }
    for (const route of V2_LOCALIZED_HTML_ROUTES) {
      expect(route.startsWith('/')).toBe(true);
      expect(route.endsWith('/')).toBe(false);
    }

    expect(INDEXABLE_HTML_ROUTES).toHaveLength(21);
    expect(new Set(INDEXABLE_HTML_ROUTES).size).toBe(21);
  });

  it('computes reciprocal alternate routes for home, case studies, and safe /404 fallbacks', () => {
    for (const homePath of ['/', '/id', '/ar', '/id/', '/ar/?ref=1#systems']) {
      expect(getAlternateRoutes(homePath)).toEqual({
        en: '/',
        id: '/id',
        ar: '/ar',
      });
    }

    for (const casePath of [
      '/projects/slinga-flood-ews',
      '/id/projects/slinga-flood-ews',
      '/ar/projects/slinga-flood-ews/',
      '/ar/projects/slinga-flood-ews#metrics',
    ]) {
      expect(getAlternateRoutes(casePath)).toEqual({
        en: '/projects/slinga-flood-ews',
        id: '/id/projects/slinga-flood-ews',
        ar: '/ar/projects/slinga-flood-ews',
      });
    }

    for (const fallbackPath of [
      '/404',
      '/unknown',
      '/projects/not-real',
      '/id/projects/fake',
      '',
    ]) {
      expect(getAlternateRoutes(fallbackPath)).toEqual({
        en: '/',
        id: '/id',
        ar: '/ar',
      });
    }
  });
});

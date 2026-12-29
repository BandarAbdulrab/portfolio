import { describe, expect, it } from 'vitest';
import {
  CANONICAL_ORIGIN,
  canonicalUrl,
  FLAGSHIP_SLUGS,
  isFlagshipSlug,
  PER_PROJECT_OG_ROUTES,
  PRESERVED_ROUTES,
  PROJECT_CATEGORIES,
  projectOgPath,
  projectRoute,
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
});

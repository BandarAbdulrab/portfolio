import { createHash } from 'node:crypto';
import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';
import { scanTextForGuardrailViolations } from '../../src/domain/content-guardrails.js';
import { getUiCopy } from '../../src/domain/i18n/index.js';
import { parsePngDimensions } from '../../src/domain/og-template.js';
import {
  CANONICAL_ORIGIN,
  CV_PDF_ROUTE,
  canonicalUrl,
  FLAGSHIP_SLUGS,
  getAlternateRoutes,
  INDEXABLE_HTML_ROUTES,
  type Locale,
  localeHomeRoute,
  localizedProjectRoute,
  PER_PROJECT_OG_ROUTES,
  PRESERVED_ROUTES,
  PRIMARY_OG_ROUTE,
  projectOgPath,
  RESUME_PDF_ROUTE,
  SUPPORTED_LOCALES,
  V2_LOCALIZED_HTML_ROUTES,
} from '../../src/domain/route-contract.js';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');

function routeToDistFile(route: string): string {
  if (route === '/') {
    return path.join(DIST_DIR, 'index.html');
  }
  const rel = route.replace(/^\/+/, '');
  if (path.extname(rel)) {
    return path.join(DIST_DIR, rel);
  }
  return path.join(DIST_DIR, rel, 'index.html');
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function listFilesRecursive(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFilesRecursive(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

function extractHtmlLangAndDir(html: string): { lang: string | null; dir: string | null } {
  const tagMatch = html.match(/<html\s+[^>]*>/i);
  if (!tagMatch) {
    return { lang: null, dir: null };
  }
  const tag = tagMatch[0];
  const langMatch = tag.match(/\blang=["']([^"']*)["']/i);
  const dirMatch = tag.match(/\bdir=["']([^"']*)["']/i);
  return {
    lang: langMatch?.[1] ?? null,
    dir: dirMatch?.[1] ?? null,
  };
}

function extractMetaContent(
  html: string,
  attrName: 'name' | 'property',
  key: string,
): string | null {
  const regex = new RegExp(
    `<meta\\s+[^>]*${attrName}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`,
    'i',
  );
  const tagMatch = html.match(regex);
  if (!tagMatch) {
    return null;
  }
  const contentMatch = tagMatch[0].match(/\bcontent=["']([^"']*)["']/i);
  return contentMatch?.[1] ?? null;
}

function extractAllMetaContents(
  html: string,
  attrName: 'name' | 'property',
  key: string,
): string[] {
  const regex = new RegExp(
    `<meta\\s+[^>]*${attrName}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`,
    'gi',
  );
  const values: string[] = [];
  for (const tagMatch of html.matchAll(regex)) {
    const contentMatch = tagMatch[0].match(/\bcontent=["']([^"']*)["']/i);
    if (contentMatch?.[1] !== undefined) {
      values.push(contentMatch[1]);
    }
  }
  return values;
}

function extractCanonicalHref(html: string): string | null {
  const tagMatch = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*>/i);
  if (!tagMatch) {
    return null;
  }
  const hrefMatch = tagMatch[0].match(/\bhref=["']([^"']*)["']/i);
  return hrefMatch?.[1] ?? null;
}

function extractHreflangLinks(html: string): Array<{ hreflang: string; href: string }> {
  const results: Array<{ hreflang: string; href: string }> = [];
  for (const tagMatch of html.matchAll(/<link\s+[^>]*rel=["']alternate["'][^>]*>/gi)) {
    const tag = tagMatch[0];
    const hreflangMatch = tag.match(/\bhreflang=["']([^"']*)["']/i);
    const hrefMatch = tag.match(/\bhref=["']([^"']*)["']/i);
    if (hreflangMatch?.[1] && hrefMatch?.[1]) {
      results.push({ hreflang: hreflangMatch[1], href: hrefMatch[1] });
    }
  }
  return results;
}

function extractFontPreloadHrefs(html: string): string[] {
  const hrefs: string[] = [];
  for (const tagMatch of html.matchAll(/<link\s+[^>]*rel=["']preload["'][^>]*>/gi)) {
    const tag = tagMatch[0];
    if (!/\bas=["']font["']/i.test(tag)) {
      continue;
    }
    const hrefMatch = tag.match(/\bhref=["']([^"']*)["']/i);
    if (hrefMatch?.[1]) {
      hrefs.push(hrefMatch[1]);
    }
  }
  return hrefs;
}

function extractStylesheetHrefs(html: string): string[] {
  const hrefs: string[] = [];
  for (const tagMatch of html.matchAll(/<link\s+[^>]*rel=["']stylesheet["'][^>]*>/gi)) {
    const hrefMatch = tagMatch[0].match(/\bhref=["']([^"']*)["']/i);
    if (hrefMatch?.[1]) {
      hrefs.push(hrefMatch[1]);
    }
  }
  return hrefs;
}

function extractJsonLdBlocks(html: string): Record<string, unknown>[] {
  const matches = html.matchAll(
    /<script\s+[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  const blocks: Record<string, unknown>[] = [];
  for (const match of matches) {
    const raw = (match[1] ?? '').trim();
    blocks.push(JSON.parse(raw) as Record<string, unknown>);
  }
  return blocks;
}

describe('Production dist/ Contract — 32 HTTP 200 Routes, Conditional Arabic Fonts, Reciprocal hreflang SEO & Zero Raw Email', () => {
  it('emits all 32 HTTP 200 routes (10 preserved + 14 V2 localized HTML + 6 OG PNGs + robots.txt + sitemap.xml), 404.html, and valid PDF headers', async () => {
    const http200Routes = [
      ...PRESERVED_ROUTES,
      ...V2_LOCALIZED_HTML_ROUTES,
      ...PER_PROJECT_OG_ROUTES,
      '/robots.txt',
      '/sitemap.xml',
    ];

    expect(new Set(http200Routes).size).toBe(32);

    const requiredRoutes = [...http200Routes, '/404.html'];
    const missing: string[] = [];
    for (const route of requiredRoutes) {
      const target = routeToDistFile(route);
      if (!(await fileExists(target))) {
        missing.push(route);
      }
    }
    expect(missing).toEqual([]);

    for (const pdfRoute of [RESUME_PDF_ROUTE, CV_PDF_ROUTE]) {
      const bytes = await readFile(routeToDistFile(pdfRoute));
      expect(bytes.subarray(0, 5).toString('ascii'), `Invalid PDF header in ${pdfRoute}`).toBe(
        '%PDF-',
      );
    }
  });

  it('emits valid, unique 1200x630 raster PNGs for /og-card.png and all 6 /og/<slug>.png cards', async () => {
    const ogRoutes = [PRIMARY_OG_ROUTE, ...PER_PROJECT_OG_ROUTES];
    const digests = new Set<string>();

    for (const ogRoute of ogRoutes) {
      const filePath = routeToDistFile(ogRoute);
      const bytes = await readFile(filePath);
      expect(bytes.byteLength, `${ogRoute} PNG too small`).toBeGreaterThan(4_000);
      expect(bytes.byteLength, `${ogRoute} PNG too large`).toBeLessThan(500_000);

      const header = parsePngDimensions(bytes);
      expect(header.isPng, `${ogRoute} missing PNG magic bytes`).toBe(true);
      expect(header.isIhdr, `${ogRoute} missing IHDR chunk`).toBe(true);
      expect(header.width, `${ogRoute} width must be 1200`).toBe(1200);
      expect(header.height, `${ogRoute} height must be 630`).toBe(630);

      digests.add(createHash('sha256').update(bytes).digest('hex'));
    }

    expect(digests.size).toBe(ogRoutes.length);
  });

  it('emits exact lang/dir, self-canonical, 4 reciprocal hreflang links, og:locale + alternates, canonical EN og:image, and localized JSON-LD across all 21 indexable HTML pages (omitting canonical/hreflang/JSON-LD on /404)', async () => {
    const hreflangGraph = new Map<string, Map<string, string>>();

    for (const locale of SUPPORTED_LOCALES) {
      const copy = getUiCopy(locale);
      const expectedAlternateOgLocales = SUPPORTED_LOCALES.filter((loc) => loc !== locale).map(
        (loc) => getUiCopy(loc).seo.ogLocale,
      );

      // 1. Localized Home route (/, /id, /ar)
      const homeRoute = localeHomeRoute(locale);
      const homeCanonical = canonicalUrl(homeRoute);
      const homeHtml = await readFile(routeToDistFile(homeRoute), 'utf8');

      const expectedBrandName = locale === 'ar' ? 'بندر عبدالرب' : 'Bandar Abdulrab';
      expect(extractHtmlLangAndDir(homeHtml), `lang/dir on ${homeRoute}`).toEqual({
        lang: locale,
        dir: copy.dir,
      });
      expect(extractCanonicalHref(homeHtml), `canonical on ${homeRoute}`).toBe(homeCanonical);
      expect(extractMetaContent(homeHtml, 'property', 'og:type')).toBe('website');
      expect(extractMetaContent(homeHtml, 'property', 'og:site_name')).toBe(expectedBrandName);
      expect(extractMetaContent(homeHtml, 'property', 'og:locale')).toBe(copy.seo.ogLocale);
      expect(extractAllMetaContents(homeHtml, 'property', 'og:locale:alternate')).toEqual(
        expectedAlternateOgLocales,
      );
      expect(extractMetaContent(homeHtml, 'property', 'og:url')).toBe(homeCanonical);
      expect(extractMetaContent(homeHtml, 'property', 'og:image')).toBe(
        canonicalUrl(PRIMARY_OG_ROUTE),
      );
      expect(extractMetaContent(homeHtml, 'property', 'og:image:type')).toBe('image/png');
      expect(extractMetaContent(homeHtml, 'property', 'og:image:width')).toBe('1200');
      expect(extractMetaContent(homeHtml, 'property', 'og:image:height')).toBe('630');
      expect(extractMetaContent(homeHtml, 'property', 'og:image:alt')?.length).toBeGreaterThan(10);
      expect(extractMetaContent(homeHtml, 'name', 'twitter:card')).toBe('summary_large_image');
      expect(extractMetaContent(homeHtml, 'name', 'twitter:image')).toBe(
        canonicalUrl(PRIMARY_OG_ROUTE),
      );

      // Home cards use optimized /images/thumbs/*.webp while portrait stays /images/portrait.webp
      for (const thumbFile of [
        'kedai-dashboard.webp',
        'kharismart-handover.webp',
        'slinga-exhibition.webp',
        'k24klik-live-app.webp',
        'godot-breachpoint.webp',
        'security-stego.webp',
        'habit-dashboard.webp',
      ]) {
        expect(homeHtml, `${homeRoute} must serve /images/thumbs/${thumbFile}`).toContain(
          `/images/thumbs/${thumbFile}`,
        );
      }

      const homeAlts = getAlternateRoutes(homeRoute);
      const homeHreflangs = extractHreflangLinks(homeHtml);
      expect(homeHreflangs, `hreflang links on ${homeRoute}`).toEqual([
        { hreflang: 'en', href: canonicalUrl(homeAlts.en) },
        { hreflang: 'id', href: canonicalUrl(homeAlts.id) },
        { hreflang: 'ar', href: canonicalUrl(homeAlts.ar) },
        { hreflang: 'x-default', href: canonicalUrl(homeAlts.en) },
      ]);
      hreflangGraph.set(
        homeCanonical,
        new Map(homeHreflangs.map((item) => [item.hreflang, item.href])),
      );

      const homeJsonLd = extractJsonLdBlocks(homeHtml);
      expect(homeJsonLd.length, `JSON-LD count on ${homeRoute}`).toBe(1);
      const person = homeJsonLd[0];
      expect(person?.['@context']).toBe('https://schema.org');
      expect(person?.['@type']).toBe('Person');
      expect(person?.name).toBe(expectedBrandName);
      if (locale === 'ar') {
        expect(person?.alternateName).toEqual([
          'بندر قائد احمد عبدالرب',
          'Bandar Abdulrab',
          'Bandar Qaid Ahmed Abdulrab',
        ]);
      } else {
        expect(person?.alternateName).toBe('Bandar Qaid Ahmed Abdulrab');
      }
      expect(person?.url).toBe(homeCanonical);
      expect(person?.jobTitle).toBe(copy.seo.jobTitle);
      expect(person?.knowsLanguage).toEqual([...copy.seo.knowsLanguages]);
      expect(person?.email).toBeUndefined();
      expect(person?.telephone).toBeUndefined();
      expect(Array.isArray(person?.sameAs)).toBe(true);
      expect(JSON.stringify(person)).not.toContain('mailto:');

      // 2. All 6 localized Flagship Case Study routes
      for (const slug of FLAGSHIP_SLUGS) {
        const route = localizedProjectRoute(slug, locale);
        const expectedCanonical = canonicalUrl(route);
        const expectedOgImage = canonicalUrl(projectOgPath(slug));
        const html = await readFile(routeToDistFile(route), 'utf8');

        expect(extractHtmlLangAndDir(html), `lang/dir on ${route}`).toEqual({
          lang: locale,
          dir: copy.dir,
        });
        expect(extractCanonicalHref(html), `canonical on ${route}`).toBe(expectedCanonical);
        expect(extractMetaContent(html, 'property', 'og:type'), `og:type on ${route}`).toBe(
          'article',
        );
        expect(extractMetaContent(html, 'property', 'og:locale'), `og:locale on ${route}`).toBe(
          copy.seo.ogLocale,
        );
        expect(
          extractAllMetaContents(html, 'property', 'og:locale:alternate'),
          `og:locale:alternate on ${route}`,
        ).toEqual(expectedAlternateOgLocales);
        expect(extractMetaContent(html, 'property', 'og:url'), `og:url on ${route}`).toBe(
          expectedCanonical,
        );
        expect(extractMetaContent(html, 'property', 'og:image'), `og:image on ${route}`).toBe(
          expectedOgImage,
        );
        expect(extractMetaContent(html, 'property', 'og:image:width')).toBe('1200');
        expect(extractMetaContent(html, 'property', 'og:image:height')).toBe('630');
        expect(extractMetaContent(html, 'name', 'twitter:card')).toBe('summary_large_image');
        expect(extractMetaContent(html, 'name', 'twitter:image')).toBe(expectedOgImage);

        const alts = getAlternateRoutes(route);
        const hreflangs = extractHreflangLinks(html);
        expect(hreflangs, `hreflang links on ${route}`).toEqual([
          { hreflang: 'en', href: canonicalUrl(alts.en) },
          { hreflang: 'id', href: canonicalUrl(alts.id) },
          { hreflang: 'ar', href: canonicalUrl(alts.ar) },
          { hreflang: 'x-default', href: canonicalUrl(alts.en) },
        ]);
        hreflangGraph.set(
          expectedCanonical,
          new Map(hreflangs.map((item) => [item.hreflang, item.href])),
        );

        const blocks = extractJsonLdBlocks(html);
        expect(blocks.length, `JSON-LD count on ${route}`).toBe(1);
        expect(blocks[0]?.['@type']).toBe('CreativeWork');
        expect(blocks[0]?.inLanguage).toBe(locale);
        expect(blocks[0]?.url).toBe(expectedCanonical);
        expect(blocks[0]?.image).toBe(expectedOgImage);
        expect(JSON.stringify(blocks[0])).not.toContain('mailto:');
      }
    }

    // Verify full hreflang reciprocity across all 21 indexable pages
    expect(hreflangGraph.size).toBe(INDEXABLE_HTML_ROUTES.length);
    for (const [sourceUrl, targets] of hreflangGraph.entries()) {
      const sourceLocale: Locale = sourceUrl.startsWith(`${CANONICAL_ORIGIN}/ar`)
        ? 'ar'
        : sourceUrl.startsWith(`${CANONICAL_ORIGIN}/id`)
          ? 'id'
          : 'en';
      expect(targets.get(sourceLocale), `Self hreflang missing on ${sourceUrl}`).toBe(sourceUrl);
      expect(targets.get('x-default'), `x-default must point to EN on ${sourceUrl}`).toBe(
        targets.get('en'),
      );

      for (const targetLocale of SUPPORTED_LOCALES) {
        const targetUrl = targets.get(targetLocale);
        expect(targetUrl, `Missing ${targetLocale} alternate on ${sourceUrl}`).toBeTruthy();
        const reciprocal = targetUrl ? hreflangGraph.get(targetUrl) : undefined;
        expect(reciprocal, `Target ${targetUrl} missing from indexable graph`).toBeDefined();
        expect(
          reciprocal?.get(sourceLocale),
          `Non-reciprocal hreflang between ${sourceUrl} and ${targetUrl}`,
        ).toBe(sourceUrl);
      }
    }

    // 404.html must declare noindex and omit canonical, hreflang, and JSON-LD
    const notFoundHtml = await readFile(path.join(DIST_DIR, '404.html'), 'utf8');
    expect(extractMetaContent(notFoundHtml, 'name', 'robots')).toBe('noindex, nofollow');
    expect(extractCanonicalHref(notFoundHtml)).toBeNull();
    expect(extractHreflangLinks(notFoundHtml)).toEqual([]);
    expect(extractJsonLdBlocks(notFoundHtml)).toEqual([]);
  });

  it('enforces conditional Arabic font isolation: 0 Arabic font/CSS refs on EN & ID pages, 0 Latin display/sans preloads on AR pages, and Arabic CSS + WOFF2 preloads on /ar/**', async () => {
    const latinRoutes = [
      '/',
      ...FLAGSHIP_SLUGS.map((slug) => localizedProjectRoute(slug, 'en')),
      '/id',
      ...FLAGSHIP_SLUGS.map((slug) => localizedProjectRoute(slug, 'id')),
      '/404.html',
    ];
    const arabicRoutes = [
      '/ar',
      ...FLAGSHIP_SLUGS.map((slug) => localizedProjectRoute(slug, 'ar')),
    ];

    for (const route of latinRoutes) {
      const html = await readFile(routeToDistFile(route), 'utf8');
      expect(html, `Forbidden ibm-plex-sans-arabic in ${route} HTML`).not.toMatch(
        /ibm-plex-sans-arabic/i,
      );
      expect(html, `Forbidden arabic-fonts ref in ${route} HTML`).not.toMatch(/arabic-fonts/i);

      const preloads = extractFontPreloadHrefs(html);
      expect(
        preloads.some((href) => href.includes('instrument-serif')),
        `Missing Instrument Serif preload on ${route}`,
      ).toBe(true);
      expect(
        preloads.some((href) => href.includes('plus-jakarta-sans')),
        `Missing Plus Jakarta Sans preload on ${route}`,
      ).toBe(true);
      expect(
        preloads.some((href) => href.includes('jetbrains-mono')),
        `Missing JetBrains Mono preload on ${route}`,
      ).toBe(true);
      expect(
        preloads.some((href) => href.includes('ibm-plex-sans-arabic')),
        `Forbidden Arabic preload on ${route}`,
      ).toBe(false);

      const stylesheets = extractStylesheetHrefs(html);
      expect(stylesheets.length, `Missing linked stylesheet on ${route}`).toBeGreaterThan(0);
      for (const href of stylesheets) {
        const css = await readFile(routeToDistFile(href), 'utf8');
        expect(css, `Arabic font leaked into stylesheet ${href} loaded by ${route}`).not.toMatch(
          /ibm-plex-sans-arabic|IBM Plex Sans Arabic/i,
        );
      }
    }

    for (const route of arabicRoutes) {
      const html = await readFile(routeToDistFile(route), 'utf8');
      const preloads = extractFontPreloadHrefs(html);

      expect(
        preloads.some((href) => href.includes('ibm-plex-sans-arabic-arabic-400-normal')),
        `Missing Arabic 400 preload on ${route}`,
      ).toBe(true);
      expect(
        preloads.some((href) => href.includes('ibm-plex-sans-arabic-arabic-600-normal')),
        `Missing Arabic 600 preload on ${route}`,
      ).toBe(true);
      expect(
        preloads.some((href) => href.includes('jetbrains-mono')),
        `Missing JetBrains Mono preload on ${route}`,
      ).toBe(true);
      expect(
        preloads.some((href) => href.includes('instrument-serif')),
        `Unused Instrument Serif preload must be suppressed on ${route}`,
      ).toBe(false);
      expect(
        preloads.some((href) => href.includes('plus-jakarta-sans')),
        `Unused Plus Jakarta Sans preload must be suppressed on ${route}`,
      ).toBe(false);

      const stylesheets = extractStylesheetHrefs(html);
      expect(stylesheets.length, `Missing linked stylesheets on ${route}`).toBeGreaterThan(0);
      const combinedCss = (
        await Promise.all(stylesheets.map((href) => readFile(routeToDistFile(href), 'utf8')))
      ).join('\n');

      expect(combinedCss, `Missing IBM Plex Sans Arabic @font-face on ${route}`).toContain(
        'IBM Plex Sans Arabic',
      );
      expect(combinedCss, `Missing Arabic WOFF2 url in CSS for ${route}`).toMatch(
        /ibm-plex-sans-arabic/i,
      );
      expect(combinedCss, `Missing ligature letter-spacing: 0 guard on ${route}`).toMatch(
        /letter-spacing\s*:\s*0/,
      );
    }
  });

  it('emits valid robots.txt and 21-URL multilingual sitemap.xml with xmlns:xhtml reciprocal alternates', async () => {
    const robots = await readFile(path.join(DIST_DIR, 'robots.txt'), 'utf8');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`);

    const sitemap = await readFile(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemap).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
    expect(sitemap).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(sitemap).not.toContain('404');

    const urlBlocks = Array.from(sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)).map(
      (m) => m[1] ?? '',
    );
    expect(urlBlocks.length).toBe(INDEXABLE_HTML_ROUTES.length);

    const expectedLocs = INDEXABLE_HTML_ROUTES.map((route) => canonicalUrl(route));
    const actualLocs: string[] = [];

    for (const block of urlBlocks) {
      const locMatch = block.match(/<loc>([^<]+)<\/loc>/);
      expect(locMatch?.[1], 'Missing <loc> inside <url> block').toBeTruthy();
      const loc = locMatch?.[1] ?? '';
      actualLocs.push(loc);

      const route = loc.slice(CANONICAL_ORIGIN.length) || '/';
      const expectedAlts = getAlternateRoutes(route);
      const xhtmlLinks = Array.from(
        block.matchAll(
          /<xhtml:link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"\s*\/>/g,
        ),
      ).map((m) => ({ hreflang: m[1] ?? '', href: m[2] ?? '' }));

      expect(xhtmlLinks, `xhtml:link alternates for ${loc}`).toEqual([
        { hreflang: 'en', href: canonicalUrl(expectedAlts.en) },
        { hreflang: 'id', href: canonicalUrl(expectedAlts.id) },
        { hreflang: 'ar', href: canonicalUrl(expectedAlts.ar) },
        { hreflang: 'x-default', href: canonicalUrl(expectedAlts.en) },
      ]);
    }

    expect(actualLocs).toEqual(expectedLocs);
  });

  it('guarantees zero raw email literals, zero mailto in static markup, zero inline styles, logical CSS, and zero content guardrail violations across all dist/ files', async () => {
    const allFiles = await listFilesRecursive(DIST_DIR);
    expect(allFiles.length).toBeGreaterThan(32);

    const textExtensions = new Set([
      '.html',
      '.js',
      '.mjs',
      '.json',
      '.xml',
      '.txt',
      '.svg',
      '.css',
    ]);
    const markupExtensions = new Set(['.html', '.json', '.xml', '.txt', '.svg']);

    for (const filePath of allFiles) {
      const ext = path.extname(filePath).toLowerCase();
      if (!textExtensions.has(ext)) {
        continue;
      }

      const rel = path.relative(ROOT, filePath);
      const text = await readFile(filePath, 'utf8');

      expect(containsRawEmail(text), `Raw email leaked in ${rel}`).toBe(false);

      if (markupExtensions.has(ext)) {
        expect(text.toLowerCase(), `Raw mailto: leaked in ${rel}`).not.toContain('mailto:');
        const violations = scanTextForGuardrailViolations(text, rel);
        expect(violations, `Guardrail violations in ${rel}`).toEqual([]);
      }

      if (ext === '.html') {
        expect(text, `Forbidden <style> tag in ${rel}`).not.toMatch(/<style\b/i);
        expect(text, `Forbidden inline style="" in ${rel}`).not.toMatch(/\sstyle\s*=/i);
      }

      if (ext === '.css') {
        expect(text, `Physical directional margin/padding/border in ${rel}`).not.toMatch(
          /\b(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)(?:-[a-z]+)?\s*:/i,
        );
        expect(text, `Physical border-radius corner in ${rel}`).not.toMatch(
          /\bborder-(?:top|bottom)-(?:left|right)-radius\s*:/i,
        );
        expect(text, `Physical text-align left/right in ${rel}`).not.toMatch(
          /\btext-align\s*:\s*(?:left|right)\b/i,
        );
        expect(text, `Physical float/clear left/right in ${rel}`).not.toMatch(
          /\b(?:float|clear)\s*:\s*(?:left|right)\b/i,
        );
      }
    }
  });
});

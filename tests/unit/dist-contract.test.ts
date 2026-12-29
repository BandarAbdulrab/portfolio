import { createHash } from 'node:crypto';
import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';
import { scanTextForGuardrailViolations } from '../../src/domain/content-guardrails.js';
import {
  CANONICAL_ORIGIN,
  CV_PDF_ROUTE,
  canonicalUrl,
  FLAGSHIP_SLUGS,
  PER_PROJECT_OG_ROUTES,
  PRESERVED_ROUTES,
  PRIMARY_OG_ROUTE,
  projectOgPath,
  projectRoute,
  RESUME_PDF_ROUTE,
} from '../../src/domain/route-contract.js';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const PNG_SIGNATURE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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

function readPngHeader(bytes: Uint8Array): {
  readonly isPng: boolean;
  readonly isIhdr: boolean;
  readonly width: number;
  readonly height: number;
} {
  if (bytes.byteLength < 24) {
    return { isPng: false, isIhdr: false, width: 0, height: 0 };
  }

  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      return { isPng: false, isIhdr: false, width: 0, height: 0 };
    }
  }

  const chunkType = String.fromCharCode(
    bytes[12] ?? 0,
    bytes[13] ?? 0,
    bytes[14] ?? 0,
    bytes[15] ?? 0,
  );
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);

  return {
    isPng: true,
    isIhdr: chunkType === 'IHDR',
    width,
    height,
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

function extractCanonicalHref(html: string): string | null {
  const tagMatch = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*>/i);
  if (!tagMatch) {
    return null;
  }
  const hrefMatch = tagMatch[0].match(/\bhref=["']([^"']*)["']/i);
  return hrefMatch?.[1] ?? null;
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

describe('Production dist/ Contract — Routes, 1200x630 Raster OG PNGs, SEO & Zero Raw Email', () => {
  it('emits all 10 preserved routes, 6 per-project OG PNGs, robots.txt, sitemap.xml, and valid PDF headers', async () => {
    const requiredRoutes = [
      ...PRESERVED_ROUTES,
      ...PER_PROJECT_OG_ROUTES,
      '/robots.txt',
      '/sitemap.xml',
      '/404.html',
    ];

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

      const header = readPngHeader(bytes);
      expect(header.isPng, `${ogRoute} missing PNG magic bytes`).toBe(true);
      expect(header.isIhdr, `${ogRoute} missing IHDR chunk`).toBe(true);
      expect(header.width, `${ogRoute} width must be 1200`).toBe(1200);
      expect(header.height, `${ogRoute} height must be 630`).toBe(630);

      digests.add(createHash('sha256').update(bytes).digest('hex'));
    }

    expect(digests.size).toBe(ogRoutes.length);
  });

  it('emits canonical link, per-page OG/Twitter metadata, and clean JSON-LD on / and all 6 case studies', async () => {
    const homeHtml = await readFile(routeToDistFile('/'), 'utf8');
    expect(extractCanonicalHref(homeHtml)).toBe(canonicalUrl('/'));
    expect(extractMetaContent(homeHtml, 'property', 'og:type')).toBe('website');
    expect(extractMetaContent(homeHtml, 'property', 'og:site_name')).toBe('Bandar Abdulrab');
    expect(extractMetaContent(homeHtml, 'property', 'og:url')).toBe(canonicalUrl('/'));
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

    const homeJsonLd = extractJsonLdBlocks(homeHtml);
    expect(homeJsonLd.length).toBe(1);
    const person = homeJsonLd[0];
    expect(person?.['@context']).toBe('https://schema.org');
    expect(person?.['@type']).toBe('Person');
    expect(person?.name).toBe('Bandar Abdulrab');
    expect(person?.url).toBe(canonicalUrl('/'));
    expect(person?.email).toBeUndefined();
    expect(person?.telephone).toBeUndefined();
    expect(Array.isArray(person?.sameAs)).toBe(true);

    for (const slug of FLAGSHIP_SLUGS) {
      const route = projectRoute(slug);
      const html = await readFile(routeToDistFile(route), 'utf8');
      const expectedCanonical = canonicalUrl(route);
      const expectedOgImage = canonicalUrl(projectOgPath(slug));

      expect(extractCanonicalHref(html), `canonical on ${route}`).toBe(expectedCanonical);
      expect(extractMetaContent(html, 'property', 'og:type'), `og:type on ${route}`).toBe(
        'article',
      );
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

      const blocks = extractJsonLdBlocks(html);
      expect(blocks.length, `JSON-LD count on ${route}`).toBe(1);
      expect(blocks[0]?.['@type']).toBe('CreativeWork');
      expect(blocks[0]?.url).toBe(expectedCanonical);
      expect(blocks[0]?.image).toBe(expectedOgImage);
      expect(JSON.stringify(blocks[0])).not.toContain('mailto:');
    }

    // 404.html should declare noindex and omit canonical + JSON-LD
    const notFoundHtml = await readFile(path.join(DIST_DIR, '404.html'), 'utf8');
    expect(extractMetaContent(notFoundHtml, 'name', 'robots')).toBe('noindex, nofollow');
    expect(extractCanonicalHref(notFoundHtml)).toBeNull();
    expect(extractJsonLdBlocks(notFoundHtml)).toEqual([]);
  });

  it('emits valid robots.txt and sitemap.xml listing / and all 6 canonical project routes', async () => {
    const robots = await readFile(path.join(DIST_DIR, 'robots.txt'), 'utf8');
    expect(robots).toContain('User-agent: *');
    expect(robots).toContain('Allow: /');
    expect(robots).toContain(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`);

    const sitemap = await readFile(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(sitemap).toContain('http://www.sitemaps.org/schemas/sitemap/0.9');

    const locs = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
    const expectedLocs = [
      canonicalUrl('/'),
      ...FLAGSHIP_SLUGS.map((slug) => canonicalUrl(projectRoute(slug))),
    ];

    expect(locs).toEqual(expectedLocs);
    expect(sitemap).not.toContain('404');
  });

  it('guarantees zero raw email literals, zero mailto in static markup, zero inline styles, and zero content guardrail violations across all dist/ files', async () => {
    const allFiles = await listFilesRecursive(DIST_DIR);
    expect(allFiles.length).toBeGreaterThan(20);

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
    }
  });
});

import type { APIRoute } from 'astro';
import {
  canonicalUrl,
  getAlternateRoutes,
  INDEXABLE_HTML_ROUTES,
} from '../domain/route-contract.js';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const GET: APIRoute = () => {
  const urlsXml = INDEXABLE_HTML_ROUTES.map((route) => {
    const loc = canonicalUrl(route);
    const isHome = route === '/' || route === '/id' || route === '/ar';
    const priority = isHome ? '1.0' : '0.9';
    const alts = getAlternateRoutes(route);
    const xhtmlLinks = [
      { hreflang: 'en', href: canonicalUrl(alts.en) },
      { hreflang: 'id', href: canonicalUrl(alts.id) },
      { hreflang: 'ar', href: canonicalUrl(alts.ar) },
      { hreflang: 'x-default', href: canonicalUrl(alts.en) },
    ]
      .map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(alt.hreflang)}" href="${escapeXml(alt.href)}" />`,
      )
      .join('\n');

    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      xhtmlLinks,
      '    <changefreq>monthly</changefreq>',
      `    <priority>${priority}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urlsXml}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};

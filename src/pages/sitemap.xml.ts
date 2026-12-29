import type { APIRoute } from 'astro';
import { canonicalUrl, FLAGSHIP_SLUGS, projectRoute } from '../domain/route-contract.js';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export const GET: APIRoute = () => {
  const entries = [
    { loc: canonicalUrl('/'), changefreq: 'monthly', priority: '1.0' },
    ...FLAGSHIP_SLUGS.map((slug) => ({
      loc: canonicalUrl(projectRoute(slug)),
      changefreq: 'monthly',
      priority: '0.9',
    })),
  ];

  const urlsXml = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};

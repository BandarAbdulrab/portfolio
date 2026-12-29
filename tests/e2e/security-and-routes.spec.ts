import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import {
  CANONICAL_ORIGIN,
  CV_PDF_ROUTE,
  FLAGSHIP_SLUGS,
  PER_PROJECT_OG_ROUTES,
  PRESERVED_ROUTES,
  PRIMARY_OG_ROUTE,
  projectRoute,
  RESUME_PDF_ROUTE,
} from '../../src/domain/route-contract.js';

const execFileAsync = promisify(execFile);
const PNG_SIGNATURE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const HTML_CANONICAL_ROUTES = ['/', ...FLAGSHIP_SLUGS.map((slug) => projectRoute(slug))] as const;

const REQUIRED_CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
] as const;

function assertStrictSecurityHeaders(headers: Record<string, string>, label: string): void {
  const csp = headers['content-security-policy'] ?? '';
  for (const directive of REQUIRED_CSP_DIRECTIVES) {
    expect(csp, `${label}: missing CSP directive "${directive}"`).toContain(directive);
  }
  expect(csp, `${label}: CSP must never contain unsafe-inline`).not.toContain('unsafe-inline');
  expect(csp, `${label}: CSP must never contain unsafe-eval`).not.toContain('unsafe-eval');

  expect(headers['strict-transport-security'], `${label}: HSTS header`).toBe(
    'max-age=63072000; includeSubDomains; preload',
  );
  expect(headers['x-content-type-options'], `${label}: X-Content-Type-Options`).toBe('nosniff');
  expect(headers['x-frame-options'], `${label}: X-Frame-Options`).toBe('DENY');
  expect(headers['referrer-policy'], `${label}: Referrer-Policy`).toBe(
    'strict-origin-when-cross-origin',
  );
  expect(headers['permissions-policy'], `${label}: Permissions-Policy`).toBe(
    'camera=(), microphone=(), geolocation=()',
  );
}

function readPngDimensions(bytes: Uint8Array): { isPng: boolean; width: number; height: number } {
  if (bytes.byteLength < 24) {
    return { isPng: false, width: 0, height: 0 };
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      return { isPng: false, width: 0, height: 0 };
    }
  }
  const chunkType = String.fromCharCode(
    bytes[12] ?? 0,
    bytes[13] ?? 0,
    bytes[14] ?? 0,
    bytes[15] ?? 0,
  );
  if (chunkType !== 'IHDR') {
    return { isPng: false, width: 0, height: 0 };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return {
    isPng: true,
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

async function runBudgetCli(
  args: readonly string[],
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  const scriptPath = path.resolve(process.cwd(), 'scripts/check-budgets.mjs');
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [scriptPath, ...args], {
      cwd: process.cwd(),
    });
    return { exitCode: 0, stdout, stderr };
  } catch (error) {
    const err = error as { code?: number | string; stdout?: string; stderr?: string };
    return {
      exitCode: typeof err.code === 'number' ? err.code : 1,
      stdout: err.stdout ?? '',
      stderr: err.stderr ?? '',
    };
  }
}

test.describe('Slice 7: Route Preservation, Strict CSP Option A Headers & JS Performance Budget', () => {
  test('serves all 18 contracted routes with 200 OK, verified MIME/payloads, strict security headers, and enforces 404/405/traversal guards', async ({
    request,
  }) => {
    // Verify raw vercel.json retains upgrade-insecure-requests (stripped only on localhost HTTP)
    const rawVercel = await readFile(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
    expect(rawVercel).toContain('upgrade-insecure-requests');
    expect(rawVercel).not.toContain('unsafe-inline');

    const contractedRoutes = [
      ...PRESERVED_ROUTES,
      ...PER_PROJECT_OG_ROUTES,
      '/robots.txt',
      '/sitemap.xml',
    ] as const;

    expect(contractedRoutes).toHaveLength(18);

    for (const route of contractedRoutes) {
      const response = await request.get(route);
      expect(response.status(), `Expected 200 OK for ${route}`).toBe(200);
      const headers = response.headers();
      assertStrictSecurityHeaders(headers, route);

      const contentType = headers['content-type'] ?? '';
      const body = await response.body();

      if (route === RESUME_PDF_ROUTE || route === CV_PDF_ROUTE) {
        expect(contentType, `${route} Content-Type`).toContain('application/pdf');
        expect(body.subarray(0, 5).toString('ascii'), `${route} %PDF- magic`).toBe('%PDF-');
        expect(body.byteLength, `${route} non-empty PDF`).toBeGreaterThan(10_000);
      } else if (route === PRIMARY_OG_ROUTE || route.startsWith('/og/')) {
        expect(contentType, `${route} Content-Type`).toContain('image/png');
        const png = readPngDimensions(body);
        expect(png, `${route} 1200x630 PNG`).toEqual({ isPng: true, width: 1200, height: 630 });
      } else if (route === '/robots.txt') {
        expect(contentType, `${route} Content-Type`).toContain('text/plain');
        const text = body.toString('utf8');
        expect(text).toContain(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`);
      } else if (route === '/sitemap.xml') {
        expect(contentType, `${route} Content-Type`).toContain('application/xml');
        const text = body.toString('utf8');
        expect(text).toContain('<urlset');
        expect(text).toContain(`${CANONICAL_ORIGIN}/`);
      } else {
        expect(contentType, `${route} Content-Type`).toContain('text/html');
        const html = body.toString('utf8');
        expect(html).toContain('<!DOCTYPE html>');
      }
    }

    // Negative / security boundary routes
    const notFoundRes = await request.get('/this-path-must-not-exist-404');
    expect(notFoundRes.status()).toBe(404);
    assertStrictSecurityHeaders(notFoundRes.headers(), '/404');
    expect(await notFoundRes.text()).toContain('noindex, nofollow');

    const methodNotAllowedRes = await request.post('/');
    expect(methodNotAllowedRes.status()).toBe(405);
    assertStrictSecurityHeaders(methodNotAllowedRes.headers(), 'POST /');

    const traversalRes = await request.get('/%2e%2e/package.json');
    expect(traversalRes.status()).toBe(404);
    assertStrictSecurityHeaders(traversalRes.headers(), 'traversal');
    expect(await traversalRes.text()).not.toContain('bandarabdulrab-portfolio-v2');
  });

  test('loads all 7 canonical HTML routes with 0 console errors/warnings, 0 CSP violations, 0 third-party requests, 0 cookies, and 0px overflow across 360px-1440px', async ({
    page,
    baseURL,
  }) => {
    const consoleIssues: string[] = [];
    const pageErrors: string[] = [];
    const externalRequests: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (baseURL && url.origin !== new URL(baseURL).origin && url.protocol !== 'data:') {
        externalRequests.push(req.url());
      }
    });

    await page.addInitScript(() => {
      window.addEventListener('securitypolicyviolation', (event) => {
        (window as unknown as { __cspViolations?: string[] }).__cspViolations ??= [];
        (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
          `${event.violatedDirective}: ${event.blockedURI}`,
        );
      });
    });

    const viewports = [360, 768, 1280, 1440] as const;

    for (const route of HTML_CANONICAL_ROUTES) {
      await page.setViewportSize({ width: 1440, height: 900 });
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status(), `Expected 200 OK for ${route}`).toBe(200);
      assertStrictSecurityHeaders(response?.headers() ?? {}, route);

      const domAudit = await page.evaluate(() => ({
        inlineStyles: document.querySelectorAll('style').length,
        inlineStyleAttrs: document.querySelectorAll('[style]').length,
        cspViolations: (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
      }));
      expect(domAudit.inlineStyles, `${route}: inline <style>`).toBe(0);
      expect(domAudit.inlineStyleAttrs, `${route}: inline style=""`).toBe(0);
      expect(domAudit.cspViolations, `${route}: CSP violations`).toEqual([]);

      for (const width of viewports) {
        await page.setViewportSize({ width, height: 800 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${route} horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
      }
    }

    const cookies = await page.context().cookies();
    expect(cookies).toEqual([]);
    expect(externalRequests).toEqual([]);
    expect(consoleIssues).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('enforces < 10 KiB gzipped total client JS budget via scripts/check-budgets.mjs and rejects over-budget or empty builds', async () => {
    // 1. Production dist/ must pass strictly under 10 KiB gzipped
    const distResult = await runBudgetCli([]);
    expect(
      distResult.exitCode,
      `check-budgets failed:\n${distResult.stdout}\n${distResult.stderr}`,
    ).toBe(0);
    expect(distResult.stdout).toContain('theme-init.js');
    expect(distResult.stdout).toContain('PASS');

    // 2. Synthetic over-budget directory (> 10 KiB incompressible gzip payload) must fail non-zero
    const overDir = await mkdtemp(path.join(os.tmpdir(), 'portfolio-budget-over-'));
    const emptyDir = await mkdtemp(path.join(os.tmpdir(), 'portfolio-budget-empty-'));
    try {
      const incompressiblePayload = `export const blob = "${randomBytes(14_000).toString('base64')}";\n`;
      await writeFile(path.join(overDir, 'oversized.js'), incompressiblePayload, 'utf8');

      const overResult = await runBudgetCli([overDir]);
      expect(overResult.exitCode).not.toBe(0);
      expect(`${overResult.stdout}\n${overResult.stderr}`).toContain('FAIL');

      // 3. Empty directory (0 JS files) must fail non-zero so missing dist/ builds cannot pass silently
      const emptyResult = await runBudgetCli([emptyDir]);
      expect(emptyResult.exitCode).not.toBe(0);
    } finally {
      await rm(overDir, { recursive: true, force: true });
      await rm(emptyDir, { recursive: true, force: true });
    }
  });
});

import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from '@playwright/test';
import { parsePngDimensions } from '../../src/domain/og-template.js';
import {
  CANONICAL_ORIGIN,
  CV_PDF_ROUTE,
  INDEXABLE_HTML_ROUTES,
  localizedProjectRoute,
  PER_PROJECT_OG_ROUTES,
  PRESERVED_ROUTES,
  PRIMARY_OG_ROUTE,
  projectRoute,
  RESUME_PDF_ROUTE,
  V2_LOCALIZED_HTML_ROUTES,
} from '../../src/domain/route-contract.js';

const execFileAsync = promisify(execFile);

const TARGET_SIZE_ROUTES = [
  '/',
  '/id',
  '/ar',
  projectRoute('slinga-flood-ews'),
  localizedProjectRoute('slinga-flood-ews', 'id'),
  localizedProjectRoute('slinga-flood-ews', 'ar'),
] as const;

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
  expect(headers['cross-origin-opener-policy'], `${label}: Cross-Origin-Opener-Policy`).toBe(
    'same-origin',
  );
}

function sendRawHttpPath(
  baseURL: string,
  rawPath: string,
): Promise<{ statusCode: number; headers: Record<string, string>; body: string }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(baseURL);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: Number(parsed.port || 80),
        path: rawPath,
        method: 'GET',
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => {
          const headers: Record<string, string> = {};
          for (const [key, value] of Object.entries(res.headers)) {
            if (typeof value === 'string') {
              headers[key.toLowerCase()] = value;
            } else if (Array.isArray(value)) {
              headers[key.toLowerCase()] = value.join(', ');
            }
          }
          resolve({
            statusCode: res.statusCode ?? 0,
            headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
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

test.describe('Route Preservation (32 Routes), Strict CSP Option A Headers, WCAG Reflow & JS Performance Budget', () => {
  test('serves all 32 contracted routes with 200 OK (zero redirects), verified MIME/payloads, strict security headers, and enforces 404/405/traversal guards', async ({
    request,
    baseURL,
  }) => {
    // Verify raw vercel.json retains upgrade-insecure-requests (stripped only on localhost HTTP)
    const rawVercel = await readFile(path.resolve(process.cwd(), 'vercel.json'), 'utf8');
    expect(rawVercel).toContain('upgrade-insecure-requests');
    expect(rawVercel).not.toContain('unsafe-inline');

    const contractedRoutes = [
      ...PRESERVED_ROUTES,
      ...V2_LOCALIZED_HTML_ROUTES,
      ...PER_PROJECT_OG_ROUTES,
      '/robots.txt',
      '/sitemap.xml',
    ] as const;

    expect(contractedRoutes).toHaveLength(32);

    for (const route of contractedRoutes) {
      const response = await request.get(route, { maxRedirects: 0 });
      expect(response.status(), `Expected 200 OK (no redirect) for ${route}`).toBe(200);
      const headers = response.headers();
      assertStrictSecurityHeaders(headers, route);

      const contentType = headers['content-type'] ?? '';
      expect(headers['cache-control'] ?? '', `${route} must not be immutable`).not.toContain(
        'immutable',
      );
      const body = await response.body();

      if (route === RESUME_PDF_ROUTE || route === CV_PDF_ROUTE) {
        expect(contentType, `${route} Content-Type`).toContain('application/pdf');
        expect(body.subarray(0, 5).toString('ascii'), `${route} %PDF- magic`).toBe('%PDF-');
        expect(body.byteLength, `${route} non-empty PDF`).toBeGreaterThan(10_000);
      } else if (route === PRIMARY_OG_ROUTE || route.startsWith('/og/')) {
        expect(contentType, `${route} Content-Type`).toContain('image/png');
        const png = parsePngDimensions(body);
        expect(png, `${route} 1200x630 PNG`).toEqual({
          isPng: true,
          isIhdr: true,
          width: 1200,
          height: 630,
        });
      } else if (route === '/robots.txt') {
        expect(contentType, `${route} Content-Type`).toContain('text/plain');
        const text = body.toString('utf8');
        expect(text).toContain(`Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`);
      } else if (route === '/sitemap.xml') {
        expect(contentType, `${route} Content-Type`).toContain('application/xml');
        const text = body.toString('utf8');
        expect(text).toContain('<urlset');
        expect(text).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
        expect(text).toContain(`${CANONICAL_ORIGIN}/`);
        expect(text).toContain(`${CANONICAL_ORIGIN}/id`);
        expect(text).toContain(`${CANONICAL_ORIGIN}/ar`);
        expect(Array.from(text.matchAll(/<url>/g))).toHaveLength(21);
      } else {
        expect(contentType, `${route} Content-Type`).toContain('text/html');
        const html = body.toString('utf8');
        expect(html).toContain('<!DOCTYPE html>');
        if (route === '/ar' || route.startsWith('/ar/')) {
          expect(html, `${route} lang/dir`).toMatch(/<html[^>]*\blang="ar"[^>]*\bdir="rtl"/);
        } else if (route === '/id' || route.startsWith('/id/')) {
          expect(html, `${route} lang/dir`).toMatch(/<html[^>]*\blang="id"[^>]*\bdir="ltr"/);
        } else {
          expect(html, `${route} lang/dir`).toMatch(/<html[^>]*\blang="en"[^>]*\bdir="ltr"/);
        }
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

    // LOW-02: content-hashed /_astro/* assets must carry immutable Cache-Control
    const astroFiles = (await readdir(path.resolve(process.cwd(), 'dist/_astro'))).filter(
      (f) => f.endsWith('.css') || f.endsWith('.js'),
    );
    expect(astroFiles.length).toBeGreaterThan(0);
    const astroAssetPath = `/_astro/${astroFiles[0]}`;
    const astroRes = await request.get(astroAssetPath);
    expect(astroRes.status(), astroAssetPath).toBe(200);
    assertStrictSecurityHeaders(astroRes.headers(), astroAssetPath);
    expect(astroRes.headers()['cache-control'], `${astroAssetPath} Cache-Control`).toBe(
      'public, max-age=31536000, immutable',
    );

    // LOW-03: protocol-relative request line must return 404 with strict security headers and no redirect
    const protocolRelativeRes = await sendRawHttpPath(
      baseURL ?? 'http://127.0.0.1:4321',
      '//evil.example.com',
    );
    expect(protocolRelativeRes.statusCode).toBe(404);
    expect(protocolRelativeRes.headers.location).toBeUndefined();
    assertStrictSecurityHeaders(protocolRelativeRes.headers, '//evil.example.com');
  });

  test('loads all 21 indexable EN/ID/AR HTML routes with 0 console errors/warnings, 0 CSP violations, 0 third-party requests, 0 cookies, and 0px overflow across 360px-1440px', async ({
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

    for (const route of INDEXABLE_HTML_ROUTES) {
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

  test('prevents horizontal overflow at 375px + 200% OS font scaling (32px root) across all 21 EN/ID/AR routes', async ({
    browser,
    baseURL,
  }) => {
    const scaledContext = await browser.newContext({
      viewport: { width: 375, height: 812 },
      ...(baseURL ? { baseURL } : {}),
    });
    const scaledPage = await scaledContext.newPage();
    const cdp = await scaledContext.newCDPSession(scaledPage);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });

    for (const route of INDEXABLE_HTML_ROUTES) {
      const response = await scaledPage.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status(), `200 OK at 200% font scale on ${route}`).toBe(200);

      const metrics = await scaledPage.evaluate(() => ({
        rootFontSize: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(metrics.rootFontSize, `root font size on ${route}`).toBe(32);
      expect(
        metrics.scrollWidth - metrics.innerWidth,
        `${route} horizontal overflow at 375px + 200% OS font scale (scrollWidth=${metrics.scrollWidth}, innerWidth=${metrics.innerWidth})`,
      ).toBeLessThanOrEqual(0);
    }
    await scaledContext.close();
  });

  test('meets WCAG 2.2 SC 2.5.8 >= 24x24px desktop target floor and >= 44px mobile hit height on EN, ID, and AR routes', async ({
    browser,
    baseURL,
  }) => {
    // 1. Desktop (1440x900): every visible interactive control >= 24x24px
    const desktopContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      ...(baseURL ? { baseURL } : {}),
    });
    const desktopPage = await desktopContext.newPage();

    for (const route of TARGET_SIZE_ROUTES) {
      const res = await desktopPage.goto(route, { waitUntil: 'networkidle' });
      expect(res?.status(), `Desktop target-size route ${route}`).toBe(200);

      const undersizedDesktop = await desktopPage.evaluate(() => {
        const controls = Array.from(document.querySelectorAll<HTMLElement>('a[href], button'));
        const failures: Array<{ text: string; width: number; height: number }> = [];
        for (const el of controls) {
          if (el.classList.contains('skip-link') || el.closest('dialog:not([open])')) {
            continue;
          }
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') {
            continue;
          }
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0) {
            continue;
          }
          if (rect.width < 24 || rect.height < 24) {
            failures.push({
              text: (el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 50),
              width: Math.round(rect.width * 10) / 10,
              height: Math.round(rect.height * 10) / 10,
            });
          }
        }
        return failures;
      });

      expect(
        undersizedDesktop,
        `${route}: Desktop interactive controls below 24x24px: ${JSON.stringify(undersizedDesktop)}`,
      ).toEqual([]);
    }
    await desktopContext.close();

    // 2. Mobile (360x800): every visible interactive control >= 44px hit height
    const mobileContext = await browser.newContext({
      viewport: { width: 360, height: 800 },
      ...(baseURL ? { baseURL } : {}),
    });
    const mobilePage = await mobileContext.newPage();

    for (const route of TARGET_SIZE_ROUTES) {
      const res = await mobilePage.goto(route, { waitUntil: 'networkidle' });
      expect(res?.status(), `Mobile target-size route ${route}`).toBe(200);

      const undersizedMobile = await mobilePage.evaluate(() => {
        const controls = Array.from(document.querySelectorAll<HTMLElement>('a[href], button'));
        const failures: Array<{ text: string; width: number; height: number }> = [];
        for (const el of controls) {
          if (el.classList.contains('skip-link') || el.closest('dialog:not([open])')) {
            continue;
          }
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') {
            continue;
          }
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0) {
            continue;
          }
          if (rect.height < 44) {
            failures.push({
              text: (el.textContent ?? el.getAttribute('aria-label') ?? '').trim().slice(0, 50),
              width: Math.round(rect.width * 10) / 10,
              height: Math.round(rect.height * 10) / 10,
            });
          }
        }
        return failures;
      });

      expect(
        undersizedMobile,
        `${route}: Mobile interactive controls below 44px height: ${JSON.stringify(undersizedMobile)}`,
      ).toEqual([]);
    }
    await mobileContext.close();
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

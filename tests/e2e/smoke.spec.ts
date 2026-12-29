import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Iteration 0: Walking Skeleton, Strict CSP Option A & Zero-FOUC Theme', () => {
  test('serves / with strict CSP headers, zero violations, zero third-party requests, and self-hosted fonts', async ({
    page,
    baseURL,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const cspViolations: string[] = [];
    const externalRequests: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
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

    const response = await page.goto('/', { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['content-security-policy']).toContain("script-src 'self'");
    expect(headers['content-security-policy']).toContain("style-src 'self'");
    expect(headers['content-security-policy']).not.toContain('unsafe-inline');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');

    // Sync /theme-init.js in <head> and zero inline <style> blocks
    const headAudit = await page.evaluate(() => {
      const themeScript = document.head.querySelector('script[src="/theme-init.js"]');
      const inlineStyles = document.querySelectorAll('style').length;
      const inlineStyleAttrs = document.querySelectorAll('[style]').length;
      return {
        hasThemeScript: Boolean(themeScript),
        isAsync: themeScript?.hasAttribute('async') ?? false,
        isDefer: themeScript?.hasAttribute('defer') ?? false,
        scriptType: themeScript?.getAttribute('type') ?? null,
        inlineStyles,
        inlineStyleAttrs,
      };
    });

    expect(headAudit.hasThemeScript).toBe(true);
    expect(headAudit.isAsync).toBe(false);
    expect(headAudit.isDefer).toBe(false);
    expect(headAudit.scriptType).toBeNull();
    expect(headAudit.inlineStyles).toBe(0);
    expect(headAudit.inlineStyleAttrs).toBe(0);

    // Self-hosted fonts load cleanly under style-src 'self' & font-src 'self'
    const loadedFamilies = await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.fonts)
        .filter((font) => font.status === 'loaded')
        .map((font) => font.family.replace(/['"]/g, ''));
    });

    expect(loadedFamilies).toContain('Instrument Serif');
    expect(loadedFamilies).toContain('Plus Jakarta Sans');
    expect(loadedFamilies).toContain('JetBrains Mono');

    const recordedViolations = await page.evaluate(
      () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
    );
    cspViolations.push(...recordedViolations);

    const cookies = await page.context().cookies();
    expect(cookies).toEqual([]);
    expect(externalRequests).toEqual([]);
    expect(cspViolations).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('resolves theme without FOUC from default dark, prefers-color-scheme light, and localStorage', async ({
    browser,
    baseURL,
  }) => {
    // 1. Default dark when OS is dark / no preference
    const darkContext = await browser.newContext({
      colorScheme: 'dark',
      ...(baseURL ? { baseURL } : {}),
    });
    const darkPage = await darkContext.newPage();
    await darkPage.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(darkPage.locator('html')).toHaveAttribute('data-theme', 'dark');
    await darkContext.close();

    // 2. OS prefers light -> light
    const lightOsContext = await browser.newContext({
      colorScheme: 'light',
      ...(baseURL ? { baseURL } : {}),
    });
    const lightOsPage = await lightOsContext.newPage();
    await lightOsPage.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(lightOsPage.locator('html')).toHaveAttribute('data-theme', 'light');
    await lightOsContext.close();

    // 3. Explicit localStorage overrides OS dark
    const overrideContext = await browser.newContext({
      colorScheme: 'dark',
      ...(baseURL ? { baseURL } : {}),
    });
    await overrideContext.addInitScript(() => {
      localStorage.setItem('theme', 'light');
    });
    const overridePage = await overrideContext.newPage();
    await overridePage.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(overridePage.locator('html')).toHaveAttribute('data-theme', 'light');
    await overrideContext.close();
  });

  test('serves custom 404.html with HTTP 404 and passes axe-core & 0px overflow on 360px and 1440px in Dark & Light modes', async ({
    browser,
    baseURL,
  }) => {
    for (const theme of ['dark', 'light'] as const) {
      const context = await browser.newContext({
        colorScheme: theme,
        ...(baseURL ? { baseURL } : {}),
      });
      const page = await context.newPage();

      for (const route of [
        { path: '/', expectedStatus: 200 },
        { path: '/this-route-does-not-exist', expectedStatus: 404 },
      ]) {
        for (const width of [360, 1440]) {
          await page.setViewportSize({ width, height: 800 });
          const response = await page.goto(route.path, { waitUntil: 'networkidle' });
          expect(response?.status()).toBe(route.expectedStatus);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(overflow).toBeLessThanOrEqual(0);

          if (route.expectedStatus === 404) {
            const main = page.locator('main');
            await expect(main.locator('a[href="/"]')).toBeVisible();
            await expect(main.locator('a[href="/#systems"]')).toBeVisible();
            await expect(main.locator('button[data-command-palette-trigger]')).toBeVisible();
          }
        }

        const axeResults = await new AxeBuilder({ page }).analyze();
        const seriousOrCritical = axeResults.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(seriousOrCritical).toEqual([]);
      }

      await context.close();
    }
  });
});

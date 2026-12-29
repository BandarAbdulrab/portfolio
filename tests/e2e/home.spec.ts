import { readFile } from 'node:fs/promises';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { containsRawEmail, decodeEmail } from '../../src/domain/contact-cipher.js';
import { FLAGSHIP_SLUGS, projectRoute } from '../../src/domain/route-contract.js';
import { ProfileSchema } from '../../src/domain/schemas.js';

async function loadExpectedContactEmail(): Promise<string> {
  const raw = await readFile(path.join(process.cwd(), 'src/content/profile.json'), 'utf8');
  const entries = JSON.parse(raw) as unknown[];
  const profile = ProfileSchema.parse(entries[0]);
  return decodeEmail(profile.contactCipher);
}

test.describe('Slice 3: Editorial Swiss Grid Home Page (/), Filterable Systems & Bot-Safe Contact', () => {
  test('renders Hero Dossier and all 5 numbered editorial sections with zero raw email, zero CSP violations, and zero third-party requests', async ({
    page,
    baseURL,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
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

    // Raw HTML must never expose raw email or mailto:
    const rawHtml = (await response?.text()) ?? '';
    expect(containsRawEmail(rawHtml)).toBe(false);
    expect(rawHtml.toLowerCase()).not.toContain('mailto:');

    // Sticky Header navigation + theme toggle + Search pill
    const header = page.locator('header');
    await expect(header).toBeVisible();
    await expect(header.getByRole('link', { name: 'Systems' })).toHaveAttribute(
      'href',
      '/#systems',
    );
    await expect(header.getByRole('link', { name: 'Benchmarks' })).toHaveAttribute(
      'href',
      '/#benchmarks',
    );
    await expect(header.getByRole('link', { name: 'Labs' })).toHaveAttribute('href', '/#labs');
    await expect(header.getByRole('link', { name: 'Background' })).toHaveAttribute(
      'href',
      '/#background',
    );
    await expect(header.getByRole('link', { name: 'Contact' })).toHaveAttribute(
      'href',
      '/#contact',
    );
    await expect(page.locator('[data-theme-toggle]')).toBeVisible();

    // Hero Dossier + Portrait dimensions + PDF links
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bandar Abdulrab');
    const portrait = page.locator('img[src="/images/portrait.webp"]');
    await expect(portrait).toBeVisible();
    await expect(portrait).toHaveAttribute('width', '400');
    await expect(portrait).toHaveAttribute('height', '400');
    await expect(portrait).toHaveAttribute('loading', 'eager');
    await expect(portrait).toHaveAttribute('fetchpriority', 'high');
    const portraitNatural = await portrait.evaluate((el: HTMLImageElement) => ({
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      naturalHeight: el.naturalHeight,
    }));
    expect(portraitNatural).toEqual({ complete: true, naturalWidth: 400, naturalHeight: 400 });

    await expect(page.locator('a[href="/docs/Bandar_Abdulrab_Resume.pdf"]').first()).toBeVisible();
    await expect(page.locator('a[href="/docs/Bandar_Abdulrab_CV.pdf"]').first()).toBeVisible();

    // All 5 numbered editorial sections exist
    const expectedSections = [
      { id: 'systems', number: '01' },
      { id: 'benchmarks', number: '02' },
      { id: 'labs', number: '03' },
      { id: 'background', number: '04' },
      { id: 'contact', number: '05' },
    ] as const;

    for (const sec of expectedSections) {
      const section = page.locator(`section#${sec.id}`);
      await expect(section).toBeVisible();
      await expect(section).toContainText(sec.number);
    }

    // 01 / Flagship Systems: all 6 canonical project routes present
    const projectCards = page.locator('[data-project-card]');
    await expect(projectCards).toHaveCount(6);
    for (const slug of FLAGSHIP_SLUGS) {
      await expect(
        page.locator(`section#systems a[href="${projectRoute(slug)}"]`).first(),
      ).toBeVisible();
    }

    // 02 / Verified Benchmarks Ledger: all 5 rows present
    await expect(page.locator('[data-benchmark-row]')).toHaveCount(5);

    // 03 / Supporting Labs: all 5 labs present
    await expect(page.locator('[data-lab-card]')).toHaveCount(5);

    // 04 / Background Ledger: verified education, credentials, languages, reading, stack, trajectory
    const background = page.locator('section#background');
    await expect(background).toContainText('3.78');
    await expect(background).toContainText('99.68%');
    await expect(background).toContainText('EF SET English Certificate');
    await expect(background.locator('a[href="https://cert.efset.org/EsorPu"]')).toBeVisible();
    await expect(background).toContainText('Charles Petzold');
    await expect(background).toContainText('Scott H. Young');
    await expect(background).toContainText('Mohamed Moshrif');

    // 05 / Bot-Safe Contact & Career Docs
    const contact = page.locator('section#contact');
    await expect(contact.locator('[data-contact-compose]')).toBeVisible();
    await expect(contact.locator('[data-contact-copy]')).toBeVisible();
    await expect(contact.locator('a[href="https://github.com/BandarAbdulrab"]')).toBeVisible();
    await expect(
      contact.locator('a[href="https://www.linkedin.com/in/bandar-abdulrab"]'),
    ).toBeVisible();

    // Strict CSP Option A invariants
    const cspAudit = await page.evaluate(() => ({
      inlineStyles: document.querySelectorAll('style').length,
      inlineStyleAttrs: document.querySelectorAll('[style]').length,
      violations: (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
    }));
    expect(cspAudit.inlineStyles).toBe(0);
    expect(cspAudit.inlineStyleAttrs).toBe(0);
    expect(cspAudit.violations).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(externalRequests).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
  });

  test('filters Flagship Systems by domain category with live count updates and CLS === 0', async ({
    page,
  }) => {
    await page.goto('/', { waitUntil: 'networkidle' });

    // Start observing unexpected layout shifts
    await page.evaluate(() => {
      (window as unknown as { __clsSum?: number }).__clsSum = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & {
            value?: number;
            hadRecentInput?: boolean;
          };
          if (!shift.hadRecentInput && typeof shift.value === 'number') {
            (window as unknown as { __clsSum: number }).__clsSum += shift.value;
          }
        }
      });
      observer.observe({ type: 'layout-shift', buffered: false });
    });

    const countStatus = page.locator('[data-filter-count]');
    await expect(countStatus).toContainText('Showing 6 systems');
    await expect(page.locator('[data-project-card]:visible')).toHaveCount(6);

    // Filter to Native Android (Kotlin)
    const kotlinBtn = page.locator('[data-filter-category="Native Android (Kotlin)"]');
    const allBtn = page.locator('[data-filter-category="All"]');
    await kotlinBtn.click();
    await expect(kotlinBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(countStatus).toContainText('Showing 1 system');
    await expect(page.locator('[data-project-card]:visible')).toHaveCount(1);
    await expect(
      page.locator('[data-project-card][data-project-slug="kharismart-android-pos"]'),
    ).toBeVisible();

    // Hovering an active non-All filter pill must preserve active amethyst styling & white text
    await kotlinBtn.hover();
    await expect(kotlinBtn).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(kotlinBtn).toHaveCSS(
      'background-color',
      /^(?:rgb\(105, 65, 230\)|rgb\(123, 86, 240\)|rgb\(91, 33, 182\)|rgb\(76, 29, 149\))$/,
    );

    // Hovering deactivated All pill must still transition to raised hover background
    await allBtn.hover();
    await expect(allBtn).toHaveCSS(
      'background-color',
      /^(?:rgb\(33, 33, 44\)|rgb\(240, 238, 245\))$/,
    );

    // Filter to IoT, Edge & Machine Learning
    const iotBtn = page.locator('[data-filter-category="IoT, Edge & Machine Learning"]');
    await iotBtn.click();
    await expect(iotBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(kotlinBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(countStatus).toContainText('Showing 1 system');
    await expect(page.locator('[data-project-card]:visible')).toHaveCount(1);
    await expect(
      page.locator('[data-project-card][data-project-slug="slinga-flood-ews"]'),
    ).toBeVisible();

    // Reset back to All
    await allBtn.click();
    await expect(allBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(countStatus).toContainText('Showing 6 systems');
    await expect(page.locator('[data-project-card]:visible')).toHaveCount(6);

    const clsSum = await page.evaluate(
      () => (window as unknown as { __clsSum?: number }).__clsSum ?? 0,
    );
    expect(clsSum).toBe(0);
  });

  test('toggles dark/light theme with localStorage persistence, zero-FOUC reload, and blocked-storage resilience', async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      colorScheme: 'dark',
      ...(baseURL ? { baseURL } : {}),
    });
    const page = await context.newPage();
    await page.goto('/', { waitUntil: 'networkidle' });

    const html = page.locator('html');
    const toggle = page.locator('[data-theme-toggle]');

    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    // Toggle to light and persist
    await toggle.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');

    // Reload and verify zero-FOUC immediate light theme + CSS-driven Light label on domcontentloaded
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(toggle.locator('.theme-label-light')).toBeVisible();
    await expect(toggle.locator('.theme-label-dark')).toBeHidden();

    // Rapid double-click returns cleanly to light
    await toggle.click();
    await toggle.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await context.close();

    // Blocked localStorage (private browsing / strict iframe) must still work cleanly
    const restrictedContext = await browser.newContext({
      colorScheme: 'dark',
      ...(baseURL ? { baseURL } : {}),
    });
    await restrictedContext.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Storage blocked', 'SecurityError');
        },
      });
    });
    const restrictedPage = await restrictedContext.newPage();
    const errors: string[] = [];
    restrictedPage.on('pageerror', (err) => errors.push(err.message));

    await restrictedPage.goto('/', { waitUntil: 'networkidle' });
    await expect(restrictedPage.locator('html')).toHaveAttribute('data-theme', 'dark');
    await restrictedPage.locator('[data-theme-toggle]').click();
    await expect(restrictedPage.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(errors).toEqual([]);
    await restrictedContext.close();
  });

  test('assembles bot-safe mailto on click without spawning OS mail app and shows debounced copy toast', async ({
    page,
  }) => {
    const expectedEmail = await loadExpectedContactEmail();

    await page.addInitScript(() => {
      const captured: string[] = [];
      (window as unknown as { __copiedTexts?: string[] }).__copiedTexts = captured;
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            captured.push(text);
          },
        },
      });
    });

    await page.goto('/', { waitUntil: 'networkidle' });

    // Intercept portfolio:mailto so Playwright proves exact assembly without launching OS mail client
    await page.evaluate(() => {
      window.addEventListener('portfolio:mailto', (event) => {
        event.preventDefault();
        const custom = event as CustomEvent<{ href: string }>;
        (window as unknown as { __assembledMailto?: string }).__assembledMailto =
          custom.detail.href;
      });
    });

    await page.locator('[data-contact-compose]').click();
    const assembledMailto = await page.evaluate(
      () => (window as unknown as { __assembledMailto?: string }).__assembledMailto ?? '',
    );
    expect(assembledMailto.startsWith(`mailto:${expectedEmail}`)).toBe(true);

    // Double-click Copy Email -> single accessible aria-live="polite" toast & exact decoded address
    const copyBtn = page.locator('[data-contact-copy]');
    await copyBtn.click();
    await copyBtn.click();

    const toast = page.locator('[data-contact-toast]');
    await expect(toast).toHaveAttribute('role', 'status');
    await expect(toast).toHaveAttribute('aria-live', 'polite');
    await expect(toast).toContainText('Email address copied to clipboard.');

    const copiedTexts = await page.evaluate(
      () => (window as unknown as { __copiedTexts?: string[] }).__copiedTexts ?? [],
    );
    expect(copiedTexts).toEqual([expectedEmail, expectedEmail]);

    // Verify graceful error toast when clipboard rejects
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async () => {
            throw new Error('Clipboard permission denied');
          },
        },
      });
    });
    await copyBtn.click();
    await expect(toast).toContainText('Clipboard unavailable — use Compose Email instead.');
  });

  test('passes WCAG AA axe-core (0 critical/serious) and 0px horizontal overflow at 360px and 1440px in Dark & Light modes', async ({
    browser,
    baseURL,
  }) => {
    for (const theme of ['dark', 'light'] as const) {
      const context = await browser.newContext({
        colorScheme: theme,
        ...(baseURL ? { baseURL } : {}),
      });
      const page = await context.newPage();

      for (const width of [360, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        const response = await page.goto('/', { waitUntil: 'networkidle' });
        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `Overflow at ${width}px in ${theme} mode`).toBeLessThanOrEqual(0);

        const axeResults = await new AxeBuilder({ page }).analyze();
        const seriousOrCritical = axeResults.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(
          seriousOrCritical,
          `Axe violations at ${width}px in ${theme} mode: ${JSON.stringify(seriousOrCritical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))}`,
        ).toEqual([]);
      }

      await context.close();
    }
  });
});

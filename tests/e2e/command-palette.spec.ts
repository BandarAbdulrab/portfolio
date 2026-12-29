import { readFile } from 'node:fs/promises';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { containsRawEmail, decodeEmail } from '../../src/domain/contact-cipher.js';
import { projectRoute, RESUME_PDF_ROUTE } from '../../src/domain/route-contract.js';
import { ProfileSchema } from '../../src/domain/schemas.js';

async function loadExpectedContactEmail(): Promise<string> {
  const raw = await readFile(path.join(process.cwd(), 'src/content/profile.json'), 'utf8');
  const entries = JSON.parse(raw) as unknown[];
  const profile = ProfileSchema.parse(entries[0]);
  return decodeEmail(profile.contactCipher);
}

test.describe('Slice 5: Native <dialog> Keyboard Command Palette (Ctrl/Cmd + K)', () => {
  test('opens via Ctrl+K and Header Search button across routes with Esc/backdrop close, focus restoration, and zero CSP/email leaks', async ({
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

    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of ['/', projectRoute('mediaverse'), '/this-route-does-not-exist']) {
      consoleErrors.length = 0;
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      const expectedStatus = route === '/this-route-does-not-exist' ? 404 : 200;
      expect(response?.status(), `Unexpected status for ${route}`).toBe(expectedStatus);

      const rawHtml = (await response?.text()) ?? '';
      expect(containsRawEmail(rawHtml), `Raw email leaked on ${route}`).toBe(false);
      expect(rawHtml.toLowerCase(), `mailto: leaked on ${route}`).not.toContain('mailto:');

      const trigger = page.locator('header button[data-command-palette-trigger]');
      const dialog = page.locator('dialog[data-command-dialog]');
      const input = dialog.locator('[data-command-input]');

      await expect(trigger).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(dialog).not.toHaveAttribute('open', '');

      // 1. Click header Search button -> opens dialog & focuses search input
      await trigger.click();
      await expect(dialog).toHaveAttribute('open', '');
      await expect(input).toBeFocused();
      await expect(input).toHaveAttribute('role', 'combobox');
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      await expect(input).toHaveAttribute('aria-controls', 'command-palette-listbox');

      // Zero inline styles even while dialog is open
      const openAudit = await page.evaluate(() => ({
        inlineStyles: document.querySelectorAll('style').length,
        inlineStyleAttrs: document.querySelectorAll('[style]').length,
        violations: (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
      }));
      expect(openAudit.inlineStyles).toBe(0);
      expect(openAudit.inlineStyleAttrs).toBe(0);
      expect(openAudit.violations).toEqual([]);

      // 2. Esc closes and restores focus to trigger
      await page.keyboard.press('Escape');
      await expect(dialog).not.toHaveAttribute('open', '');
      await expect(trigger).toBeFocused();

      // 3. Ctrl+K opens and Ctrl+K again toggles closed
      await page.keyboard.press('Control+k');
      await expect(dialog).toHaveAttribute('open', '');
      await expect(input).toBeFocused();
      await page.keyboard.press('Control+k');
      await expect(dialog).not.toHaveAttribute('open', '');

      // 4. Backdrop click closes and restores focus to trigger
      await trigger.click();
      await expect(dialog).toHaveAttribute('open', '');
      await page.mouse.click(4, 4);
      await expect(dialog).not.toHaveAttribute('open', '');
      await expect(trigger).toBeFocused();

      // 200 OK routes must emit zero console errors; 404 route allows only Chromium's expected 404 status log
      const unexpectedConsoleErrors =
        expectedStatus === 404
          ? consoleErrors.filter((msg) => !msg.includes('status of 404'))
          : consoleErrors;
      expect(unexpectedConsoleErrors, `Console errors on ${route}`).toEqual([]);
    }

    expect(pageErrors).toEqual([]);
    expect(externalRequests).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
  });

  test('filters commands in real time, supports ArrowUp/ArrowDown/Enter navigation, empty state reset, and ReDoS safety', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    const dialog = page.locator('dialog[data-command-dialog]');
    const input = dialog.locator('[data-command-input]');
    const visibleOptions = dialog.locator('[data-command-option]:visible');
    const emptyState = dialog.locator('[data-command-empty]');
    const resetBtn = dialog.locator('[data-command-reset]');

    await page.keyboard.press('Control+k');
    await expect(dialog).toHaveAttribute('open', '');
    await expect(visibleOptions).toHaveCount(18);
    await expect(emptyState).toBeHidden();

    // Active descendant tracks ArrowDown and ArrowUp
    const firstOptionId = await visibleOptions.nth(0).getAttribute('id');
    const secondOptionId = await visibleOptions.nth(1).getAttribute('id');
    expect(firstOptionId).toBeTruthy();
    expect(secondOptionId).toBeTruthy();

    await expect(visibleOptions.nth(0)).toHaveAttribute('aria-selected', 'true');
    await expect(input).toHaveAttribute('aria-activedescendant', firstOptionId ?? '');

    await page.keyboard.press('ArrowDown');
    await expect(visibleOptions.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(visibleOptions.nth(0)).toHaveAttribute('aria-selected', 'false');
    await expect(input).toHaveAttribute('aria-activedescendant', secondOptionId ?? '');

    await page.keyboard.press('ArrowUp');
    await expect(visibleOptions.nth(0)).toHaveAttribute('aria-selected', 'true');
    await expect(input).toHaveAttribute('aria-activedescendant', firstOptionId ?? '');

    // Adversarial ReDoS & symbol-only queries -> empty state cleanly + aria-expanded=false + no aria-activedescendant
    for (const noMatchQuery of ['!!!???///---', '^(a+)+$ [no-matching-system]']) {
      await input.fill(noMatchQuery);
      await expect(visibleOptions, `Expected 0 matches for ${noMatchQuery}`).toHaveCount(0);
      await expect(emptyState).toBeVisible();
      await expect(emptyState).toContainText('No matching systems or commands');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(await input.getAttribute('aria-activedescendant')).toBeNull();
    }

    // One-click reset restores all 18 options, aria-expanded=true, and refocuses input
    await resetBtn.click();
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await expect(emptyState).toBeHidden();
    await expect(visibleOptions).toHaveCount(18);

    // Filter for "kotlin" and press Enter -> navigates directly to KharisMart case study
    await input.fill('kotlin');
    await expect(visibleOptions).toHaveCount(1);
    await expect(visibleOptions.first()).toContainText('KharisMart');
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/projects\/kharismart-android-pos$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('KharisMart');
    expect(pageErrors).toEqual([]);
  });

  test('executes toggle-theme, bot-safe copy-email (with aria-live toast), PDF download, and external links from any page', async ({
    browser,
    baseURL,
  }) => {
    const expectedEmail = await loadExpectedContactEmail();

    const context = await browser.newContext({
      colorScheme: 'dark',
      ...(baseURL ? { baseURL } : {}),
    });
    await context.addInitScript(() => {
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

    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    // Run on a case-study page (where BotSafeContact is NOT mounted) to verify global self-sufficiency
    await page.goto(projectRoute('slinga-flood-ews'), { waitUntil: 'networkidle' });

    const dialog = page.locator('dialog[data-command-dialog]');
    const input = dialog.locator('[data-command-input]');
    const toast = page.locator('[data-command-toast]');

    // 1. Toggle Theme via palette (opened via Header Search button click to verify no Enter focus-restore reopen)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const searchTrigger = page.locator('button[data-command-palette-trigger]');
    await searchTrigger.click();
    await expect(dialog).toHaveAttribute('open', '');
    await input.fill('zzz-no-match');
    await dialog.locator('[data-command-reset]').click();
    await input.fill('theme');
    await input.press('Enter');
    await expect(dialog).not.toHaveAttribute('open', '');
    // Verify a leaked keyboard-synthesized click (detail === 0) on the restored trigger cannot reopen the dialog
    await searchTrigger.evaluate((btn) => {
      btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 }));
    });
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
    await expect(toast).toHaveAttribute('role', 'status');
    await expect(toast).toHaveAttribute('aria-live', 'polite');
    await expect(toast).toContainText(/light theme/i);

    // 2. Copy bot-safe email via palette (decoded on execution only)
    await page.keyboard.press('Control+k');
    await input.fill('email');
    await page.keyboard.press('Enter');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(toast).toContainText('Email address copied to clipboard.');

    const copiedTexts = await page.evaluate(
      () => (window as unknown as { __copiedTexts?: string[] }).__copiedTexts ?? [],
    );
    expect(copiedTexts).toEqual([expectedEmail]);

    // 3. Graceful failure message when clipboard rejects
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
    await page.keyboard.press('Control+k');
    await input.fill('email');
    await page.keyboard.press('Enter');
    await expect(toast).toContainText('Clipboard unavailable');

    // 4. Real download execution (without preventDefault) must open a new tab WITHOUT hijacking the current tab
    const originalUrl = page.url();
    const pdfRequestPromise = context.waitForEvent('request', (req) =>
      req.url().endsWith(RESUME_PDF_ROUTE),
    );
    await page.keyboard.press('Control+k');
    await input.fill('resume');
    const [popup, pdfReq] = await Promise.all([
      page.waitForEvent('popup'),
      pdfRequestPromise,
      page.keyboard.press('Enter'),
    ]);
    await expect(dialog).not.toHaveAttribute('open', '');
    expect(pdfReq.url()).toContain(RESUME_PDF_ROUTE);
    await popup.close();
    // Give the opener page a beat to ensure no current-tab navigation was triggered
    await page.waitForTimeout(150);
    expect(page.url()).toBe(originalUrl);

    // 5. Download PDF & External links also emit cancelable portfolio:command-open with exact targets
    await page.evaluate(() => {
      const opened: Array<{ href: string; actionType: string }> = [];
      (
        window as unknown as { __openedCommands?: Array<{ href: string; actionType: string }> }
      ).__openedCommands = opened;
      window.addEventListener('portfolio:command-open', (event) => {
        event.preventDefault();
        const custom = event as CustomEvent<{ href: string; actionType: string }>;
        opened.push(custom.detail);
      });
    });

    await page.keyboard.press('Control+k');
    await input.fill('resume');
    await page.keyboard.press('Enter');
    await expect(dialog).not.toHaveAttribute('open', '');

    await page.keyboard.press('Control+k');
    await input.fill('github');
    await page.keyboard.press('Enter');
    await expect(dialog).not.toHaveAttribute('open', '');

    const openedCommands = await page.evaluate(
      () =>
        (window as unknown as { __openedCommands?: Array<{ href: string; actionType: string }> })
          .__openedCommands ?? [],
    );
    expect(openedCommands).toEqual([
      { href: RESUME_PDF_ROUTE, actionType: 'download' },
      { href: 'https://github.com/BandarAbdulrab', actionType: 'external' },
    ]);

    await context.close();
  });

  test('passes WCAG AA axe-core (0 critical/serious) and 0px horizontal overflow at 360px and 1440px in Dark & Light modes while open', async ({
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
        await page.goto('/', { waitUntil: 'networkidle' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

        await page.locator('button[data-command-palette-trigger]').click();
        const dialog = page.locator('dialog[data-command-dialog]');
        const input = dialog.locator('[data-command-input]');
        await expect(dialog).toHaveAttribute('open', '');

        // Populated state overflow & axe-core audit
        const populatedOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(
          populatedOverflow,
          `Overflow at ${width}px (${theme}) with palette open`,
        ).toBeLessThanOrEqual(0);

        const populatedAxe = await new AxeBuilder({ page }).analyze();
        const populatedViolations = populatedAxe.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(
          populatedViolations,
          `Axe violations at ${width}px (${theme}) open palette: ${JSON.stringify(populatedViolations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))}`,
        ).toEqual([]);

        // Empty state axe-core & overflow audit
        await input.fill('zzz-no-match');
        await expect(dialog.locator('[data-command-empty]')).toBeVisible();

        const emptyOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(emptyOverflow, `Overflow at ${width}px (${theme}) empty state`).toBeLessThanOrEqual(
          0,
        );

        const emptyAxe = await new AxeBuilder({ page }).analyze();
        const emptyViolations = emptyAxe.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(
          emptyViolations,
          `Axe violations at ${width}px (${theme}) empty state: ${JSON.stringify(emptyViolations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))}`,
        ).toEqual([]);
      }

      await context.close();
    }
  });
});

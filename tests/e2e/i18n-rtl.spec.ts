import { readFile } from 'node:fs/promises';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { containsRawEmail, decodeEmail } from '../../src/domain/contact-cipher.js';
import { arCopy } from '../../src/domain/i18n/ar.js';
import { idCopy } from '../../src/domain/i18n/id.js';
import {
  localizedProjectRoute,
  projectRoute,
  RESUME_PDF_ROUTE,
} from '../../src/domain/route-contract.js';
import { ProfileSchema } from '../../src/domain/schemas.js';

async function loadExpectedContactEmail(): Promise<string> {
  const raw = await readFile(path.join(process.cwd(), 'src/content/profile.json'), 'utf8');
  const entries = JSON.parse(raw) as unknown[];
  const profile = ProfileSchema.parse(entries[0]);
  return decodeEmail(profile.contactCipher);
}

test.describe('V2 Slice 5: Trilingual EN / ID / AR, Arabic RTL & Localized Interactivity', () => {
  test('switches cleanly between EN, ID, and AR via zero-JS header switcher on Home, Case Studies, and /404 fallback', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Start on Home (/) -> verify switcher hrefs & aria-current
    await page.goto('/', { waitUntil: 'networkidle' });
    const html = page.locator('html');
    const switcher = page.locator('[data-locale-switcher]');
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(html).toHaveAttribute('dir', 'ltr');

    const enLink = switcher.locator('a[hreflang="en"]');
    const idLink = switcher.locator('a[hreflang="id"]');
    const arLink = switcher.locator('a[hreflang="ar"]');
    await expect(enLink).toHaveAttribute('aria-current', 'page');
    await expect(enLink).toHaveAttribute('href', '/');
    await expect(idLink).toHaveAttribute('href', '/id');
    await expect(arLink).toHaveAttribute('href', '/ar');

    // Switch EN -> ID
    await idLink.click();
    await expect(page).toHaveURL(/\/id$/);
    await expect(html).toHaveAttribute('lang', 'id');
    await expect(html).toHaveAttribute('dir', 'ltr');
    await expect(switcher.locator('a[hreflang="id"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('section#systems')).toContainText(idCopy.sections.systems.title);
    await expect(page.locator(`header a[href="${RESUME_PDF_ROUTE}"]`)).toContainText('(EN)');

    // Switch ID -> AR
    await switcher.locator('a[hreflang="ar"]').click();
    await expect(page).toHaveURL(/\/ar$/);
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');
    await expect(switcher.locator('a[hreflang="ar"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('section#systems')).toContainText(arCopy.sections.systems.title);
    await expect(page.locator(`header a[href="${RESUME_PDF_ROUTE}"]`)).toContainText('(EN)');

    // 2. Case Study route switching preserves exact project slug across EN <-> ID <-> AR
    const enSlinga = projectRoute('slinga-flood-ews');
    const idSlinga = localizedProjectRoute('slinga-flood-ews', 'id');
    const arSlinga = localizedProjectRoute('slinga-flood-ews', 'ar');

    await page.goto(enSlinga, { waitUntil: 'networkidle' });
    await expect(switcher.locator('a[hreflang="id"]')).toHaveAttribute('href', idSlinga);
    await expect(switcher.locator('a[hreflang="ar"]')).toHaveAttribute('href', arSlinga);

    await switcher.locator('a[hreflang="id"]').click();
    await expect(page).toHaveURL(new RegExp(`${idSlinga}$`));
    await expect(html).toHaveAttribute('lang', 'id');
    await expect(html).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('[data-honesty-notes]')).toContainText(
      'manuskrip teknis mata kuliah yang belum dipublikasikan',
    );

    await switcher.locator('a[hreflang="ar"]').click();
    await expect(page).toHaveURL(new RegExp(`${arSlinga}$`));
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('[data-honesty-notes]')).toContainText(
      'مخطوطة تقنية لمقرر دراسي غير منشورة',
    );

    await switcher.locator('a[hreflang="en"]').click();
    await expect(page).toHaveURL(new RegExp(`${enSlinga}$`));
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(html).toHaveAttribute('dir', 'ltr');

    // 3. /404 fallback links cleanly to /, /id, and /ar
    const res404 = await page.goto('/non-existent-v2-route-404', { waitUntil: 'networkidle' });
    expect(res404?.status()).toBe(404);
    await expect(switcher.locator('a[hreflang="en"]')).toHaveAttribute('href', '/');
    await expect(switcher.locator('a[hreflang="id"]')).toHaveAttribute('href', '/id');
    await expect(switcher.locator('a[hreflang="ar"]')).toHaveAttribute('href', '/ar');

    await switcher.locator('a[hreflang="ar"]').click();
    await expect(page).toHaveURL(/\/ar$/);
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');
  });

  test('enforces RTL layout, computed letter-spacing: 0px on Arabic headings/eyebrows, bidi dir="ltr" receipts, and conditional IBM Plex Sans Arabic loading', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. EN and ID must trigger zero requests for IBM Plex Sans Arabic
    for (const latinRoute of ['/', '/id'] as const) {
      const requestedUrls: string[] = [];
      const onRequest = (req: { url: () => string }) => requestedUrls.push(req.url());
      page.on('request', onRequest);

      const res = await page.goto(latinRoute, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      page.off('request', onRequest);

      const arabicFontRequests = requestedUrls.filter((u) => u.includes('ibm-plex-sans-arabic'));
      expect(arabicFontRequests, `${latinRoute} must not load Arabic fonts`).toEqual([]);
    }

    // 2. AR routes must load IBM Plex Sans Arabic without unused Latin preloads and render RTL with 0px letter-spacing
    for (const arRoute of ['/ar', localizedProjectRoute('slinga-flood-ews', 'ar')] as const) {
      const consoleWarnings: string[] = [];
      const requestedUrls: string[] = [];
      const onConsole = (msg: { type: () => string; text: () => string }) => {
        if (msg.type() === 'warning' || msg.type() === 'error') {
          consoleWarnings.push(`[${msg.type()}] ${msg.text()}`);
        }
      };
      const onRequest = (req: { url: () => string }) => requestedUrls.push(req.url());
      page.on('console', onConsole);
      page.on('request', onRequest);

      const res = await page.goto(arRoute, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);

      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      page.off('console', onConsole);
      page.off('request', onRequest);

      expect(consoleWarnings, `Console errors/warnings on ${arRoute}`).toEqual([]);

      // Zero Latin display/sans font preloads on /ar/*
      const preloadHrefs = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="font"]'),
        ).map((el) => el.getAttribute('href') ?? ''),
      );
      expect(
        preloadHrefs.some((h) => h.includes('ibm-plex-sans-arabic')),
        `${arRoute} must preload IBM Plex Sans Arabic`,
      ).toBe(true);
      expect(
        preloadHrefs.some((h) => h.includes('instrument-serif') || h.includes('plus-jakarta-sans')),
        `${arRoute} must not preload Latin display/sans fonts`,
      ).toBe(false);

      // Verify IBM Plex Sans Arabic actually loaded and its fallback face is strictly Arabic unicode-range scoped
      const fontAudit = await page.evaluate(() => {
        const faces = Array.from(document.fonts);
        return {
          loadedArabic: faces
            .filter(
              (f) =>
                f.family.includes('IBM Plex Sans Arabic') &&
                !f.family.includes('Fallback') &&
                f.status === 'loaded',
            )
            .map((f) => `${f.family}:${f.weight}`),
          fallbackUnicodeRanges: faces
            .filter((f) => f.family.includes('IBM Plex Sans Arabic Fallback'))
            .map((f) => f.unicodeRange),
        };
      });
      expect(
        fontAudit.loadedArabic.length,
        `IBM Plex Sans Arabic loaded on ${arRoute}`,
      ).toBeGreaterThan(0);
      expect(
        fontAudit.fallbackUnicodeRanges.length,
        `IBM Plex Sans Arabic Fallback declared on ${arRoute}`,
      ).toBeGreaterThan(0);
      for (const range of fontAudit.fallbackUnicodeRanges) {
        expect(
          range,
          `Fallback unicode-range must not be unscoped U+0-10FFFF on ${arRoute}`,
        ).not.toMatch(/U\+0-10FFFF/i);
        expect(range, `Fallback unicode-range must scope to Arabic range on ${arRoute}`).toMatch(
          /U\+0?600-0?6FF/i,
        );
      }

      // On /ar, verify localized Arabic brandName & legalName render cleanly without forced dir="ltr"
      if (arRoute === '/ar') {
        await expect(page.locator('#hero-heading')).toHaveText('بندر عبدالرب');
        await expect(page.locator('header a[href="/ar"]:not([hreflang])')).toContainText(
          'بندر عبدالرب',
        );
        await expect(page.locator('aside')).toContainText('بندر قائد احمد عبدالرب');
      }

      // Verify via CDP that Latin proper nouns in headings use Plus Jakarta Sans (not shadowed by Segoe UI / Arial)
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('DOM.enable');
      await cdp.send('CSS.enable');
      const docNode = await cdp.send('DOM.getDocument', { depth: -1 });
      const latinHeadingSelector =
        arRoute === '/ar' ? '[data-project-card] h3 a' : '#case-study-title';
      const queryRes = await cdp.send('DOM.querySelector', {
        nodeId: docNode.root.nodeId,
        selector: latinHeadingSelector,
      });
      expect(queryRes.nodeId, `Missing ${latinHeadingSelector} on ${arRoute}`).toBeGreaterThan(0);
      const platformFonts = await cdp.send('CSS.getPlatformFontsForNode', {
        nodeId: queryRes.nodeId,
      });
      await cdp.detach();
      expect(
        platformFonts.fonts.some(
          (f) => f.familyName.includes('Plus Jakarta Sans') && f.isCustomFont,
        ),
        `Expected Plus Jakarta Sans custom font for Latin glyphs in ${latinHeadingSelector} on ${arRoute}, got: ${JSON.stringify(platformFonts.fonts)}`,
      ).toBe(true);

      // Verify dir="rtl", computed direction, font-family, and computed letter-spacing === 0px on Arabic headings & eyebrows
      const typographyAudit = await page.evaluate(() => {
        const htmlEl = document.documentElement;
        const bodyStyle = getComputedStyle(document.body);
        const monoEl = document.querySelector<HTMLElement>('.tabular-nums-mono');

        const headingAndEyebrowEls = Array.from(
          document.querySelectorAll<HTMLElement>(
            'h1, h2, h3, .tracking-widest, .tracking-wider, .tracking-tight',
          ),
        ).filter((el) => {
          if (el.closest('[dir="ltr"]') || el.closest('dialog:not([open])')) {
            return false;
          }
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') {
            return false;
          }
          return /[\u0600-\u06FF]/.test(el.textContent ?? '');
        });

        const nonZeroTracking = headingAndEyebrowEls
          .map((el) => ({
            tag: el.tagName,
            text: (el.textContent ?? '').trim().slice(0, 40),
            letterSpacing: getComputedStyle(el).letterSpacing,
          }))
          .filter((item) => item.letterSpacing !== '0px' && item.letterSpacing !== 'normal');

        return {
          lang: htmlEl.lang,
          dir: htmlEl.dir,
          bodyDirection: bodyStyle.direction,
          bodyFontFamily: bodyStyle.fontFamily,
          monoFontFamily: monoEl ? getComputedStyle(monoEl).fontFamily : '',
          checkedArabicHeadingEyebrowCount: headingAndEyebrowEls.length,
          nonZeroTracking,
        };
      });

      expect(typographyAudit.lang).toBe('ar');
      expect(typographyAudit.dir).toBe('rtl');
      expect(typographyAudit.bodyDirection).toBe('rtl');
      expect(typographyAudit.bodyFontFamily).toContain('IBM Plex Sans Arabic');
      expect(typographyAudit.monoFontFamily).toContain('IBM Plex Sans Arabic');
      expect(typographyAudit.checkedArabicHeadingEyebrowCount).toBeGreaterThan(3);
      expect(
        typographyAudit.nonZeroTracking,
        `Non-zero Arabic letter-spacing on ${arRoute}: ${JSON.stringify(typographyAudit.nonZeroTracking)}`,
      ).toEqual([]);

      // Verify RTL visual geometry on desktop header: brand sits to the right of the control cluster
      const headerGeometry = await page.evaluate(() => {
        const brand = document.querySelector<HTMLElement>('header a[href="/ar"]');
        const switcherEl = document.querySelector<HTMLElement>('[data-locale-switcher]');
        if (!brand || !switcherEl) {
          return null;
        }
        return {
          brandLeft: brand.getBoundingClientRect().left,
          switcherRight: switcherEl.getBoundingClientRect().right,
        };
      });
      expect(headerGeometry).not.toBeNull();
      expect(headerGeometry?.brandLeft ?? 0).toBeGreaterThan(headerGeometry?.switcherRight ?? 0);

      // Verify dir="ltr" isolation on canonical Latin/technical receipts
      const ltrCount = await page.locator('[dir="ltr"]').count();
      expect(ltrCount, `Expected dir="ltr" technical receipts on ${arRoute}`).toBeGreaterThan(5);
      expect(
        requestedUrls.some((u) => u.includes('ibm-plex-sans-arabic')),
        `${arRoute} must request IBM Plex Sans Arabic`,
      ).toBe(true);

      // Verify UAX #9 visual left-to-right ordering of critical Arabic math/telemetry receipts (zero bidi inversion)
      const visualOrderOf = async (selector: string): Promise<string> =>
        page.evaluate((sel) => {
          const el = document.querySelector<HTMLElement>(sel);
          const textNode = el?.firstChild;
          if (!el || !textNode || textNode.nodeType !== Node.TEXT_NODE) {
            return '';
          }
          const text = textNode.textContent ?? '';
          const range = document.createRange();
          const chars: Array<{ ch: string; x: number }> = [];
          for (let i = 0; i < text.length; i += 1) {
            const ch = text[i] ?? '';
            if (ch === '\u2066' || ch === '\u2069') continue;
            range.setStart(textNode, i);
            range.setEnd(textNode, i + 1);
            const rect = range.getBoundingClientRect();
            if (rect.width > 0 || ch === ' ') {
              chars.push({ ch, x: rect.left });
            }
          }
          return chars
            .sort((a, b) => a.x - b.x)
            .map((c) => c.ch)
            .join('');
        }, selector);

      if (arRoute === '/ar') {
        const kedaiTargetVisual = await visualOrderOf(
          '#benchmarks tr:nth-child(1) td:nth-child(3) span:last-child',
        );
        expect(kedaiTargetVisual, 'Kedai target >= 90 must render visually as ≥ 90').toContain(
          '≥ 90',
        );
        const slingaBenchVisual = await visualOrderOf(
          '#benchmarks tr:nth-child(4) td:nth-child(4) span:last-child',
        );
        expect(slingaBenchVisual, 'Slinga benchmark -39.2% must not invert sign').toContain(
          '-39.2%',
        );
      } else {
        const maeVisual = await visualOrderOf(
          '[data-case-metric]:nth-child(1) dd p:first-child span',
        );
        expect(
          maeVisual,
          'Slinga MAE must render visually as 1.38 ± 0.60, not 0.60 ± 1.38',
        ).toContain('1.38 ± 0.60');
        const bomVisual = await visualOrderOf(
          '[data-case-metric]:nth-child(4) dd p:first-child span',
        );
        expect(bomVisual, 'Slinga BOM must render visually as ~530–570, not 570–530~').toContain(
          '~530–570',
        );
      }
    }
  });

  test('supports Arabic-normalized ⌘K search, localized counts/toasts, and locale switching in AR and ID', async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      colorScheme: 'dark',
      ...(baseURL ? { baseURL } : {}),
    });
    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Arabic Home (/ar): 20 commands, label-first count, Arabic normalization & theme toast
    await page.goto('/ar', { waitUntil: 'networkidle' });
    const dialog = page.locator('dialog[data-command-dialog]');
    const input = dialog.locator('[data-command-input]');
    const visibleOptions = dialog.locator('[data-command-option]:visible');
    const countEl = dialog.locator('[data-command-count]');
    const toast = page.locator('[data-command-toast]');

    await page.keyboard.press('Control+k');
    await expect(dialog).toHaveAttribute('open', '');
    await expect(visibleOptions).toHaveCount(20);
    await expect(countEl).toHaveText('الأوامر: 20');

    // Arabic diacritics + tatweel + ta-marbuta folding: "السِّـيرَه" -> matches Resume, CV & Background ("السيرة")
    await input.fill('السِّـيرَه');
    await expect(visibleOptions).toHaveCount(3);
    await expect(visibleOptions.first()).toContainText('السيرة');

    // Folded multi-word query ranks the 1-Page Resume command first (above section 05 subtitle match)
    await input.fill('السِّـيرَه المختصره');
    await expect(visibleOptions).toHaveCount(2);
    await expect(visibleOptions.first()).toContainText('السيرة المختصرة (صفحة واحدة)');

    // Hamza + alef-maqsura + ta-marbuta folding: "الي الحافظه" -> matches "إلى الحافظة" (Copy Email)
    await input.fill('الي الحافظه');
    await expect(visibleOptions).toHaveCount(1);
    await expect(visibleOptions.first()).toContainText(
      arCopy.commandPalette.commands.copyEmailLabel,
    );

    // Hamza folding: "اجراءات" -> matches Actions group ("الإجراءات")
    await input.fill('اجراءات');
    const actionsCount = await visibleOptions.count();
    expect(actionsCount).toBeGreaterThanOrEqual(4);

    // Theme toggle via Arabic query ranks toggle-theme first -> localized Arabic toast
    await input.fill('المظهر');
    await expect(visibleOptions.first()).toContainText(
      arCopy.commandPalette.commands.toggleThemeLabel,
    );
    await page.keyboard.press('Enter');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(toast).toContainText(arCopy.commandPalette.themeSwitchedLight);

    // Locale switch via ⌘K: AR -> ID
    await page.keyboard.press('Control+k');
    await input.fill('Bahasa Indonesia');
    await expect(visibleOptions).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/id$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');

    // 2. Indonesian Home (/id): 20 commands, Indonesian count, theme toast & locale switch
    await page.keyboard.press('Control+k');
    await expect(dialog).toHaveAttribute('open', '');
    await expect(visibleOptions).toHaveCount(20);
    await expect(countEl).toHaveText('20 perintah');

    await input.fill('tema');
    await expect(visibleOptions.first()).toContainText(
      idCopy.commandPalette.commands.toggleThemeLabel,
    );
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(toast).toContainText(idCopy.commandPalette.themeSwitchedDark);

    // 3. Localized Case Study (/ar/projects/slinga-flood-ews): ⌘K locale switch preserves slug
    await page.goto(localizedProjectRoute('slinga-flood-ews', 'ar'), {
      waitUntil: 'networkidle',
    });
    await page.keyboard.press('Control+k');
    await input.fill('English');
    await expect(visibleOptions).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/projects\/slinga-flood-ews$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await context.close();
  });

  test('executes localized category filtering (CLS === 0), RTL lightbox arrow mirroring, and bot-safe contact in ID and AR', async ({
    page,
  }) => {
    const expectedEmail = await loadExpectedContactEmail();

    await page.addInitScript(() => {
      const win = window as unknown as { __copiedTexts?: string[] };
      win.__copiedTexts = [];
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (text: string) => {
            win.__copiedTexts ??= [];
            win.__copiedTexts.push(text);
          },
        },
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Localized filtering + bot-safe contact on /id and /ar
    const homeChecks = [
      {
        route: '/id',
        initialCount: 'Menampilkan 6 sistem',
        filteredCount: 'Menampilkan 1 sistem',
        category: 'Native Android (Kotlin)',
        expectedSlug: 'kharismart-android-pos',
        mailtoSubject: idCopy.contact.mailtoSubject,
        copiedToast: idCopy.contact.copiedToast,
      },
      {
        route: '/ar',
        initialCount: 'المعروض: 6',
        filteredCount: 'المعروض: 1',
        category: 'IoT, Edge & Machine Learning',
        expectedSlug: 'slinga-flood-ews',
        mailtoSubject: arCopy.contact.mailtoSubject,
        copiedToast: arCopy.contact.copiedToast,
      },
    ] as const;

    for (const check of homeChecks) {
      const res = await page.goto(check.route, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      const rawHtml = (await res?.text()) ?? '';
      expect(containsRawEmail(rawHtml), `Raw email leaked on ${check.route}`).toBe(false);
      expect(rawHtml.toLowerCase(), `mailto: leaked on ${check.route}`).not.toContain('mailto:');

      // Observe unexpected layout shifts during filter interactions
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
      await expect(countStatus).toHaveText(check.initialCount);
      await expect(page.locator('[data-project-card]:visible')).toHaveCount(6);

      const catBtn = page.locator(`[data-filter-category="${check.category}"]`);
      const allBtn = page.locator('[data-filter-category="All"]');
      await catBtn.click();
      await expect(catBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(countStatus).toHaveText(check.filteredCount);
      await expect(page.locator('[data-project-card]:visible')).toHaveCount(1);
      await expect(
        page.locator(`[data-project-card][data-project-slug="${check.expectedSlug}"]`),
      ).toBeVisible();

      await allBtn.click();
      await expect(countStatus).toHaveText(check.initialCount);
      await expect(page.locator('[data-project-card]:visible')).toHaveCount(6);

      const clsSum = await page.evaluate(
        () => (window as unknown as { __clsSum?: number }).__clsSum ?? 0,
      );
      expect(clsSum, `CLS during filtering on ${check.route}`).toBe(0);

      // Bot-safe contact: mailto subject + clipboard copy + localized toast
      await page.evaluate(() => {
        (window as unknown as { __copiedTexts?: string[] }).__copiedTexts = [];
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
      expect(assembledMailto).toBe(
        `mailto:${expectedEmail}?subject=${encodeURIComponent(check.mailtoSubject)}`,
      );

      await page.locator('[data-contact-copy]').click();
      const toast = page.locator('[data-contact-toast]');
      await expect(toast).toHaveAttribute('role', 'status');
      await expect(toast).toHaveAttribute('aria-live', 'polite');
      await expect(toast).toHaveText(check.copiedToast);

      const copied = await page.evaluate(
        () => (window as unknown as { __copiedTexts?: string[] }).__copiedTexts ?? [],
      );
      expect(copied).toEqual([expectedEmail]);
    }

    // 2. RTL Lightbox arrow mirroring on /ar/projects/kedai-paradise-pos (3 visuals)
    await page.goto(localizedProjectRoute('kedai-paradise-pos', 'ar'), {
      waitUntil: 'networkidle',
    });
    const dialog = page.locator('dialog[data-lightbox-dialog]');
    const dialogImage = dialog.locator('[data-lightbox-image]');
    const dialogKind = dialog.locator('[data-lightbox-kind]');
    const dialogCounter = dialog.locator('[data-lightbox-counter]');
    const trigger0 = page.locator('[data-lightbox-trigger][data-lightbox-index="0"]');

    await trigger0.click();
    await expect(dialog).toHaveAttribute('open', '');
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-dashboard.webp');
    await expect(dialogKind).toHaveText(arCopy.caseStudy.visualKinds.screenshot);
    await expect(dialogCounter).toHaveText('01 / 03');
    await expect(dialogCounter).toHaveAttribute('dir', 'ltr');

    // In RTL, ArrowLeft advances forward (01 -> 02) and ArrowRight steps backward (02 -> 01)
    await page.keyboard.press('ArrowLeft');
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-pos.webp');
    await expect(dialogCounter).toHaveText('02 / 03');

    await page.keyboard.press('ArrowRight');
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-dashboard.webp');
    await expect(dialogCounter).toHaveText('01 / 03');

    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(trigger0).toBeFocused();

    // 3. LTR Lightbox on /id/projects/kedai-paradise-pos (ArrowRight advances forward)
    await page.goto(localizedProjectRoute('kedai-paradise-pos', 'id'), {
      waitUntil: 'networkidle',
    });
    const idTrigger0 = page.locator('[data-lightbox-trigger][data-lightbox-index="0"]');
    await idTrigger0.click();
    await expect(dialog).toHaveAttribute('open', '');
    await expect(dialogKind).toHaveText(idCopy.caseStudy.visualKinds.screenshot);
    await page.keyboard.press('ArrowRight');
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-pos.webp');
    await expect(dialogCounter).toHaveText('02 / 03');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(idTrigger0).toBeFocused();
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`passes WCAG AA axe-core (0 critical/serious) and 0px overflow on ID and AR Home, Case Studies, Command Palette, and Lightbox in ${theme} mode`, async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({
        colorScheme: theme,
        ...(baseURL ? { baseURL } : {}),
      });
      const page = await context.newPage();

      const routes = [
        '/id',
        '/ar',
        localizedProjectRoute('slinga-flood-ews', 'id'),
        localizedProjectRoute('slinga-flood-ews', 'ar'),
        localizedProjectRoute('kedai-paradise-pos', 'ar'),
      ] as const;

      for (const width of [360, 1440]) {
        await page.setViewportSize({ width, height: 800 });

        for (const route of routes) {
          const response = await page.goto(route, { waitUntil: 'networkidle' });
          expect(response?.status(), `Non-200 on ${route}`).toBe(200);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(overflow, `Overflow on ${route} at ${width}px (${theme})`).toBeLessThanOrEqual(0);

          const axeResults = await new AxeBuilder({ page }).analyze();
          const seriousOrCritical = axeResults.violations.filter(
            (v) => v.impact === 'critical' || v.impact === 'serious',
          );
          expect(
            seriousOrCritical,
            `Axe violations on ${route} at ${width}px (${theme}): ${JSON.stringify(
              seriousOrCritical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
            )}`,
          ).toEqual([]);
        }
      }

      // Check open Arabic Command Palette at 360px & 1440px
      for (const width of [360, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/ar', { waitUntil: 'networkidle' });
        await page.locator('button[data-command-palette-trigger]').click();
        await expect(page.locator('dialog[data-command-dialog]')).toHaveAttribute('open', '');

        const paletteAxe = await new AxeBuilder({ page }).analyze();
        const paletteViolations = paletteAxe.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious',
        );
        expect(
          paletteViolations,
          `Axe violations on open /ar Command Palette at ${width}px (${theme})`,
        ).toEqual([]);
      }

      // Check open Arabic Lightbox at 1440px
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(localizedProjectRoute('kedai-paradise-pos', 'ar'), {
        waitUntil: 'networkidle',
      });
      await page.locator('[data-lightbox-trigger]').first().click();
      await expect(page.locator('dialog[data-lightbox-dialog]')).toHaveAttribute('open', '');

      const lightboxAxe = await new AxeBuilder({ page }).analyze();
      const lightboxViolations = lightboxAxe.violations.filter(
        (v) => v.impact === 'critical' || v.impact === 'serious',
      );
      expect(lightboxViolations, `Axe violations on open /ar Lightbox (${theme})`).toEqual([]);

      await context.close();
    });
  }
});

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';
import { sortFlagshipProjects } from '../../src/domain/project-filter.js';
import { FLAGSHIP_SLUGS, projectRoute } from '../../src/domain/route-contract.js';
import { type FlagshipProject, FlagshipProjectSchema } from '../../src/domain/schemas.js';

async function loadOrderedProjects(): Promise<readonly FlagshipProject[]> {
  const loaded = await Promise.all(
    FLAGSHIP_SLUGS.map(async (slug) => {
      const raw = await readFile(
        path.join(process.cwd(), 'src/content/projects', `${slug}.json`),
        'utf8',
      );
      return FlagshipProjectSchema.parse(JSON.parse(raw));
    }),
  );
  return sortFlagshipProjects(loaded);
}

test.describe('Slice 4: 6 Flagship Case Studies (/projects/[slug]) & Native <dialog> Lightbox', () => {
  test('renders all 6 exact canonical /projects/<slug> routes with verified metrics, architecture, honesty caveats, outbound links, and strict CSP Option A', async ({
    page,
    baseURL,
  }) => {
    const projects = await loadOrderedProjects();
    expect(projects).toHaveLength(6);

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

    for (const project of projects) {
      const route = projectRoute(project.slug);
      const response = await page.goto(route, { waitUntil: 'networkidle' });
      expect(response?.status(), `Expected 200 OK for ${route}`).toBe(200);

      // Raw HTML must never leak raw email or mailto:
      const rawHtml = (await response?.text()) ?? '';
      expect(containsRawEmail(rawHtml), `Raw email leaked on ${route}`).toBe(false);
      expect(rawHtml.toLowerCase(), `mailto: leaked on ${route}`).not.toContain('mailto:');

      // Back link + main H1 + Problem context
      await expect(page.locator('main a[href="/#systems"]').first()).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toContainText(project.title);
      await expect(page.locator('main')).toContainText(project.problem);

      // Metrics receipts
      const metricCards = page.locator('[data-case-metric]');
      await expect(metricCards).toHaveCount(project.metrics.length);
      for (const metric of project.metrics) {
        await expect(page.locator('[data-case-metrics]')).toContainText(metric.label);
        await expect(page.locator('[data-case-metrics]')).toContainText(metric.value);
      }

      // Architecture points
      const archList = page.locator('[data-architecture-list]');
      await expect(archList.locator('li')).toHaveCount(project.architecturePoints.length);
      for (const point of project.architecturePoints) {
        await expect(archList).toContainText(point);
      }

      // Honesty caveats (rendered prominently when non-empty; omitted cleanly when empty)
      const honestySection = page.locator('[data-honesty-notes]');
      if (project.honestyNotes.length > 0) {
        await expect(honestySection).toBeVisible();
        for (const note of project.honestyNotes) {
          await expect(honestySection).toContainText(note);
        }
      } else {
        await expect(honestySection).toHaveCount(0);
      }

      // Technology stack
      const stackSection = page.locator('[data-case-stack]');
      for (const tech of project.stack) {
        await expect(stackSection).toContainText(tech);
      }

      // Outbound verified artifact links
      const linksSection = page.locator('[data-case-links]');
      for (const link of project.links) {
        const anchor = linksSection.locator(`a[href="${link.href}"]`);
        await expect(anchor).toBeVisible();
        await expect(anchor).toContainText(link.label);
        await expect(anchor).toHaveAttribute('target', '_blank');
        await expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
      }

      // Visual gallery images with exact dimensions & loaded pixels
      const triggers = page.locator('[data-lightbox-trigger]');
      await expect(triggers).toHaveCount(project.visuals.length);
      for (const visual of project.visuals) {
        const img = page.locator(`[data-visual-gallery] img[src="${visual.src}"]`);
        await expect(img).toBeVisible();
        await expect(img).toHaveAttribute('width', String(visual.width));
        await expect(img).toHaveAttribute('height', String(visual.height));
        await expect(img).toHaveAttribute('loading', 'lazy');
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(
            () =>
              img.evaluate((el: HTMLImageElement) => ({
                complete: el.complete,
                naturalWidth: el.naturalWidth,
              })),
            { message: `Lazy image failed to decode: ${visual.src}` },
          )
          .toEqual({ complete: true, naturalWidth: expect.any(Number) });
        const naturalWidth = await img.evaluate((el: HTMLImageElement) => el.naturalWidth);
        expect(naturalWidth, `Image naturalWidth === 0: ${visual.src}`).toBeGreaterThan(0);
      }

      // Slinga-specific honesty assertion: unpublished coursework manuscript PDF
      if (project.slug === 'slinga-flood-ews') {
        await expect(honestySection).toContainText('unpublished coursework technical manuscript');
        await expect(
          linksSection.locator(
            'a[href="https://github.com/BandarAbdulrab/slinga-flood-ews/blob/main/docs/Artikel_Slinga_Flood_EWS_Final_v2.pdf"]',
          ),
        ).toBeVisible();
      }

      // Strict CSP Option A invariants
      const cspAudit = await page.evaluate(() => ({
        inlineStyles: document.querySelectorAll('style').length,
        inlineStyleAttrs: document.querySelectorAll('[style]').length,
        violations: (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
      }));
      expect(cspAudit.inlineStyles, `Inline <style> found on ${route}`).toBe(0);
      expect(cspAudit.inlineStyleAttrs, `Inline style="" found on ${route}`).toBe(0);
      expect(cspAudit.violations, `CSP violations on ${route}`).toEqual([]);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(externalRequests).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
  });

  test('supports sequential prev/next dossier pagination across ordered flagship projects', async ({
    page,
  }) => {
    // First project (order 1): no prev, has next -> kharismart-android-pos
    await page.goto(projectRoute('kedai-paradise-pos'), { waitUntil: 'networkidle' });
    await expect(page.locator('[data-pagination-prev]')).toHaveCount(0);
    const nextFromFirst = page.locator('[data-pagination-next]');
    await expect(nextFromFirst).toHaveAttribute('href', projectRoute('kharismart-android-pos'));
    await nextFromFirst.click();
    await expect(page).toHaveURL(/\/projects\/kharismart-android-pos$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('KharisMart');

    // Middle project (order 4): both prev -> mediaverse and next -> k24klik-flutter-redesign
    await page.goto(projectRoute('slinga-flood-ews'), { waitUntil: 'networkidle' });
    await expect(page.locator('[data-pagination-prev]')).toHaveAttribute(
      'href',
      projectRoute('mediaverse'),
    );
    await expect(page.locator('[data-pagination-next]')).toHaveAttribute(
      'href',
      projectRoute('k24klik-flutter-redesign'),
    );

    // Last project (order 6): has prev -> k24klik-flutter-redesign, no next
    await page.goto(projectRoute('godot-gamedev-exhibition'), { waitUntil: 'networkidle' });
    await expect(page.locator('[data-pagination-prev]')).toHaveAttribute(
      'href',
      projectRoute('k24klik-flutter-redesign'),
    );
    await expect(page.locator('[data-pagination-next]')).toHaveCount(0);
  });

  test('operates native <dialog> lightbox with click, keyboard, Esc, backdrop close, multi-visual stepping, and focus restoration', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // Multi-visual project (Kedai Paradise: 3 visuals)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(projectRoute('kedai-paradise-pos'), { waitUntil: 'networkidle' });

    const dialog = page.locator('dialog[data-lightbox-dialog]');
    const dialogImage = dialog.locator('[data-lightbox-image]');
    const dialogCaption = dialog.locator('[data-lightbox-caption]');
    const dialogCounter = dialog.locator('[data-lightbox-counter]');
    const closeBtn = dialog.locator('[data-lightbox-close]');
    const prevBtn = dialog.locator('[data-lightbox-prev]');
    const nextBtn = dialog.locator('[data-lightbox-next]');

    // Closed initially
    await expect(dialog).not.toHaveAttribute('open', '');

    // 1. Click trigger #2 -> opens dialog with visual #2
    const trigger1 = page.locator('[data-lightbox-trigger][data-lightbox-index="0"]');
    const trigger2 = page.locator('[data-lightbox-trigger][data-lightbox-index="1"]');
    await trigger2.click();

    await expect(dialog).toHaveAttribute('open', '');
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-pos.webp');
    await expect(dialogCaption).toContainText('Cashier POS workflow');
    await expect(dialogCounter).toContainText('02 / 03');
    await expect(prevBtn).toBeVisible();
    await expect(nextBtn).toBeVisible();

    // Zero inline style attributes even while lightbox is open
    expect(await page.evaluate(() => document.querySelectorAll('[style]').length)).toBe(0);

    // Accessibility check while dialog is open
    const openAxe = await new AxeBuilder({ page }).analyze();
    const openViolations = openAxe.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious',
    );
    expect(openViolations).toEqual([]);

    // 2. Keyboard ArrowRight advances to visual #3, prev button steps back to #2
    await page.keyboard.press('ArrowRight');
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-erd.webp');
    await expect(dialogCounter).toContainText('03 / 03');

    await prevBtn.click();
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-pos.webp');
    await expect(dialogCounter).toContainText('02 / 03');

    // 3. Escape closes dialog and restores focus to trigger #2
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(trigger2).toBeFocused();

    // 4. Keyboard Enter opens trigger #1; Close button closes and restores focus to trigger #1
    await trigger1.focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveAttribute('open', '');
    await expect(dialogImage).toHaveAttribute('src', '/images/kedai-dashboard.webp');
    await closeBtn.click();
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(trigger1).toBeFocused();

    // 5. Backdrop click closes dialog and restores focus to trigger #1
    await trigger1.click();
    await expect(dialog).toHaveAttribute('open', '');
    await page.mouse.click(4, 4);
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(trigger1).toBeFocused();

    // 6. Rapid double-click on trigger is idempotent (no InvalidStateError)
    await trigger1.dblclick();
    await expect(dialog).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');

    // Single-visual project (KharisMart: 1 real handover photo) hides prev/next controls
    await page.goto(projectRoute('kharismart-android-pos'), { waitUntil: 'networkidle' });
    const singleTrigger = page.locator('[data-lightbox-trigger]').first();
    await singleTrigger.click();
    await expect(dialog).toHaveAttribute('open', '');
    await expect(dialogImage).toHaveAttribute('src', '/images/kharismart-handover.webp');
    await expect(prevBtn).toBeHidden();
    await expect(nextBtn).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toHaveAttribute('open', '');
    await expect(singleTrigger).toBeFocused();

    expect(pageErrors).toEqual([]);
  });

  for (const theme of ['dark', 'light'] as const) {
    test(`passes WCAG AA axe-core (0 critical/serious) and 0px horizontal overflow across all 6 case studies at 360px and 1440px in ${theme} mode`, async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({
        colorScheme: theme,
        ...(baseURL ? { baseURL } : {}),
      });
      const page = await context.newPage();

      for (const width of [360, 1440]) {
        await page.setViewportSize({ width, height: 800 });

        for (const slug of FLAGSHIP_SLUGS) {
          const route = projectRoute(slug);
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
            `Axe violations on ${route} at ${width}px (${theme}): ${JSON.stringify(seriousOrCritical.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })))}`,
          ).toEqual([]);
        }
      }

      await context.close();
    });
  }
});

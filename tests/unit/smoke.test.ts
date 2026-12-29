import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { encodeEmailParts } from '../../src/domain/contact-cipher.js';
import { initBotSafeContact } from '../../src/scripts/bot-safe-contact.js';
import { initCommandPalette } from '../../src/scripts/command-palette.js';
import { initLightbox } from '../../src/scripts/lightbox.js';
import { initSystemsFilter } from '../../src/scripts/systems-filter.js';
import {
  loadVercelHeaders,
  resolveStaticPath,
  stripUpgradeInsecureRequests,
} from '../e2e/static-server.mjs';

const ROOT = process.cwd();

interface VercelHeaderEntry {
  key: string;
  value: string;
}

interface VercelHeaderRule {
  source: string;
  headers: VercelHeaderEntry[];
}

interface VercelConfig {
  cleanUrls?: boolean;
  trailingSlash?: boolean;
  headers?: VercelHeaderRule[];
}

function runThemeInit(
  source: string,
  options: {
    storedTheme?: string | null;
    throwOnStorage?: boolean;
    prefersLight?: boolean;
  } = {},
): string | undefined {
  const dataset: Record<string, string> = {};
  const storage = {
    getItem(key: string): string | null {
      if (options.throwOnStorage) {
        throw new Error('SecurityError: storage disabled');
      }
      return key === 'theme' ? (options.storedTheme ?? null) : null;
    },
  };

  const context = {
    document: {
      documentElement: { dataset },
    },
    localStorage: storage,
    window: {
      matchMedia: (query: string) => ({
        matches: query === '(prefers-color-scheme: light)' ? Boolean(options.prefersLight) : false,
      }),
    },
  };

  vm.runInNewContext(source, context);
  return dataset.theme;
}

describe('Iteration 0: Pure Static CSP Option A & Build Contracts', () => {
  it('enforces cleanUrls, trailingSlash=false, and strict CSP Option A headers in vercel.json', async () => {
    const raw = await readFile(path.join(ROOT, 'vercel.json'), 'utf8');
    const config = JSON.parse(raw) as VercelConfig;

    expect(config.cleanUrls).toBe(true);
    expect(config.trailingSlash).toBe(false);

    const globalRule = config.headers?.find((rule) => rule.source === '/(.*)');
    expect(globalRule).toBeDefined();

    const headerMap = new Map(
      (globalRule?.headers ?? []).map((entry) => [entry.key.toLowerCase(), entry.value]),
    );

    const csp = headerMap.get('content-security-policy');
    expect(csp).toBeDefined();
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');

    const requiredDirectives = [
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
      'upgrade-insecure-requests',
    ];
    for (const directive of requiredDirectives) {
      expect(csp).toContain(directive);
    }

    expect(headerMap.get('strict-transport-security')).toBe(
      'max-age=63072000; includeSubDomains; preload',
    );
    expect(headerMap.get('x-content-type-options')).toBe('nosniff');
    expect(headerMap.get('x-frame-options')).toBe('DENY');
    expect(headerMap.get('referrer-policy')).toBe('strict-origin-when-cross-origin');

    const permissionsPolicy = headerMap.get('permissions-policy');
    expect(permissionsPolicy).toBe('camera=(), microphone=(), geolocation=()');
    expect(permissionsPolicy).not.toContain('interest-cohort');

    // LOW-02: COOP same-origin on global rule, never global CORP same-origin (breaks OG embeds)
    expect(headerMap.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(headerMap.has('cross-origin-resource-policy')).toBe(false);

    // LOW-02: Immutable caching strictly for content-hashed /_astro/* assets
    const astroRule = config.headers?.find((rule) => rule.source === '/_astro/(.*)');
    expect(astroRule, 'vercel.json must define /_astro/(.*) Cache-Control rule').toBeDefined();
    const astroHeaderMap = new Map(
      (astroRule?.headers ?? []).map((entry) => [entry.key.toLowerCase(), entry.value]),
    );
    expect(astroHeaderMap.get('cache-control')).toBe('public, max-age=31536000, immutable');

    // Mutable HTML, PDFs, and OG images must NOT carry immutable caching
    expect(headerMap.get('cache-control') ?? '').not.toContain('immutable');
    const mutableImmutableRules = (config.headers ?? []).filter(
      (rule) =>
        rule.source !== '/_astro/(.*)' &&
        rule.headers.some(
          (h) =>
            h.key.toLowerCase() === 'cache-control' && h.value.toLowerCase().includes('immutable'),
        ),
    );
    expect(mutableImmutableRules).toEqual([]);
  });

  it('configures Astro 7 with canonical site, trailingSlash=never, inlineStylesheets=never, and @tailwindcss/vite', async () => {
    const configSource = await readFile(path.join(ROOT, 'astro.config.mjs'), 'utf8');

    expect(configSource).toContain("site: 'https://bandarabdulrab.dev'");
    expect(configSource).toContain("trailingSlash: 'never'");
    expect(configSource).toContain("inlineStylesheets: 'never'");
    expect(configSource).toContain('@tailwindcss/vite');
  });

  it('resolves theme deterministically in public/theme-init.js without throwing on blocked storage', async () => {
    const themeScript = await readFile(path.join(ROOT, 'public/theme-init.js'), 'utf8');

    // Explicit localStorage overrides OS preference
    expect(runThemeInit(themeScript, { storedTheme: 'light', prefersLight: false })).toBe('light');
    expect(runThemeInit(themeScript, { storedTheme: 'dark', prefersLight: true })).toBe('dark');

    // Invalid stored value falls back to OS preference -> dark default
    expect(runThemeInit(themeScript, { storedTheme: 'sepia', prefersLight: true })).toBe('light');
    expect(runThemeInit(themeScript, { storedTheme: 'sepia', prefersLight: false })).toBe('dark');

    // No stored preference uses OS light or defaults to dark
    expect(runThemeInit(themeScript, { storedTheme: null, prefersLight: true })).toBe('light');
    expect(runThemeInit(themeScript, { storedTheme: null, prefersLight: false })).toBe('dark');

    // Restricted/blocked localStorage degrades safely
    expect(runThemeInit(themeScript, { throwOnStorage: true, prefersLight: true })).toBe('light');
    expect(runThemeInit(themeScript, { throwOnStorage: true, prefersLight: false })).toBe('dark');
  });

  it('strips only upgrade-insecure-requests on local HTTP and blocks path traversal in static-server', async () => {
    const headers = await loadVercelHeaders(path.join(ROOT, 'vercel.json'), {
      stripUpgrade: true,
    });
    const csp = headers['Content-Security-Policy'] ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("style-src 'self'");
    expect(csp).not.toContain('upgrade-insecure-requests');
    expect(stripUpgradeInsecureRequests("default-src 'self'; upgrade-insecure-requests")).toBe(
      "default-src 'self'",
    );

    const distDir = path.join(ROOT, 'dist');
    const traversal = await resolveStaticPath(distDir, '/../../package.json');
    expect(traversal.statusCode).toBe(404);
    expect(traversal.filePath).toBe(path.join(distDir, '404.html'));

    const encodedTraversal = await resolveStaticPath(distDir, '/%2e%2e/package.json');
    expect(encodedTraversal.statusCode).toBe(404);
    expect(encodedTraversal.filePath).toBe(path.join(distDir, '404.html'));

    // LOW-03: protocol-relative paths must resolve to 404, never "/"
    const protocolRelative = await resolveStaticPath(distDir, '//evil.example.com');
    expect(protocolRelative.statusCode).toBe(404);
    expect(protocolRelative.filePath).toBe(path.join(distDir, '404.html'));
  });

  it('pins all GitHub Actions in ci.yml to 40-char commit SHAs, configures trivy.yaml, declares zod, and enforces strict test:dist', async () => {
    const ciRaw = await readFile(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
    const usesMatches = Array.from(ciRaw.matchAll(/^\s*-?\s*uses:\s*([^\s#]+)/gm)).map((m) => m[1]);
    expect(usesMatches.length).toBeGreaterThanOrEqual(4);

    for (const ref of usesMatches) {
      expect(ref, `GitHub Action must be pinned to a 40-char commit SHA: ${ref}`).toMatch(
        /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40}$/,
      );
    }

    expect(ciRaw).not.toContain('trivy-action@0.30.0');
    expect(ciRaw).toMatch(/trivy-config:\s*['"]?trivy\.yaml['"]?/);

    // LOW-01: CI and verify.sh must pass --ignore-scripts to npm ci
    expect(ciRaw).toMatch(/^\s*run:\s*npm ci --ignore-scripts\s*$/m);
    expect(ciRaw).not.toMatch(/^\s*run:\s*npm ci\s*$/m);

    const verifyShRaw = await readFile(path.join(ROOT, 'scripts/agent/verify.sh'), 'utf8');
    expect(verifyShRaw).toContain('npm ci --ignore-scripts');
    expect(verifyShRaw).not.toMatch(/"Install JS deps"\s+npm ci\s*$/m);

    // MED-03 / V2 Pre-Launch: Concrete production ops runbook must cover rollback, failover, DNS, preserved & V2 localized routes
    const runbookRaw = await readFile(path.join(ROOT, 'docs/RUNBOOK.md'), 'utf8');
    expect(runbookRaw).toContain('bandarabdulrab.dev');
    expect(runbookRaw).toMatch(/rollback/i);
    expect(runbookRaw).toMatch(/failover/i);
    expect(runbookRaw).toMatch(/Rumahweb/i);
    expect(runbookRaw).toContain('/docs/Bandar_Abdulrab_Resume.pdf');
    expect(runbookRaw).toContain('/docs/Bandar_Abdulrab_CV.pdf');
    expect(runbookRaw).toContain('/og-card.png');
    expect(runbookRaw).toContain('/id');
    expect(runbookRaw).toContain('/ar');
    expect(runbookRaw).toContain('cbc9567');
    expect(runbookRaw).toContain('32');

    const trivyRaw = await readFile(path.join(ROOT, 'trivy.yaml'), 'utf8');
    expect(trivyRaw).toContain('LGPL-3.0-or-later');

    const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      scripts?: Record<string, string>;
    };
    expect(pkg.dependencies?.zod, 'zod must be declared explicitly in package.json').toBeTruthy();
    expect(pkg.scripts?.['test:dist']).toBe('vitest run tests/unit/dist-contract.test.ts');
  });
});

describe('V2 Slice 3 (T10): Arabic Font Provenance & Localized Client Script Behavior', () => {
  it('declares @fontsource/ibm-plex-sans-arabic in package.json dependencies', async () => {
    const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
    };
    expect(
      pkg.dependencies?.['@fontsource/ibm-plex-sans-arabic'],
      '@fontsource/ibm-plex-sans-arabic must be installed in dependencies',
    ).toBeTruthy();
  });

  it('formats systems-filter live count in label-first mode for Arabic and prefix-unit mode for EN/ID', () => {
    const makeFilterDoc = (dataset: Record<string, string>) => {
      const listeners: Array<() => void> = [];
      const countEl = { dataset, textContent: '' };
      const allBtn = {
        dataset: { filterCategory: 'All' },
        setAttribute: () => {},
        addEventListener: (_type: string, cb: () => void) => listeners.push(cb),
      };
      const kotlinBtn = {
        dataset: { filterCategory: 'Native Android (Kotlin)' },
        setAttribute: () => {},
        addEventListener: (_type: string, cb: () => void) => listeners.push(cb),
      };
      const cards = [
        { dataset: { projectCategory: 'Native Android (Kotlin)' }, hidden: false },
        { dataset: { projectCategory: 'Cloud & DevOps' }, hidden: false },
      ];
      const root = {
        dataset: {} as Record<string, string>,
        querySelectorAll: (sel: string) => {
          if (sel === '[data-filter-category]') return [allBtn, kotlinBtn];
          if (sel === '[data-project-card]') return cards;
          return [];
        },
        querySelector: (sel: string) => (sel === '[data-filter-count]' ? countEl : null),
      };
      const doc = {
        querySelector: (sel: string) => (sel === '[data-systems-root]' ? root : null),
      } as unknown as Document;
      return { doc, countEl, triggerKotlin: () => listeners[1]?.() };
    };

    const ar = makeFilterDoc({
      countFormat: 'label-first',
      prefix: 'المعروض:',
      singular: 'نظام',
      plural: 'أنظمة',
    });
    initSystemsFilter(ar.doc);
    expect(ar.countEl.textContent).toBe('المعروض: 2');
    ar.triggerKotlin();
    expect(ar.countEl.textContent).toBe('المعروض: 1');

    const en = makeFilterDoc({
      countFormat: 'prefix-unit',
      prefix: 'Showing',
      singular: 'system',
      plural: 'systems',
    });
    initSystemsFilter(en.doc);
    expect(en.countEl.textContent).toBe('Showing 2 systems');
    en.triggerKotlin();
    expect(en.countEl.textContent).toBe('Showing 1 system');
  });

  it('mirrors Lightbox ArrowLeft/ArrowRight stepping when document dir is rtl', () => {
    const runLightbox = (dir: 'ltr' | 'rtl') => {
      const dialogListeners = new Map<string, (ev: unknown) => void>();
      const triggerListeners: Array<() => void> = [];
      const imageEl = { src: '', alt: '', width: 0, height: 0 };
      const captionEl = { textContent: '' };
      const kindEl = { textContent: '' };
      const counterEl = { textContent: '' };
      const prevBtn = { hidden: false, addEventListener: () => {} };
      const nextBtn = { hidden: false, addEventListener: () => {} };
      const closeBtn = { addEventListener: () => {} };

      const dialog = {
        open: false,
        dataset: {} as Record<string, string>,
        showModal() {
          this.open = true;
        },
        close() {
          this.open = false;
        },
        querySelector: (sel: string) => {
          if (sel === '[data-lightbox-image]') return imageEl;
          if (sel === '[data-lightbox-caption]') return captionEl;
          if (sel === '[data-lightbox-kind]') return kindEl;
          if (sel === '[data-lightbox-counter]') return counterEl;
          if (sel === '[data-lightbox-close]') return closeBtn;
          if (sel === '[data-lightbox-prev]') return prevBtn;
          if (sel === '[data-lightbox-next]') return nextBtn;
          return null;
        },
        addEventListener: (type: string, cb: (ev: unknown) => void) => {
          dialogListeners.set(type, cb);
        },
      };

      const triggers = ['0', '1', '2'].map((idx) => ({
        dataset: {
          lightboxSrc: `/img-${idx}.webp`,
          lightboxAlt: `alt-${idx}`,
          lightboxCaption: `cap-${idx}`,
          lightboxWidth: '800',
          lightboxHeight: '600',
          lightboxKind: idx === '0' ? 'لقطة شاشة' : 'مخطط معماري',
        },
        addEventListener: (_type: string, cb: () => void) => {
          triggerListeners.push(cb);
        },
      }));

      const doc = {
        documentElement: { dir },
        querySelector: (sel: string) => (sel === 'dialog[data-lightbox-dialog]' ? dialog : null),
        querySelectorAll: (sel: string) => (sel === '[data-lightbox-trigger]' ? triggers : []),
      } as unknown as Document;

      initLightbox(doc);
      // Open on index 0
      triggerListeners[0]?.();
      return {
        imageEl,
        kindEl,
        counterEl,
        pressKey: (key: string) => {
          dialogListeners.get('keydown')?.({ key, preventDefault: () => {} });
        },
      };
    };

    const rtl = runLightbox('rtl');
    expect(rtl.kindEl.textContent).toBe('لقطة شاشة');
    rtl.pressKey('ArrowLeft');
    expect(rtl.imageEl.src).toBe('/img-1.webp');
    expect(rtl.counterEl.textContent).toBe('02 / 03');
    rtl.pressKey('ArrowRight');
    expect(rtl.imageEl.src).toBe('/img-0.webp');

    const ltr = runLightbox('ltr');
    ltr.pressKey('ArrowRight');
    expect(ltr.imageEl.src).toBe('/img-1.webp');
    ltr.pressKey('ArrowLeft');
    expect(ltr.imageEl.src).toBe('/img-0.webp');
  });

  it('uses localized data-mailto-subject in bot-safe-contact.ts when assembling mailto href', () => {
    const cipher = encodeEmailParts('hello', 'example.test', 42, 7);
    let capturedHref = '';
    let clickCb: (() => void) | undefined;

    const composeBtn = {
      addEventListener: (_type: string, cb: () => void) => {
        clickCb = cb;
      },
      dispatchEvent: (ev: CustomEvent<{ href: string }>) => {
        capturedHref = ev.detail.href;
        return false;
      },
    };
    const root = {
      dataset: {
        cipherXor: String(cipher.xorKey),
        cipherOffset: String(cipher.offset),
        cipherUser: cipher.userCodes.join(','),
        cipherDomain: cipher.domainCodes.join(','),
        mailtoSubject: 'استفسار هندسي — bandarabdulrab.dev',
      } as Record<string, string>,
      querySelector: (sel: string) => (sel === '[data-contact-compose]' ? composeBtn : null),
    };
    const doc = {
      querySelectorAll: (sel: string) => (sel === '[data-contact-root]' ? [root] : []),
    } as unknown as Document;

    initBotSafeContact(doc);
    clickCb?.();

    const expectedPrefix = `mailto:hello${String.fromCharCode(64)}example.test?subject=`;
    expect(capturedHref).toBe(
      `${expectedPrefix}${encodeURIComponent('استفسار هندسي — bandarabdulrab.dev')}`,
    );
  });

  it('uses localized label-first command count and theme toast strings in command-palette.ts', () => {
    const optionClickListeners: Array<() => void> = [];
    let triggerClickCb: ((ev: { preventDefault: () => void; detail: number }) => void) | undefined;

    const optionEl = {
      id: 'cmd-opt-action-toggle-theme',
      hidden: false,
      dataset: {
        cmdId: 'action-toggle-theme',
        cmdLabel: 'تبديل المظهر الداكن / الفاتح',
        cmdSubtitle: 'التبديل بين المظهر الداكن والفاتح',
        cmdGroup: 'Actions',
        cmdAction: 'toggle-theme',
        cmdTarget: 'toggle-theme',
        cmdKeywords: 'المظهر',
      },
      setAttribute: () => {},
      scrollIntoView: () => {},
      addEventListener: (type: string, cb: () => void) => {
        if (type === 'click') optionClickListeners.push(cb);
      },
    };

    const countEl = {
      dataset: {
        countFormat: 'label-first',
        countLabel: 'الأوامر:',
        countSingular: 'أمر',
        countPlural: 'أوامر',
      },
      textContent: '',
    };
    const toastEl = { textContent: '', hidden: true };
    const inputEl = {
      value: '',
      focus: () => {},
      setAttribute: () => {},
      removeAttribute: () => {},
      addEventListener: () => {},
    };
    const listEl = {
      hidden: false,
      querySelectorAll: (sel: string) => (sel === '[data-command-option]' ? [optionEl] : []),
      appendChild: () => {},
    };
    const emptyEl = { hidden: true };
    const triggerEl = {
      addEventListener: (
        type: string,
        cb: (ev: { preventDefault: () => void; detail: number }) => void,
      ) => {
        if (type === 'click') triggerClickCb = cb;
      },
    };
    const dialog = {
      open: false,
      dataset: {
        toastThemeDark: 'تم التبديل إلى المظهر الداكن.',
        toastThemeLight: 'تم التبديل إلى المظهر الفاتح.',
      } as Record<string, string>,
      showModal() {
        this.open = true;
      },
      close() {
        this.open = false;
      },
      querySelector: (sel: string) => {
        if (sel === '[data-command-input]') return inputEl;
        if (sel === '[data-command-list]') return listEl;
        if (sel === '[data-command-empty]') return emptyEl;
        if (sel === '[data-command-count]') return countEl;
        return null;
      },
      addEventListener: () => {},
    };

    const docElement = { dataset: { theme: 'dark' } };
    const doc = {
      documentElement: docElement,
      activeElement: null,
      querySelector: (sel: string) => {
        if (sel === 'dialog[data-command-dialog]') return dialog;
        if (sel === '[data-command-toast]') return toastEl;
        return null;
      },
      querySelectorAll: (sel: string) => {
        if (sel === '[data-command-palette-trigger]') return [triggerEl];
        if (sel === 'dialog[open]') return [];
        return [];
      },
      addEventListener: () => {},
    } as unknown as Document;

    const prevWindow = (globalThis as { window?: unknown }).window;
    const prevHtmlElement = (globalThis as { HTMLElement?: unknown }).HTMLElement;
    (globalThis as { HTMLElement?: unknown }).HTMLElement = class {};
    (globalThis as { window?: unknown }).window = {
      dispatchEvent: (ev: Event) => {
        if (ev.type === 'portfolio:toggle-theme') {
          docElement.dataset.theme = docElement.dataset.theme === 'dark' ? 'light' : 'dark';
        }
        return true;
      },
    };

    try {
      initCommandPalette(doc);
      triggerClickCb?.({ preventDefault: () => {}, detail: 1 });
      expect(countEl.textContent).toBe('الأوامر: 1');

      optionClickListeners[0]?.();
      expect(toastEl.textContent).toBe('تم التبديل إلى المظهر الفاتح.');
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
      if (prevHtmlElement === undefined) {
        delete (globalThis as { HTMLElement?: unknown }).HTMLElement;
      } else {
        (globalThis as { HTMLElement?: unknown }).HTMLElement = prevHtmlElement;
      }
    }
  });
});

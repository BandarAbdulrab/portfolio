import { readFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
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

    // MED-03: Concrete production ops runbook must exist and cover rollback, failover, DNS & preserved routes
    const runbookRaw = await readFile(path.join(ROOT, 'docs/RUNBOOK.md'), 'utf8');
    expect(runbookRaw).toContain('bandarabdulrab.dev');
    expect(runbookRaw).toMatch(/rollback/i);
    expect(runbookRaw).toMatch(/failover/i);
    expect(runbookRaw).toMatch(/Rumahweb/i);
    expect(runbookRaw).toContain('/docs/Bandar_Abdulrab_Resume.pdf');
    expect(runbookRaw).toContain('/docs/Bandar_Abdulrab_CV.pdf');
    expect(runbookRaw).toContain('/og-card.png');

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

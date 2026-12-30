import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';

const ROOT = process.cwd();

interface StyleViolation {
  readonly file: string;
  readonly rule: string;
  readonly match: string;
}

const PHYSICAL_CSS_RULES: ReadonlyArray<{ readonly name: string; readonly regex: RegExp }> = [
  {
    name: 'physical-css-margin-padding-border-scroll',
    regex:
      /(?:^|[\s;{])(?:margin|padding|border|scroll-margin|scroll-padding)-(?:left|right)(?:-[a-z]+)?\s*:/gi,
  },
  {
    name: 'physical-css-border-radius-corner',
    regex: /(?:^|[\s;{])border-(?:top|bottom)-(?:left|right)-radius\s*:/gi,
  },
  {
    name: 'physical-css-inset-left-right',
    regex: /(?:^|[\s;{])(?:left|right)\s*:/gi,
  },
  {
    name: 'physical-css-text-align-left-right',
    regex: /text-align\s*:\s*(?:left|right)\b/gi,
  },
  {
    name: 'physical-css-float-clear-left-right',
    regex: /(?:float|clear)\s*:\s*(?:left|right)\b/gi,
  },
];

const PHYSICAL_TAILWIND_CLASS_RULES: ReadonlyArray<{
  readonly name: string;
  readonly regex: RegExp;
}> = [
  {
    name: 'physical-tw-spacing-or-inset',
    regex: /(?:^|[\s"'`])(?:[a-z0-9-]+:)*-?(?:ml|mr|pl|pr|left|right)-(?:\d|px|auto|full|\[)/g,
  },
  {
    name: 'physical-tw-border',
    regex: /(?:^|[\s"'`])(?:[a-z0-9-]+:)*border-(?:l|r)(?:-\d|-[a-z]|-\[|(?=$|[\s"'`]))/g,
  },
  {
    name: 'physical-tw-text-align',
    regex: /(?:^|[\s"'`])(?:[a-z0-9-]+:)*text-(?:left|right)(?=$|[\s"'`])/g,
  },
  {
    name: 'physical-tw-float-clear',
    regex: /(?:^|[\s"'`])(?:[a-z0-9-]+:)*(?:float|clear)-(?:left|right)(?=$|[\s"'`])/g,
  },
  {
    name: 'physical-tw-rounded-side',
    regex: /(?:^|[\s"'`])(?:[a-z0-9-]+:)*rounded-(?:l|r|tl|tr|bl|br)(?:-[a-z0-9]+|(?=$|[\s"'`]))/g,
  },
];

const REQUIRED_SLICE_3_FILES = [
  'src/components/Header.astro',
  'src/components/Footer.astro',
  'src/components/HeroDossier.astro',
  'src/components/SystemsIndex.astro',
  'src/components/BenchmarksLedger.astro',
  'src/components/SupportingLabs.astro',
  'src/components/BackgroundLedger.astro',
  'src/components/BotSafeContact.astro',
  'src/scripts/theme-toggle.ts',
  'src/scripts/systems-filter.ts',
  'src/scripts/bot-safe-contact.ts',
] as const;

const REQUIRED_V2_SLICE_3_FILES = [
  'src/styles/arabic-fonts.css',
  'src/components/ArabicFontsHead.astro',
  'src/components/views/HomeDossierView.astro',
  'src/components/views/CaseStudyView.astro',
] as const;

const FORBIDDEN_HARDCODED_EN_CHROME = [
  'Post-Graduation · Home Base',
  'B.Sc. Informatics (UIN Saizu International Scholar)',
  'Bot-Safe Direct Dispatch',
  'Verified Documents & Profiles',
  'Canonical PDFs & public engineering profiles',
  'Static Astro 7 · Strict CSP',
  'Primary sections',
  'Mobile sections',
  'Available commands',
  'Clear search',
  'Click or press Enter to zoom',
  'Role & Ownership',
  'Case study pagination',
  'Verify Credential ↗',
  'GitHub Repository ↗',
  'Live Interactive Tool ↗',
  'Video Walkthrough ↗',
] as const;

async function listFilesIfDirExists(dir: string): Promise<string[]> {
  try {
    await access(dir);
  } catch {
    return [];
  }

  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFilesIfDirExists(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '');
}

function scanPhysicalCss(source: string, file: string): StyleViolation[] {
  const cleaned = stripCssComments(source);
  const violations: StyleViolation[] = [];
  for (const rule of PHYSICAL_CSS_RULES) {
    const matches = cleaned.match(rule.regex);
    if (matches) {
      for (const m of matches) {
        violations.push({ file, rule: rule.name, match: m.trim() });
      }
    }
  }
  return violations;
}

function scanPhysicalTailwindClasses(source: string, file: string): StyleViolation[] {
  const violations: StyleViolation[] = [];
  // Inspect class="...", class:list={[...]}, and quoted class strings inside client scripts
  const classAttrRegex = /\bclass(?:Name)?\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g;
  const classListRegex = /\bclass:list\s*=\s*\{([\s\S]*?)\}/g;

  const snippets: string[] = [];
  for (const match of source.matchAll(classAttrRegex)) {
    snippets.push(match[1] ?? match[2] ?? match[3] ?? '');
  }
  for (const match of source.matchAll(classListRegex)) {
    const body = match[1] ?? '';
    for (const literal of body.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)) {
      snippets.push(literal[1] ?? literal[2] ?? literal[3] ?? '');
    }
  }
  if (file.endsWith('.ts')) {
    for (const literal of source.matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)) {
      snippets.push(literal[1] ?? literal[2] ?? literal[3] ?? '');
    }
  }

  for (const classList of snippets) {
    for (const rule of PHYSICAL_TAILWIND_CLASS_RULES) {
      const hits = classList.match(rule.regex);
      if (hits) {
        for (const hit of hits) {
          violations.push({ file, rule: rule.name, match: hit.trim() });
        }
      }
    }
  }
  return violations;
}

describe('CSS Logical Properties & Strict CSP Template Guardrails (Slice 3)', () => {
  it('catches physical CSS properties and physical Tailwind utilities in synthetic samples', () => {
    const badCss = `
      .card { margin-left: 1rem; padding-right: 8px; border-left: 1px solid red; left: 0; text-align: left; float: right; border-top-left-radius: 4px; }
    `;
    const cssViolations = scanPhysicalCss(badCss, 'synthetic.css');
    expect(cssViolations.length).toBeGreaterThanOrEqual(7);

    const badMarkup = `<div class="ml-4 pr-2 border-l text-left md:right-0 rounded-tl-md float-right"></div>`;
    const twViolations = scanPhysicalTailwindClasses(badMarkup, 'synthetic.astro');
    expect(twViolations.length).toBeGreaterThanOrEqual(7);

    const badClassList = `<div class:list={['flex', isBad ? 'ml-2 border-r' : 'text-right']}></div>`;
    expect(
      scanPhysicalTailwindClasses(badClassList, 'synthetic.astro').length,
    ).toBeGreaterThanOrEqual(3);

    const badScript = `const cls = ['pl-4', 'float-left'];`;
    expect(scanPhysicalTailwindClasses(badScript, 'synthetic.ts').length).toBeGreaterThanOrEqual(2);

    const goodCss = `
      .card { margin-inline-start: 1rem; padding-inline-end: 8px; border-inline-start: 1px solid currentColor; inset-inline-start: 0; text-align: start; border-start-start-radius: 4px; }
    `;
    expect(scanPhysicalCss(goodCss, 'good.css')).toEqual([]);

    const goodMarkup = `<div class="ms-4 pe-2 border-s text-start md:end-0 rounded-ss-md px-4 mx-auto"></div>`;
    expect(scanPhysicalTailwindClasses(goodMarkup, 'good.astro')).toEqual([]);
  });

  it('requires all Slice 3 Home editorial components and client ES modules to exist', async () => {
    const missing: string[] = [];
    for (const relPath of REQUIRED_SLICE_3_FILES) {
      try {
        await access(path.join(ROOT, relPath));
      } catch {
        missing.push(relPath);
      }
    }
    expect(missing).toEqual([]);
  });

  it('enforces zero physical directional CSS properties across src/styles/**', async () => {
    const cssFiles = (await listFilesIfDirExists(path.join(ROOT, 'src/styles'))).filter((f) =>
      f.endsWith('.css'),
    );
    expect(cssFiles.length).toBeGreaterThanOrEqual(2);

    const violations: StyleViolation[] = [];
    for (const filePath of cssFiles) {
      const rel = path.relative(ROOT, filePath);
      const source = await readFile(filePath, 'utf8');
      violations.push(...scanPhysicalCss(source, rel));
    }
    expect(violations).toEqual([]);
  });

  it('enforces logical Tailwind classes, strict CSP Option A (no inline styles/handlers), and zero raw email across src/layouts, src/components, src/pages, and src/scripts', async () => {
    const dirs = ['src/layouts', 'src/components', 'src/pages', 'src/scripts'];
    const files: string[] = [];
    for (const dir of dirs) {
      files.push(...(await listFilesIfDirExists(path.join(ROOT, dir))));
    }

    const violations: StyleViolation[] = [];
    for (const filePath of files) {
      const rel = path.relative(ROOT, filePath);
      const source = await readFile(filePath, 'utf8');

      if (filePath.endsWith('.astro') || filePath.endsWith('.ts')) {
        violations.push(...scanPhysicalTailwindClasses(source, rel));
      }

      if (filePath.endsWith('.astro')) {
        if (/<style\b/i.test(source)) {
          violations.push({ file: rel, rule: 'csp-no-style-tag', match: '<style>' });
        }
        if (/\sstyle\s*=/i.test(source)) {
          violations.push({ file: rel, rule: 'csp-no-inline-style-attr', match: 'style=' });
        }
        if (/\son[a-z]+\s*=/i.test(source)) {
          violations.push({ file: rel, rule: 'csp-no-inline-event-handler', match: 'on*=' });
        }
      }

      if (containsRawEmail(source)) {
        violations.push({ file: rel, rule: 'no-raw-email-literal', match: 'raw-email' });
      }
    }

    expect(violations).toEqual([]);
  });
});

describe('V2 Slice 3 (T10): Conditional Arabic Typography, No-Hoisting Slot & Localized Chrome', () => {
  it('requires all V2 Slice 3 Arabic font and shared locale view files to exist', async () => {
    const missing: string[] = [];
    for (const relPath of REQUIRED_V2_SLICE_3_FILES) {
      try {
        await access(path.join(ROOT, relPath));
      } catch {
        missing.push(relPath);
      }
    }
    expect(missing).toEqual([]);
  });

  it('defines unlayered IBM Plex Sans Arabic rules with font-display: optional, mono fallback, and ligature tracking resets', async () => {
    const arabicCss = await readFile(path.join(ROOT, 'src/styles/arabic-fonts.css'), 'utf8');
    const cleaned = stripCssComments(arabicCss);

    expect(cleaned).toContain('IBM Plex Sans Arabic');
    expect(cleaned).toContain('IBM Plex Sans Arabic Fallback');
    expect(cleaned).toContain('font-display: optional');
    expect(cleaned).not.toMatch(/font-display\s*:\s*swap/i);
    expect(cleaned).not.toContain('@layer');

    // Fallback face MUST carry Arabic unicode-range so local("Segoe UI")/local("Arial") never shadows Plus Jakarta Sans for Latin proper nouns
    const fallbackBlockMatch = cleaned.match(
      /@font-face\s*\{[^}]*font-family:\s*["']IBM Plex Sans Arabic Fallback["'][^}]*\}/,
    );
    expect(
      fallbackBlockMatch?.[0],
      'Missing IBM Plex Sans Arabic Fallback @font-face',
    ).toBeTruthy();
    expect(
      fallbackBlockMatch?.[0] ?? '',
      'IBM Plex Sans Arabic Fallback must declare Arabic unicode-range to avoid shadowing Plus Jakarta Sans',
    ).toMatch(/unicode-range\s*:[^;]*U\+0?600-0?6FF/i);

    // Must define weights 400, 500, 600, 700 using self-hosted @fontsource WOFF2
    for (const weight of ['400', '500', '600', '700']) {
      expect(cleaned).toContain(
        `@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-${weight}-normal.woff2`,
      );
    }

    // Unlayered :root[lang="ar"] overrides: font stacks, mono Arabic fallback, zeroed tracking, and ligature guard
    expect(cleaned).toMatch(/:root\[lang="ar"\]/);
    expect(cleaned).toContain('--font-display:');
    expect(cleaned).toContain('--font-sans:');
    expect(cleaned).toContain('--font-mono:');
    expect(cleaned).toMatch(/--font-display:[^;]*Plus Jakarta Sans/);
    expect(cleaned).toMatch(/--font-mono:[^;]*IBM Plex Sans Arabic/);
    expect(cleaned).toContain('--tracking-tight: 0');
    expect(cleaned).toContain('--tracking-wider: 0');
    expect(cleaned).toContain('--tracking-widest: 0');
    expect(cleaned).toMatch(
      /:root\[lang="ar"\]\s+:not\(\[dir="ltr"\]\)\s*\{\s*letter-spacing:\s*0;/,
    );
    expect(scanPhysicalCss(arabicCss, 'src/styles/arabic-fonts.css')).toEqual([]);
  });

  it('enforces Astro 7 no-hoisting invariant in BaseLayout and shared views plus Latin preload suppression on ar', async () => {
    const baseLayout = await readFile(path.join(ROOT, 'src/layouts/BaseLayout.astro'), 'utf8');
    expect(baseLayout).not.toContain('ArabicFontsHead');
    expect(baseLayout).not.toContain('arabic-fonts.css');
    expect(baseLayout).not.toContain('ibm-plex-sans-arabic');
    expect(baseLayout).toContain('<slot name="head" />');
    expect(baseLayout).toMatch(/copy\.locale\s*!==\s*['"]ar['"]/);
    expect(baseLayout).toContain('currentPath');

    const arabicHead = await readFile(
      path.join(ROOT, 'src/components/ArabicFontsHead.astro'),
      'utf8',
    );
    expect(arabicHead).toContain('arabic-fonts.css');
    expect(arabicHead).toContain('ibm-plex-sans-arabic-arabic-400-normal.woff2?url');
    expect(arabicHead).toContain('ibm-plex-sans-arabic-arabic-600-normal.woff2?url');

    for (const viewRel of [
      'src/components/views/HomeDossierView.astro',
      'src/components/views/CaseStudyView.astro',
    ]) {
      const viewSource = await readFile(path.join(ROOT, viewRel), 'utf8');
      expect(viewSource, `${viewRel} must never statically import ArabicFontsHead`).not.toContain(
        'ArabicFontsHead',
      );
      expect(viewSource, `${viewRel} must never statically import arabic-fonts.css`).not.toContain(
        'arabic-fonts.css',
      );
      expect(viewSource, `${viewRel} must forward head slot`).toContain(
        '<slot name="head" slot="head" />',
      );
    }
  });

  it('removes broken LightboxDialog Close regex, wires zero-JS Header locale switcher, and eliminates hardcoded EN chrome across src/components/**', async () => {
    const lightbox = await readFile(path.join(ROOT, 'src/components/LightboxDialog.astro'), 'utf8');
    expect(lightbox).not.toContain('.replace(/^Close');
    expect(lightbox).toContain('copy.lightbox.closeButtonLabel');
    expect(lightbox).toContain('copy.lightbox.prevLabel');
    expect(lightbox).toContain('copy.lightbox.nextLabel');

    const header = await readFile(path.join(ROOT, 'src/components/Header.astro'), 'utf8');
    expect(header).toContain('data-locale-switcher');
    expect(header).toContain('getAlternateRoutes');
    expect(header).toContain('hreflang=');
    expect(header).toContain('aria-current=');
    expect(header).toContain('copy.nav.themeDarkLabel');
    expect(header).toContain('copy.nav.themeLightLabel');

    const componentFiles = (await listFilesIfDirExists(path.join(ROOT, 'src/components'))).filter(
      (f) => f.endsWith('.astro'),
    );
    const hardcodedHits: string[] = [];
    const duplicatedLtrHelperHits: string[] = [];
    for (const filePath of componentFiles) {
      const rel = path.relative(ROOT, filePath);
      const source = await readFile(filePath, 'utf8');
      for (const phrase of FORBIDDEN_HARDCODED_EN_CHROME) {
        if (source.includes(phrase)) {
          hardcodedHits.push(`${rel}: "${phrase}"`);
        }
      }
      if (/const\s+isPureLtrToken\s*=/.test(source)) {
        duplicatedLtrHelperHits.push(rel);
      }
    }
    expect(hardcodedHits).toEqual([]);
    expect(
      duplicatedLtrHelperHits,
      'Components must import shared isPureLtrToken from src/domain/i18n/index.js instead of duplicating it',
    ).toEqual([]);
  });

  it('enforces Quiet Luxury Swiss Editorial polish guardrails (zero gradients/glassmorphism, bespoke selection/print/hairline tokens, dynamic bidi on Arabic names, and cardThumbSrc rendering)', async () => {
    const globalCss = await readFile(path.join(ROOT, 'src/styles/global.css'), 'utf8');
    const cleanedGlobal = stripCssComments(globalCss);

    expect(cleanedGlobal).toContain('::selection');
    expect(cleanedGlobal).toContain('@media print');
    expect(cleanedGlobal).toContain('.surface-dossier');

    const styleAndComponentDirs = ['src/styles', 'src/components', 'src/layouts'];
    const allFiles: string[] = [];
    for (const dir of styleAndComponentDirs) {
      allFiles.push(...(await listFilesIfDirExists(path.join(ROOT, dir))));
    }
    for (const filePath of allFiles) {
      const rel = path.relative(ROOT, filePath);
      const source = await readFile(filePath, 'utf8');
      const cleaned = filePath.endsWith('.css') ? stripCssComments(source) : source;
      expect(cleaned, `Forbidden gradient in ${rel}`).not.toMatch(
        /(?:linear|radial|conic)-gradient|bg-gradient-/i,
      );
      expect(cleaned, `Forbidden glassmorphism in ${rel}`).not.toMatch(
        /backdrop-filter|backdrop-blur/i,
      );
    }

    // Dynamic bidi isolation on brandName / legalName so Arabic names stay RTL with letter-spacing: 0
    for (const rel of [
      'src/components/Header.astro',
      'src/components/HeroDossier.astro',
      'src/components/Footer.astro',
    ]) {
      const src = await readFile(path.join(ROOT, rel), 'utf8');
      expect(src, `${rel} must use isPureLtrToken on brand/legal names`).toContain(
        'isPureLtrToken',
      );
    }

    const systemsIndex = await readFile(
      path.join(ROOT, 'src/components/SystemsIndex.astro'),
      'utf8',
    );
    expect(systemsIndex).toContain('cardThumbSrc');
    expect(systemsIndex).toContain('surface-dossier');

    const supportingLabs = await readFile(
      path.join(ROOT, 'src/components/SupportingLabs.astro'),
      'utf8',
    );
    expect(supportingLabs).toContain('cardThumbSrc');
  });
});

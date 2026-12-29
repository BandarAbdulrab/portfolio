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

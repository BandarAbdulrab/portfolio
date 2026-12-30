import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCommandIndex } from '../../src/domain/command-index.js';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';
import {
  scanTextForGuardrailViolations,
  validateSlingaManuscriptHonesty,
} from '../../src/domain/content-guardrails.js';
import { getUiCopy } from '../../src/domain/i18n/index.js';
import {
  type DossierBundle,
  DossierOverlaySchema,
  ProjectOverlaySchema,
} from '../../src/domain/i18n/localize.js';
import {
  FLAGSHIP_SLUGS,
  NON_DEFAULT_LOCALES,
  SUPPORTED_LOCALES,
} from '../../src/domain/route-contract.js';
import {
  BenchmarkRowSchema,
  CredentialSchema,
  EducationSchema,
  type FlagshipProject,
  FlagshipProjectSchema,
  LanguageSchema,
  MilestoneSchema,
  ProfileSchema,
  ReadingInfluenceSchema,
  StackGroupSchema,
  SupportingLabSchema,
} from '../../src/domain/schemas.js';
import {
  getDossierOverlay,
  getProjectOverlay,
  resolveLocalizedDossier,
  resolveLocalizedHomeData,
  resolveLocalizedProfile,
  resolveLocalizedProject,
  resolveLocalizedProjects,
} from '../../src/lib/localized-content.js';

const ROOT = process.cwd();
const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;

async function readJson<T>(relPath: string): Promise<T> {
  return JSON.parse(await readFile(path.join(ROOT, relPath), 'utf8')) as T;
}

async function listFilesRecursive(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFilesRecursive(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

async function loadCanonicalFixtures(): Promise<{
  readonly dossier: DossierBundle;
  readonly projects: readonly FlagshipProject[];
}> {
  const [
    profileArr,
    labsArr,
    benchmarksArr,
    credentialsArr,
    educationArr,
    languagesArr,
    readingArr,
    milestonesArr,
    stackArr,
    projects,
  ] = await Promise.all([
    readJson<unknown[]>('src/content/profile.json'),
    readJson<unknown[]>('src/content/labs.json'),
    readJson<unknown[]>('src/content/benchmarks.json'),
    readJson<unknown[]>('src/content/credentials.json'),
    readJson<unknown[]>('src/content/education.json'),
    readJson<unknown[]>('src/content/languages.json'),
    readJson<unknown[]>('src/content/reading.json'),
    readJson<unknown[]>('src/content/milestones.json'),
    readJson<unknown[]>('src/content/stack.json'),
    Promise.all(
      FLAGSHIP_SLUGS.map(async (slug) =>
        FlagshipProjectSchema.parse(await readJson<unknown>(`src/content/projects/${slug}.json`)),
      ),
    ),
  ]);

  const dossier: DossierBundle = {
    profile: ProfileSchema.parse(profileArr[0]),
    labs: labsArr.map((item) => SupportingLabSchema.parse(item)),
    benchmarks: benchmarksArr.map((item) => BenchmarkRowSchema.parse(item)),
    credentials: credentialsArr.map((item) => CredentialSchema.parse(item)),
    education: educationArr.map((item) => EducationSchema.parse(item)),
    languages: languagesArr.map((item) => LanguageSchema.parse(item)),
    reading: readingArr.map((item) => ReadingInfluenceSchema.parse(item)),
    milestones: milestonesArr.map((item) => MilestoneSchema.parse(item)),
    stack: stackArr.map((item) => StackGroupSchema.parse(item)),
  };

  return { dossier, projects };
}

describe('V2 localized content overlays & static ES loader contract (AC-12)', () => {
  it('contains exactly 14 clean overlay JSON files under src/content/i18n/ with zero *credentials*.json or duplicated structural fields', async () => {
    const i18nDir = path.join(ROOT, 'src/content/i18n');
    const files = (await listFilesRecursive(i18nDir))
      .map((f) => path.relative(i18nDir, f).replace(/\\/g, '/'))
      .sort();

    const expectedFiles = NON_DEFAULT_LOCALES.flatMap((locale) => [
      `${locale}/dossier.json`,
      ...FLAGSHIP_SLUGS.map((slug) => `${locale}/projects/${slug}.json`),
    ]).sort();

    expect(files).toEqual(expectedFiles);
    expect(files).toHaveLength(14);

    for (const rel of files) {
      expect(
        rel.toLowerCase(),
        `Must never match .gitignore *credentials*.json: ${rel}`,
      ).not.toMatch(/credentials.*\.json$/i);

      const raw = await readFile(path.join(i18nDir, rel), 'utf8');
      expect(raw, `Overlay ${rel} must not duplicate https:// URLs`).not.toMatch(/https?:\/\//i);
      expect(raw, `Overlay ${rel} must not duplicate contactCipher`).not.toContain('contactCipher');
      expect(raw, `Overlay ${rel} must not duplicate ogImagePath`).not.toContain('ogImagePath');
      expect(raw, `Overlay ${rel} must not duplicate /images/ paths`).not.toContain('/images/');
      expect(containsRawEmail(raw), `Raw email detected in ${rel}`).toBe(false);
      expect(scanTextForGuardrailViolations(raw, `src/content/i18n/${rel}`)).toEqual([]);

      const parsed = JSON.parse(raw) as unknown;
      if (rel.endsWith('/dossier.json')) {
        DossierOverlaySchema.parse(parsed);
      } else {
        ProjectOverlaySchema.parse(parsed);
      }
    }
  });

  it('uses static ES JSON imports in src/lib/localized-content.ts without fs/process.cwd()/astro:content coupling', async () => {
    const loaderSource = await readFile(path.join(ROOT, 'src/lib/localized-content.ts'), 'utf8');
    expect(loaderSource).not.toMatch(/node:fs|readFile|process\.cwd/);
    expect(loaderSource).not.toMatch(/from\s+['"]astro:/);
    expect(loaderSource).toContain('../content/i18n/id/dossier.json');
    expect(loaderSource).toContain('../content/i18n/ar/dossier.json');
    for (const slug of FLAGSHIP_SLUGS) {
      expect(loaderSource).toContain(`../content/i18n/id/projects/${slug}.json`);
      expect(loaderSource).toContain(`../content/i18n/ar/projects/${slug}.json`);
    }
  });

  it('resolves EN, ID, and AR dossiers and projects with 100% Zod, key, array-length, optional-field, and structural invariant parity', async () => {
    const { dossier: canonicalDossier, projects: canonicalProjects } =
      await loadCanonicalFixtures();

    for (const locale of NON_DEFAULT_LOCALES) {
      const dossierOverlay = getDossierOverlay(locale);
      expect(dossierOverlay.locale).toBe(locale);

      for (const slug of FLAGSHIP_SLUGS) {
        const projectOverlay = getProjectOverlay(locale, slug);
        expect(projectOverlay.locale).toBe(locale);
        expect(projectOverlay.slug).toBe(slug);
      }
    }

    // Reverse canonical arrays to verify deterministic order sorting across all locales
    const reversedDossier: DossierBundle = {
      profile: canonicalDossier.profile,
      labs: [...canonicalDossier.labs].reverse(),
      benchmarks: [...canonicalDossier.benchmarks].reverse(),
      credentials: [...canonicalDossier.credentials].reverse(),
      education: [...canonicalDossier.education].reverse(),
      languages: [...canonicalDossier.languages].reverse(),
      reading: [...canonicalDossier.reading].reverse(),
      milestones: [...canonicalDossier.milestones].reverse(),
      stack: [...canonicalDossier.stack].reverse(),
    };
    const reversedProjects = [...canonicalProjects].reverse();

    for (const locale of SUPPORTED_LOCALES) {
      const home = resolveLocalizedHomeData(reversedDossier, reversedProjects, locale);
      const dossier = resolveLocalizedDossier(reversedDossier, locale);
      const profile = resolveLocalizedProfile(reversedDossier.profile, locale);
      const projects = resolveLocalizedProjects(reversedProjects, locale);

      expect(profile).toEqual(dossier.profile);
      expect(home.profile).toEqual(dossier.profile);
      expect(home.projects).toEqual(projects);
      expect(projects.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6]);
      expect(projects.map((p) => p.slug)).toEqual([...FLAGSHIP_SLUGS]);
      expect(dossier.labs.map((l) => l.order)).toEqual([1, 2, 3, 4, 5]);
      expect(dossier.benchmarks.map((b) => b.order)).toEqual([1, 2, 3, 4, 5]);
      expect(dossier.credentials.map((c) => c.order)).toEqual([1, 2, 3]);
      expect(dossier.education.map((e) => e.order)).toEqual([1, 2]);
      expect(dossier.languages.map((l) => l.order)).toEqual([1, 2, 3]);
      expect(dossier.reading.map((r) => r.order)).toEqual([1, 2, 3]);
      expect(dossier.milestones.map((m) => m.order)).toEqual([1, 2, 3]);
      expect(dossier.stack.map((s) => s.order)).toEqual([1, 2, 3, 4]);

      // Canonical Zod 4 re-validation
      ProfileSchema.parse(home.profile);
      for (const project of home.projects) {
        FlagshipProjectSchema.parse(project);
      }
      for (const lab of home.labs) {
        SupportingLabSchema.parse(lab);
      }
      for (const row of home.benchmarks) {
        BenchmarkRowSchema.parse(row);
      }
      for (const cred of home.credentials) {
        CredentialSchema.parse(cred);
      }
      for (const edu of home.education) {
        EducationSchema.parse(edu);
      }
      for (const lang of home.languages) {
        LanguageSchema.parse(lang);
      }
      for (const item of home.reading) {
        ReadingInfluenceSchema.parse(item);
      }
      for (const milestone of home.milestones) {
        MilestoneSchema.parse(milestone);
      }
      for (const group of home.stack) {
        StackGroupSchema.parse(group);
      }

      // Structural & security invariants preserved from canonical EN (with localized Arabic name on ar)
      if (locale === 'ar') {
        expect(home.profile.brandName).toBe('بندر عبدالرب');
        expect(home.profile.legalName).toBe('بندر قائد احمد عبدالرب');
      } else {
        expect(home.profile.brandName).toBe('Bandar Abdulrab');
        expect(home.profile.legalName).toBe('Bandar Qaid Ahmed Abdulrab');
      }
      expect(home.profile.contactCipher).toEqual(canonicalDossier.profile.contactCipher);
      expect(home.profile.resumePdfPath).toBe('/docs/Bandar_Abdulrab_Resume.pdf');
      expect(home.profile.cvPdfPath).toBe('/docs/Bandar_Abdulrab_CV.pdf');
      expect(home.profile.portraitWidth).toBe(canonicalDossier.profile.portraitWidth);
      expect(home.profile.portraitHeight).toBe(canonicalDossier.profile.portraitHeight);

      expect(
        home.labs.map((l) => ({
          id: l.id,
          t: l.cardThumbSrc,
          tw: l.cardThumbWidth,
          th: l.cardThumbHeight,
        })),
      ).toEqual(
        [...canonicalDossier.labs]
          .sort((a, b) => a.order - b.order)
          .map((l) => ({
            id: l.id,
            t: l.cardThumbSrc,
            tw: l.cardThumbWidth,
            th: l.cardThumbHeight,
          })),
      );

      if (locale !== 'en') {
        expect(home.profile.locale).toBe(locale);
      }

      for (const canonicalProject of canonicalProjects) {
        const resolvedSingle = resolveLocalizedProject(canonicalProject, locale);
        const resolvedFromList = home.projects.find((p) => p.slug === canonicalProject.slug);
        expect(resolvedFromList).toEqual(resolvedSingle);

        expect(resolvedSingle.slug).toBe(canonicalProject.slug);
        expect(resolvedSingle.category).toBe(canonicalProject.category);
        expect(resolvedSingle.stack).toEqual(canonicalProject.stack);
        expect(resolvedSingle.ogImagePath).toBe(canonicalProject.ogImagePath);
        expect(resolvedSingle.architecturePoints).toHaveLength(
          canonicalProject.architecturePoints.length,
        );
        expect(resolvedSingle.honestyNotes).toHaveLength(canonicalProject.honestyNotes.length);
        expect(resolvedSingle.metrics).toHaveLength(canonicalProject.metrics.length);
        expect(
          resolvedSingle.visuals.map((v) => ({
            s: v.src,
            w: v.width,
            h: v.height,
            ts: v.cardThumbSrc,
            tw: v.cardThumbWidth,
            th: v.cardThumbHeight,
          })),
        ).toEqual(
          canonicalProject.visuals.map((v) => ({
            s: v.src,
            w: v.width,
            h: v.height,
            ts: v.cardThumbSrc,
            tw: v.cardThumbWidth,
            th: v.cardThumbHeight,
          })),
        );
        expect(resolvedSingle.links.map((l) => ({ h: l.href, k: l.kind }))).toEqual(
          canonicalProject.links.map((l) => ({ h: l.href, k: l.kind })),
        );
      }

      // Guardrails & Slinga honesty across every locale
      const serialized = JSON.stringify(home);
      expect(containsRawEmail(serialized)).toBe(false);
      expect(scanTextForGuardrailViolations(serialized, `merged-home-${locale}`)).toEqual([]);

      const slinga = home.projects.find((p) => p.slug === 'slinga-flood-ews');
      expect(slinga).toBeDefined();
      if (slinga) {
        expect(validateSlingaManuscriptHonesty(slinga, locale)).toEqual([]);
      }
    }
  });

  it('proves narrative fields are genuinely translated (non-verbatim EN in id & ar, Arabic Unicode in ar)', async () => {
    const { dossier: canonicalDossier, projects: canonicalProjects } =
      await loadCanonicalFixtures();

    const enHome = resolveLocalizedHomeData(canonicalDossier, canonicalProjects, 'en');

    for (const locale of NON_DEFAULT_LOCALES) {
      const locHome = resolveLocalizedHomeData(canonicalDossier, canonicalProjects, locale);

      const narrativePairs: Array<{
        readonly field: string;
        readonly en: string;
        readonly loc: string;
      }> = [
        {
          field: 'profile.positioning',
          en: enHome.profile.positioning,
          loc: locHome.profile.positioning,
        },
        { field: 'profile.tagline', en: enHome.profile.tagline, loc: locHome.profile.tagline },
        {
          field: 'profile.careerGoalNear',
          en: enHome.profile.careerGoalNear,
          loc: locHome.profile.careerGoalNear,
        },
        {
          field: 'profile.careerGoalPostGrad',
          en: enHome.profile.careerGoalPostGrad,
          loc: locHome.profile.careerGoalPostGrad,
        },
        {
          field: 'profile.portraitAlt',
          en: enHome.profile.portraitAlt,
          loc: locHome.profile.portraitAlt,
        },
      ];

      for (const enLab of enHome.labs) {
        const locLab = locHome.labs.find((l) => l.id === enLab.id);
        expect(locLab).toBeDefined();
        if (locLab) {
          narrativePairs.push({
            field: `labs.${enLab.id}.summary`,
            en: enLab.summary,
            loc: locLab.summary,
          });
          if (enLab.thumbnailAlt !== undefined && locLab.thumbnailAlt !== undefined) {
            narrativePairs.push({
              field: `labs.${enLab.id}.thumbnailAlt`,
              en: enLab.thumbnailAlt,
              loc: locLab.thumbnailAlt,
            });
          }
        }
      }

      for (const enMilestone of enHome.milestones) {
        const locMilestone = locHome.milestones.find((m) => m.id === enMilestone.id);
        expect(locMilestone).toBeDefined();
        if (locMilestone) {
          narrativePairs.push({
            field: `milestones.${enMilestone.id}.title`,
            en: enMilestone.title,
            loc: locMilestone.title,
          });
          narrativePairs.push({
            field: `milestones.${enMilestone.id}.summary`,
            en: enMilestone.summary,
            loc: locMilestone.summary,
          });
        }
      }

      for (const enProject of enHome.projects) {
        const locProject = locHome.projects.find((p) => p.slug === enProject.slug);
        expect(locProject).toBeDefined();
        if (locProject) {
          narrativePairs.push(
            { field: `${enProject.slug}.title`, en: enProject.title, loc: locProject.title },
            { field: `${enProject.slug}.tagline`, en: enProject.tagline, loc: locProject.tagline },
            { field: `${enProject.slug}.role`, en: enProject.role, loc: locProject.role },
            { field: `${enProject.slug}.problem`, en: enProject.problem, loc: locProject.problem },
          );
          enProject.architecturePoints.forEach((pt, idx) => {
            narrativePairs.push({
              field: `${enProject.slug}.architecturePoints[${idx}]`,
              en: pt,
              loc: locProject.architecturePoints[idx] ?? '',
            });
          });
          enProject.honestyNotes.forEach((note, idx) => {
            narrativePairs.push({
              field: `${enProject.slug}.honestyNotes[${idx}]`,
              en: note,
              loc: locProject.honestyNotes[idx] ?? '',
            });
          });
          enProject.visuals.forEach((visual, idx) => {
            narrativePairs.push(
              {
                field: `${enProject.slug}.visuals[${idx}].alt`,
                en: visual.alt,
                loc: locProject.visuals[idx]?.alt ?? '',
              },
              {
                field: `${enProject.slug}.visuals[${idx}].caption`,
                en: visual.caption,
                loc: locProject.visuals[idx]?.caption ?? '',
              },
            );
          });
        }
      }

      for (const pair of narrativePairs) {
        expect(pair.loc.trim(), `[${locale}] ${pair.field} must differ from canonical EN`).not.toBe(
          pair.en.trim(),
        );

        if (locale === 'ar') {
          expect(
            ARABIC_CHAR_REGEX.test(pair.loc),
            `[ar] ${pair.field} must contain Arabic Unicode characters`,
          ).toBe(true);
        }
      }
    }
  });

  it('enforces (EN) labels across all 5 Resume & CV PDF UI placements in id and ar (incl. CommandPalette)', async () => {
    const { dossier: canonicalDossier, projects: canonicalProjects } =
      await loadCanonicalFixtures();

    for (const locale of NON_DEFAULT_LOCALES) {
      const copy = getUiCopy(locale);
      // 1) Header (nav.resume), 2-4) Hero / BotSafeContact / Footer (hero.secondaryCta, hero.cvCta)
      expect(copy.nav.resume).toContain('(EN)');
      expect(copy.hero.secondaryCta).toContain('(EN)');
      expect(copy.hero.cvCta).toContain('(EN)');

      // 5) CommandPalette download commands
      const localized = resolveLocalizedHomeData(canonicalDossier, canonicalProjects, locale);
      const commands = buildCommandIndex({
        projects: localized.projects,
        profile: localized.profile,
        copy,
      });
      const docCommands = commands.filter((cmd) => cmd.group === 'Documents');
      expect(docCommands).toHaveLength(2);
      for (const cmd of docCommands) {
        expect(cmd.label, `[${locale}] CommandPalette doc ${cmd.id} must include (EN)`).toContain(
          '(EN)',
        );
      }
    }
  });

  it('delegates localized case-study profile merging to resolveLocalizedProfile without manual field duplication', async () => {
    for (const pageRel of [
      'src/pages/id/projects/[slug].astro',
      'src/pages/ar/projects/[slug].astro',
    ]) {
      const source = await readFile(path.join(ROOT, pageRel), 'utf8');
      expect(source, `${pageRel} must call resolveLocalizedProfile`).toContain(
        'resolveLocalizedProfile',
      );
      expect(source, `${pageRel} must not hand-merge profileOverlay fields`).not.toContain(
        'profileOverlay.positioning',
      );
    }
  });

  it('isolates bidi-sensitive math/operators/ranges with balanced UAX #9 LRI..PDI isolates in all Arabic content', async () => {
    const LRI = '\u2066';
    const PDI = '\u2069';

    const stripIsolatedSpans = (text: string): string =>
      text.replace(/\u2066[^\u2066\u2069]*\u2069/g, '');

    const checkArabicBidiString = (text: string, source: string): void => {
      // Every LRI must be balanced and non-nested with a matching PDI
      let depth = 0;
      for (const ch of text) {
        if (ch === LRI) depth += 1;
        if (ch === PDI) depth -= 1;
        expect(depth, `${source}: nested or negative LRI/PDI depth`).toBeGreaterThanOrEqual(0);
        expect(depth, `${source}: nested LRI inside LRI`).toBeLessThanOrEqual(1);
      }
      expect(depth, `${source}: unclosed LRI isolate`).toBe(0);

      if (!ARABIC_CHAR_REGEX.test(text)) {
        return;
      }

      const outsideIsolates = stripIsolatedSpans(text);
      expect(outsideIsolates, `${source}: unisolated >= or <= inequality in RTL`).not.toMatch(
        /(?:>=|<=|≥|≤)\s*\d/,
      );
      expect(outsideIsolates, `${source}: unisolated >N or <N inequality in RTL`).not.toMatch(
        /[><]\s*\d/,
      );
      expect(outsideIsolates, `${source}: unisolated ± uncertainty bound in RTL`).not.toMatch(
        /\d(?:\.\d+)?%?\s*±\s*\d/,
      );
      expect(outsideIsolates, `${source}: unisolated negative percentage in RTL`).not.toMatch(
        /-\d+(?:\.\d+)?%/,
      );
      expect(
        outsideIsolates,
        `${source}: unisolated signed or approximate number in RTL`,
      ).not.toMatch(/(?:~|\+)\d+(?:\.\d+)?/);
      expect(outsideIsolates, `${source}: unisolated numeric range in RTL`).not.toMatch(
        /\d+(?:\.\d+)?\s*–\s*\d+(?:\.\d+)?/,
      );
      expect(outsideIsolates, `${source}: unisolated rightward ASCII -> in RTL`).not.toContain(
        '->',
      );
      expect(outsideIsolates, `${source}: unisolated digit-hyphen-Latin token in RTL`).not.toMatch(
        /(?:^|[\s(])\d+-[A-Za-z]/,
      );
    };

    const walkStrings = (value: unknown, sourcePath: string): void => {
      if (typeof value === 'string') {
        checkArabicBidiString(value, sourcePath);
      } else if (Array.isArray(value)) {
        for (let idx = 0; idx < value.length; idx += 1) {
          walkStrings(value[idx], `${sourcePath}[${idx}]`);
        }
      } else if (value && typeof value === 'object') {
        for (const [key, nested] of Object.entries(value)) {
          walkStrings(nested, `${sourcePath}.${key}`);
        }
      }
    };

    const arDir = path.join(ROOT, 'src/content/i18n/ar');
    const arFiles = (await listFilesRecursive(arDir)).sort();
    for (const filePath of arFiles) {
      const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
      const parsed = JSON.parse(await readFile(filePath, 'utf8')) as unknown;
      walkStrings(parsed, rel);
    }

    const arCopy = getUiCopy('ar');
    expect(arCopy.categories['Cloud & DevOps']).toContain('\u2066DevOps\u2069');
  });
});

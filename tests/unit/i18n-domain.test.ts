import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';
import { scanTextForGuardrailViolations } from '../../src/domain/content-guardrails.js';
import { arCopy } from '../../src/domain/i18n/ar.js';
import { enCopy } from '../../src/domain/i18n/en.js';
import { idCopy } from '../../src/domain/i18n/id.js';
import { getUiCopy, isPureLtrToken, UI_COPY_BY_LOCALE } from '../../src/domain/i18n/index.js';
import {
  type DossierBundle,
  type DossierOverlay,
  DossierOverlaySchema,
  mergeLocalizedDossier,
  mergeLocalizedProfile,
  mergeLocalizedProject,
  type ProjectOverlay,
  ProjectOverlaySchema,
} from '../../src/domain/i18n/localize.js';
import { ALL_CATEGORY } from '../../src/domain/project-filter.js';
import { PROJECT_CATEGORIES, SUPPORTED_LOCALES } from '../../src/domain/route-contract.js';
import {
  BenchmarkRowSchema,
  CommandActionTypeSchema,
  CommandGroupSchema,
  CredentialSchema,
  EducationSchema,
  type FlagshipProject,
  FlagshipProjectSchema,
  LanguageSchema,
  MilestoneSchema,
  ProfileSchema,
  ProjectLinkKindSchema,
  ProjectVisualKindSchema,
  ReadingInfluenceSchema,
  StackGroupSchema,
  SupportingLabSchema,
} from '../../src/domain/schemas.js';

const ROOT = process.cwd();
const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;

async function readJson<T>(relPath: string): Promise<T> {
  return JSON.parse(await readFile(path.join(ROOT, relPath), 'utf8')) as T;
}

async function loadCanonicalDossier(): Promise<DossierBundle> {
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
  ]);

  return {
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
}

async function loadCanonicalProject(slug: string): Promise<FlagshipProject> {
  const raw = await readJson<unknown>(`src/content/projects/${slug}.json`);
  return FlagshipProjectSchema.parse(raw);
}

function buildValidDossierOverlay(canonical: DossierBundle, locale: 'id' | 'ar'): DossierOverlay {
  const tag = locale === 'id' ? '[ID]' : '[AR]';
  return {
    locale,
    profile: {
      positioning: `${tag} ${canonical.profile.positioning}`,
      tagline: `${tag} ${canonical.profile.tagline}`,
      locationCurrent: `${tag} ${canonical.profile.locationCurrent}`,
      locationHome: `${tag} ${canonical.profile.locationHome}`,
      careerGoalNear: `${tag} ${canonical.profile.careerGoalNear}`,
      careerGoalPostGrad: `${tag} ${canonical.profile.careerGoalPostGrad}`,
      portraitAlt: `${tag} ${canonical.profile.portraitAlt}`,
    },
    labs: Object.fromEntries(
      canonical.labs.map((lab) => [
        lab.id,
        {
          title: `${tag} ${lab.title}`,
          summary: `${tag} ${lab.summary}`,
          ...(lab.thumbnailAlt !== undefined ? { thumbnailAlt: `${tag} ${lab.thumbnailAlt}` } : {}),
        },
      ]),
    ),
    benchmarks: Object.fromEntries(
      canonical.benchmarks.map((row) => [
        row.id,
        {
          systemName: `${tag} ${row.systemName}`,
          domain: `${tag} ${row.domain}`,
          target: `${tag} ${row.target}`,
          verifiedResult: `${tag} ${row.verifiedResult}`,
        },
      ]),
    ),
    credentials: Object.fromEntries(
      canonical.credentials.map((cred) => [
        cred.id,
        {
          title: `${tag} ${cred.title}`,
          scoreOrGrade: `${tag} ${cred.scoreOrGrade}`,
          issuer: `${tag} ${cred.issuer}`,
          date: `${tag} ${cred.date}`,
          ...(cred.detail !== undefined ? { detail: `${tag} ${cred.detail}` } : {}),
        },
      ]),
    ),
    education: Object.fromEntries(
      canonical.education.map((edu) => [
        edu.id,
        {
          institution: `${tag} ${edu.institution}`,
          location: `${tag} ${edu.location}`,
          period: `${tag} ${edu.period}`,
          credential: `${tag} ${edu.credential}`,
          highlight: `${tag} ${edu.highlight}`,
          ...(edu.details !== undefined ? { details: `${tag} ${edu.details}` } : {}),
        },
      ]),
    ),
    languages: Object.fromEntries(
      canonical.languages.map((lang) => [
        lang.id,
        {
          name: `${tag} ${lang.name}`,
          proficiency: `${tag} ${lang.proficiency}`,
          detail: `${tag} ${lang.detail}`,
        },
      ]),
    ),
    reading: Object.fromEntries(
      canonical.reading.map((entry) => [
        entry.id,
        {
          title: `${tag} ${entry.title}`,
          authorOrRole: `${tag} ${entry.authorOrRole}`,
        },
      ]),
    ),
    milestones: Object.fromEntries(
      canonical.milestones.map((m) => [
        m.id,
        {
          period: `${tag} ${m.period}`,
          location: `${tag} ${m.location}`,
          title: `${tag} ${m.title}`,
          summary: `${tag} ${m.summary}`,
        },
      ]),
    ),
    stack: Object.fromEntries(
      canonical.stack.map((group) => [
        group.id,
        {
          category: `${tag} ${group.category}`,
        },
      ]),
    ),
  };
}

function buildValidProjectOverlay(canonical: FlagshipProject, locale: 'id' | 'ar'): ProjectOverlay {
  const tag = locale === 'id' ? '[ID]' : '[AR]';
  return {
    slug: canonical.slug,
    locale,
    title: `${tag} ${canonical.title}`,
    shortTitle: `${tag} ${canonical.shortTitle}`,
    tagline: `${tag} ${canonical.tagline}`,
    yearRange: `${tag} ${canonical.yearRange}`,
    role: `${tag} ${canonical.role}`,
    problem: `${tag} ${canonical.problem}`,
    architecturePoints: canonical.architecturePoints.map((pt) => `${tag} ${pt}`),
    honestyNotes: canonical.honestyNotes.map((note) => `${tag} ${note}`),
    metrics: canonical.metrics.map((metric) => ({
      label: `${tag} ${metric.label}`,
      value: `${tag} ${metric.value}`,
      ...(metric.context !== undefined ? { context: `${tag} ${metric.context}` } : {}),
    })),
    visuals: canonical.visuals.map((visual) => ({
      alt: `${tag} ${visual.alt}`,
      caption: `${tag} ${visual.caption}`,
    })),
    links: canonical.links.map((link) => ({
      label: `${tag} ${link.label}`,
    })),
  };
}

describe('i18n UI copy dictionaries (en / id / ar)', () => {
  it('registers all 3 locales with expected dir, arrows, SEO metadata, count formats, and full enum coverage', () => {
    expect(Object.keys(UI_COPY_BY_LOCALE).sort()).toEqual(['ar', 'en', 'id']);
    expect(getUiCopy('en')).toBe(enCopy);
    expect(getUiCopy('id')).toBe(idCopy);
    expect(getUiCopy('ar')).toBe(arCopy);

    expect(enCopy.dir).toBe('ltr');
    expect(idCopy.dir).toBe('ltr');
    expect(arCopy.dir).toBe('rtl');

    expect(enCopy.arrows).toEqual({ forward: '→', back: '←', external: '↗' });
    expect(idCopy.arrows).toEqual({ forward: '→', back: '←', external: '↗' });
    expect(arCopy.arrows).toEqual({ forward: '←', back: '→', external: '↖' });

    expect(enCopy.seo.ogLocale).toBe('en_US');
    expect(idCopy.seo.ogLocale).toBe('id_ID');
    expect(arCopy.seo.ogLocale).toBe('ar_SA');

    expect(enCopy.filter.countFormat).toBe('prefix-unit');
    expect(idCopy.filter.countFormat).toBe('prefix-unit');
    expect(arCopy.filter.countFormat).toBe('label-first');
    expect(arCopy.commandPalette.countFormat).toBe('label-first');

    for (const locale of SUPPORTED_LOCALES) {
      const copy = getUiCopy(locale);

      for (const cat of [ALL_CATEGORY, ...PROJECT_CATEGORIES]) {
        expect(copy.categories[cat].trim().length, `${locale} category ${cat}`).toBeGreaterThan(0);
      }
      for (const kind of ProjectVisualKindSchema.options) {
        expect(copy.caseStudy.visualKinds[kind].trim().length).toBeGreaterThan(0);
      }
      for (const kind of ProjectLinkKindSchema.options) {
        expect(copy.caseStudy.linkKinds[kind].trim().length).toBeGreaterThan(0);
      }
      for (const group of CommandGroupSchema.options) {
        expect(copy.commandPalette.groupLabels[group].trim().length).toBeGreaterThan(0);
        expect(copy.commandPalette.commands.groupKeywords[group].length).toBeGreaterThan(0);
      }
      for (const action of CommandActionTypeSchema.options) {
        expect(copy.commandPalette.actionHints[action].trim().length).toBeGreaterThan(0);
      }
      for (const targetLocale of SUPPORTED_LOCALES) {
        expect(copy.languageSwitcher.shortLabels[targetLocale].trim().length).toBeGreaterThan(0);
        expect(copy.languageSwitcher.nativeNames[targetLocale].trim().length).toBeGreaterThan(0);
        expect(
          copy.commandPalette.commands.switchLocaleLabel[targetLocale].trim().length,
        ).toBeGreaterThan(0);
        expect(
          copy.commandPalette.commands.switchLocaleSubtitle[targetLocale].trim().length,
        ).toBeGreaterThan(0);
      }

      // Dead WCAG-removed keys must never linger in UiCopy
      expect('switchTo' in copy.languageSwitcher).toBe(false);
      expect('closeLabel' in copy.lightbox).toBe(false);

      const serialized = JSON.stringify(copy);
      expect(containsRawEmail(serialized)).toBe(false);
      expect(scanTextForGuardrailViolations(serialized, `ui-copy-${locale}`)).toEqual([]);
    }

    // Arabic UI chrome must contain real Arabic script
    expect(ARABIC_CHAR_REGEX.test(arCopy.hero.eyebrow)).toBe(true);
    expect(ARABIC_CHAR_REGEX.test(arCopy.sections.systems.title)).toBe(true);
    expect(ARABIC_CHAR_REGEX.test(arCopy.commandPalette.emptyHeading)).toBe(true);
    expect(ARABIC_CHAR_REGEX.test(arCopy.contact.copiedToast)).toBe(true);
  });

  it('labels all Resume and CV PDF UI placements with (EN) in Indonesian and Arabic', () => {
    for (const copy of [idCopy, arCopy]) {
      // nav.resume powers Header; hero.secondaryCta & hero.cvCta power Hero, Contact, Footer, CommandPalette
      expect(copy.nav.resume).toContain('(EN)');
      expect(copy.hero.secondaryCta).toContain('(EN)');
      expect(copy.hero.cvCta).toContain('(EN)');
    }
  });

  it('classifies pure LTR technical tokens via shared isPureLtrToken helper', () => {
    expect(isPureLtrToken('3.78/4')).toBe(true);
    expect(isPureLtrToken('SSL Labs A+')).toBe(true);
    expect(isPureLtrToken('2019 – 2022')).toBe(true);
    expect(isPureLtrToken('1.38 ± 0.60 سم')).toBe(false);
    expect(isPureLtrToken('2026 (سبتمبر – نوفمبر 2026)')).toBe(false);
  });
});

describe('i18n overlay schemas & pure mergers (localize.ts)', () => {
  it('merges valid dossier overlays while preserving all structural & security invariants', async () => {
    const canonical = await loadCanonicalDossier();

    for (const locale of ['id', 'ar'] as const) {
      const overlay = DossierOverlaySchema.parse(buildValidDossierOverlay(canonical, locale));
      const merged = mergeLocalizedDossier(canonical, overlay);
      const mergedProfileOnly = mergeLocalizedProfile(canonical.profile, overlay.profile, locale);

      expect(mergedProfileOnly).toEqual(merged.profile);
      expect(merged.profile.locale).toBe(locale);
      expect(merged.profile.brandName).toBe(canonical.profile.brandName);
      expect(merged.profile.legalName).toBe(canonical.profile.legalName);
      expect(merged.profile.contactCipher).toEqual(canonical.profile.contactCipher);
      expect(merged.profile.resumePdfPath).toBe(canonical.profile.resumePdfPath);
      expect(merged.profile.cvPdfPath).toBe(canonical.profile.cvPdfPath);
      expect(merged.profile.portraitWidth).toBe(canonical.profile.portraitWidth);
      expect(merged.profile.portraitHeight).toBe(canonical.profile.portraitHeight);
      expect(merged.profile.positioning).toBe(overlay.profile.positioning);

      // Re-validate merged records against canonical Zod 4 strict schemas
      ProfileSchema.parse(merged.profile);
      for (const lab of merged.labs) {
        SupportingLabSchema.parse(lab);
        expect(lab.locale).toBe(locale);
      }
      for (const row of merged.benchmarks) {
        BenchmarkRowSchema.parse(row);
      }
      for (const cred of merged.credentials) {
        CredentialSchema.parse(cred);
      }
      for (const edu of merged.education) {
        EducationSchema.parse(edu);
      }
      for (const lang of merged.languages) {
        LanguageSchema.parse(lang);
      }
      for (const item of merged.reading) {
        ReadingInfluenceSchema.parse(item);
      }
      for (const milestone of merged.milestones) {
        MilestoneSchema.parse(milestone);
      }
      for (const group of merged.stack) {
        StackGroupSchema.parse(group);
      }
    }
  });

  it('rejects dossier overlays with missing keys, extra keys, or optional-field presence mismatch', async () => {
    const canonical = await loadCanonicalDossier();

    // Missing key in labs
    const missingLabOverlay = buildValidDossierOverlay(canonical, 'id');
    const firstLabId = canonical.labs[0]?.id ?? '';
    const { [firstLabId]: _removed, ...restLabs } = missingLabOverlay.labs;
    expect(() =>
      mergeLocalizedDossier(canonical, { ...missingLabOverlay, labs: restLabs }),
    ).toThrow(/labs/i);

    // Extra unknown key in stack
    const extraStackOverlay = buildValidDossierOverlay(canonical, 'id');
    expect(() =>
      mergeLocalizedDossier(canonical, {
        ...extraStackOverlay,
        stack: { ...extraStackOverlay.stack, 'ghost-stack': { category: 'Ghost' } },
      }),
    ).toThrow(/stack/i);

    // Optional field omitted when present on canonical (lab with thumbnailAlt)
    const labWithThumb = canonical.labs.find((l) => l.thumbnailAlt !== undefined);
    expect(labWithThumb).toBeDefined();
    if (labWithThumb) {
      const overlay = buildValidDossierOverlay(canonical, 'id');
      const existing = overlay.labs[labWithThumb.id];
      expect(existing).toBeDefined();
      if (existing) {
        expect(() =>
          mergeLocalizedDossier(canonical, {
            ...overlay,
            labs: {
              ...overlay.labs,
              [labWithThumb.id]: { title: existing.title, summary: existing.summary },
            },
          }),
        ).toThrow(/thumbnailAlt/i);
      }
    }

    // Optional field supplied when absent on canonical (lab without thumbnailAlt)
    const labWithoutThumb = canonical.labs.find((l) => l.thumbnailAlt === undefined);
    expect(labWithoutThumb).toBeDefined();
    if (labWithoutThumb) {
      const overlay = buildValidDossierOverlay(canonical, 'id');
      const existing = overlay.labs[labWithoutThumb.id];
      expect(existing).toBeDefined();
      if (existing) {
        expect(() =>
          mergeLocalizedDossier(canonical, {
            ...overlay,
            labs: {
              ...overlay.labs,
              [labWithoutThumb.id]: {
                title: existing.title,
                summary: existing.summary,
                thumbnailAlt: 'Unexpected alt',
              },
            },
          }),
        ).toThrow(/thumbnailAlt/i);
      }
    }

    // Optional credential.detail mismatch
    const credWithoutDetail = canonical.credentials.find((c) => c.detail === undefined);
    if (credWithoutDetail) {
      const overlay = buildValidDossierOverlay(canonical, 'ar');
      const existing = overlay.credentials[credWithoutDetail.id];
      if (existing) {
        expect(() =>
          mergeLocalizedDossier(canonical, {
            ...overlay,
            credentials: {
              ...overlay.credentials,
              [credWithoutDetail.id]: { ...existing, detail: 'Unexpected detail' },
            },
          }),
        ).toThrow(/detail/i);
      }
    }

    // Schema rejects locale: 'en' and extra unknown fields
    expect(
      DossierOverlaySchema.safeParse({ ...buildValidDossierOverlay(canonical, 'id'), locale: 'en' })
        .success,
    ).toBe(false);
    expect(
      DossierOverlaySchema.safeParse({
        ...buildValidDossierOverlay(canonical, 'id'),
        extraField: true,
      }).success,
    ).toBe(false);
  });

  it('merges valid project overlays (including 0-honestyNotes projects) and enforces strict array & optional parity', async () => {
    const projectFiles = (await readdir(path.join(ROOT, 'src/content/projects')))
      .filter((f) => f.endsWith('.json'))
      .sort();
    expect(projectFiles).toHaveLength(6);

    for (const file of projectFiles) {
      const slug = file.replace(/\.json$/, '');
      const canonical = await loadCanonicalProject(slug);
      const overlay = ProjectOverlaySchema.parse(buildValidProjectOverlay(canonical, 'ar'));
      const merged = mergeLocalizedProject(canonical, overlay);

      FlagshipProjectSchema.parse(merged);
      expect(merged.locale).toBe('ar');
      expect(merged.slug).toBe(canonical.slug);
      expect(merged.category).toBe(canonical.category);
      expect(merged.stack).toEqual(canonical.stack);
      expect(merged.ogImagePath).toBe(canonical.ogImagePath);
      expect(merged.honestyNotes).toHaveLength(canonical.honestyNotes.length);
      expect(
        merged.visuals.map((v) => ({ src: v.src, w: v.width, h: v.height, k: v.kind })),
      ).toEqual(canonical.visuals.map((v) => ({ src: v.src, w: v.width, h: v.height, k: v.kind })));
      expect(merged.links.map((l) => ({ href: l.href, kind: l.kind }))).toEqual(
        canonical.links.map((l) => ({ href: l.href, kind: l.kind })),
      );
    }

    const slinga = await loadCanonicalProject('slinga-flood-ews');
    const slingaOverlay = buildValidProjectOverlay(slinga, 'id');

    // Slug mismatch
    expect(() => mergeLocalizedProject(slinga, { ...slingaOverlay, slug: 'mediaverse' })).toThrow(
      /slug/i,
    );

    // architecturePoints length mismatch
    expect(() =>
      mergeLocalizedProject(slinga, {
        ...slingaOverlay,
        architecturePoints: slingaOverlay.architecturePoints.slice(0, 1),
      }),
    ).toThrow(/architecturePoints/i);

    // honestyNotes length mismatch (non-empty canonical vs empty overlay)
    expect(() => mergeLocalizedProject(slinga, { ...slingaOverlay, honestyNotes: [] })).toThrow(
      /honestyNotes/i,
    );

    // honestyNotes length mismatch (empty canonical vs non-empty overlay)
    const k24 = await loadCanonicalProject('k24klik-flutter-redesign');
    expect(k24.honestyNotes).toEqual([]);
    const k24Overlay = buildValidProjectOverlay(k24, 'id');
    expect(() =>
      mergeLocalizedProject(k24, { ...k24Overlay, honestyNotes: ['Unexpected note'] }),
    ).toThrow(/honestyNotes/i);

    // metrics length mismatch
    expect(() =>
      mergeLocalizedProject(slinga, {
        ...slingaOverlay,
        metrics: slingaOverlay.metrics.slice(0, 1),
      }),
    ).toThrow(/metrics/i);

    // visuals length mismatch
    expect(() =>
      mergeLocalizedProject(slinga, {
        ...slingaOverlay,
        visuals: slingaOverlay.visuals.slice(0, 1),
      }),
    ).toThrow(/visuals/i);

    // links length mismatch
    expect(() =>
      mergeLocalizedProject(slinga, { ...slingaOverlay, links: slingaOverlay.links.slice(0, 1) }),
    ).toThrow(/links/i);

    // metric.context presence mismatch (omitting context when canonical has it)
    const metricWithoutContext = slingaOverlay.metrics.map((m, idx) =>
      idx === 0 ? { label: m.label, value: m.value } : m,
    );
    expect(() =>
      mergeLocalizedProject(slinga, { ...slingaOverlay, metrics: metricWithoutContext }),
    ).toThrow(/context/i);
  });
});

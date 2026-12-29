import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  scanTextForGuardrailViolations,
  validateSlingaManuscriptHonesty,
} from '../../src/domain/content-guardrails.js';
import { enCopy } from '../../src/domain/i18n/en.js';
import {
  CANONICAL_ORIGIN,
  FLAGSHIP_SLUGS,
  PROJECT_CATEGORIES,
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

const ROOT = process.cwd();

async function readJsonFile<T>(relativePath: string): Promise<T> {
  const raw = await readFile(path.join(ROOT, relativePath), 'utf8');
  return JSON.parse(raw) as T;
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

describe('content collections & guardrail contracts', () => {
  it('validates all 6 flagship project JSON files under Zod 4 strict schemas', async () => {
    const projectsDir = path.join(ROOT, 'src/content/projects');
    const files = (await readdir(projectsDir)).filter((f) => f.endsWith('.json')).sort();
    expect(files).toHaveLength(6);

    const parsedProjects: FlagshipProject[] = [];
    for (const fileName of files) {
      const raw = await readJsonFile<unknown>(`src/content/projects/${fileName}`);
      const project = FlagshipProjectSchema.parse(raw);
      expect(`${project.slug}.json`).toBe(fileName);
      expect(project.ogImagePath).toBe(`/og/${project.slug}.png`);
      parsedProjects.push(project);
    }

    const sorted = [...parsedProjects].sort((a, b) => a.order - b.order);
    expect(sorted.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(sorted.map((p) => p.slug)).toEqual([...FLAGSHIP_SLUGS]);
    expect(new Set(sorted.map((p) => p.category))).toEqual(new Set(PROJECT_CATEGORIES));

    // Verify Slinga Flood EWS manuscript honesty & external PDF link
    const slinga = sorted.find((p) => p.slug === 'slinga-flood-ews');
    expect(slinga).toBeDefined();
    if (slinga) {
      expect(validateSlingaManuscriptHonesty(slinga)).toEqual([]);
      const manuscriptLink = slinga.links.find((l) => l.kind === 'manuscript');
      expect(manuscriptLink?.href).toBe(
        'https://github.com/BandarAbdulrab/slinga-flood-ews/blob/main/docs/Artikel_Slinga_Flood_EWS_Final_v2.pdf',
      );
    }

    // Verify Kedai Paradise has no live link and K24Klik retains its persistent live link
    const kedai = sorted.find((p) => p.slug === 'kedai-paradise-pos');
    expect(kedai?.links.some((l) => l.kind === 'live')).toBe(false);

    const k24 = sorted.find((p) => p.slug === 'k24klik-flutter-redesign');
    expect(k24?.links.find((l) => l.kind === 'live')?.href).toBe(
      'https://k24-klik-redesign.web.app',
    );
  });

  it('validates profile, 5 labs, 5 benchmarks, credentials, education, languages, reading, milestones & stack', async () => {
    const profileEntries = await readJsonFile<unknown[]>('src/content/profile.json');
    expect(profileEntries).toHaveLength(1);
    const profile = ProfileSchema.parse(profileEntries[0]);
    expect(profile.id).toBe('bandar-abdulrab');
    expect(profile.canonicalOrigin).toBe(CANONICAL_ORIGIN);
    expect(profile.resumePdfPath).toBe('/docs/Bandar_Abdulrab_Resume.pdf');
    expect(profile.cvPdfPath).toBe('/docs/Bandar_Abdulrab_CV.pdf');

    const labs = (await readJsonFile<unknown[]>('src/content/labs.json')).map((item) =>
      SupportingLabSchema.parse(item),
    );
    expect(labs).toHaveLength(5);
    expect(labs.some((l) => l.liveUrl?.includes('praktikum10.html'))).toBe(true);

    const benchmarks = (await readJsonFile<unknown[]>('src/content/benchmarks.json')).map((item) =>
      BenchmarkRowSchema.parse(item),
    );
    expect(benchmarks).toHaveLength(5);
    expect(benchmarks.filter((b) => b.projectSlug !== null)).toHaveLength(4);
    expect(benchmarks.filter((b) => b.projectSlug === null)).toHaveLength(1);

    const credentials = (await readJsonFile<unknown[]>('src/content/credentials.json')).map(
      (item) => CredentialSchema.parse(item),
    );
    expect(credentials).toHaveLength(3);
    expect(credentials.some((c) => c.verifyUrl === 'https://cert.efset.org/EsorPu')).toBe(true);

    const education = (await readJsonFile<unknown[]>('src/content/education.json')).map((item) =>
      EducationSchema.parse(item),
    );
    expect(education).toHaveLength(2);

    const languages = (await readJsonFile<unknown[]>('src/content/languages.json')).map((item) =>
      LanguageSchema.parse(item),
    );
    expect(languages).toHaveLength(3);

    const reading = (await readJsonFile<unknown[]>('src/content/reading.json')).map((item) =>
      ReadingInfluenceSchema.parse(item),
    );
    expect(reading).toHaveLength(3);
    expect(reading.filter((r) => r.kind === 'book')).toHaveLength(2);
    expect(reading.filter((r) => r.kind === 'mentor')).toHaveLength(1);

    const milestones = (await readJsonFile<unknown[]>('src/content/milestones.json')).map((item) =>
      MilestoneSchema.parse(item),
    );
    expect(milestones).toHaveLength(3);

    const stack = (await readJsonFile<unknown[]>('src/content/stack.json')).map((item) =>
      StackGroupSchema.parse(item),
    );
    expect(stack).toHaveLength(4);
  });

  it('rejects malformed or drifted records via Zod 4 strict schemas', async () => {
    const validKedai = await readJsonFile<Record<string, unknown>>(
      'src/content/projects/kedai-paradise-pos.json',
    );

    // Extra unknown field rejected (.strict())
    expect(FlagshipProjectSchema.safeParse({ ...validKedai, unexpectedField: true }).success).toBe(
      false,
    );

    // Mismatched ogImagePath rejected
    expect(
      FlagshipProjectSchema.safeParse({ ...validKedai, ogImagePath: '/og/wrong.png' }).success,
    ).toBe(false);

    // Non-canonical slug rejected
    expect(FlagshipProjectSchema.safeParse({ ...validKedai, slug: 'not-a-slug' }).success).toBe(
      false,
    );

    // Insecure http:// link rejected
    expect(
      FlagshipProjectSchema.safeParse({
        ...validKedai,
        links: [{ label: 'Bad', href: 'http://example.com', kind: 'live' }],
      }).success,
    ).toBe(false);
  });

  it('catches every banned content pattern, dead URL, phone, OS path, raw email & false publication claim', async () => {
    const badSamples = [
      'Played at Academy Football club in Jeddah',
      'Pengalaman akademi sepak bola di Jeddah',
      'خبرة في أكاديمية كرة القدم في جدة',
      'Graduated Middle School with honors',
      'Lulusan Sekolah Menengah Pertama terbaik',
      'تخرج من المدرسة الإعدادية بتفوق',
      'Served as Class Leader and Broadcasting Coordinator',
      'Menjabat sebagai Ketua Kelas dan Penyiaran Sekolah',
      'شغل منصب رئيس فصل في الإذاعة المدرسية',
      'Completed Hour of Code certificate',
      'أكمل شهادة ساعة برمجة',
      'Attended 2020 IFERP webinar series',
      'Reading The Plant Was Never the Problem',
      'Demo at https://kedaiparadise.my.id',
      'Call +62 812-3456-7890 for inquiries',
      'Call +966 55 123 4567 for inquiries',
      'File located at C:\\Users\\Bandar_Abdulrab\\Desktop\\resume.pdf',
      'Email someone@example.com directly',
    ];

    for (const sample of badSamples) {
      const violations = scanTextForGuardrailViolations(sample, 'synthetic');
      expect(violations.length, `Expected violation for: ${sample}`).toBeGreaterThan(0);
    }

    const slingaRaw = await readJsonFile<FlagshipProject>(
      'src/content/projects/slinga-flood-ews.json',
    );
    const overclaimedSlinga: FlagshipProject = {
      ...slingaRaw,
      links: slingaRaw.links.map((l) =>
        l.kind === 'manuscript' ? { ...l, label: 'Published in Jurnal Surya Informatika' } : l,
      ),
      honestyNotes: ['Published in Jurnal Surya Informatika (2026).'],
    };
    expect(validateSlingaManuscriptHonesty(overclaimedSlinga).length).toBeGreaterThan(0);

    // Indonesian Slinga honesty validation
    const honestSlingaId: FlagshipProject = {
      ...slingaRaw,
      links: slingaRaw.links.map((l) =>
        l.kind === 'manuscript'
          ? {
              ...l,
              label: 'Manuskrip Teknis Mata Kuliah yang Belum Dipublikasikan (PDF 6 Halaman)',
            }
          : l,
      ),
      honestyNotes: [
        'Dokumen IMRaD 6 halaman ini adalah manuskrip teknis mata kuliah yang belum dipublikasikan.',
      ],
    };
    expect(validateSlingaManuscriptHonesty(honestSlingaId, 'id')).toEqual([]);

    const falseSlingaId: FlagshipProject = {
      ...honestSlingaId,
      honestyNotes: ['Artikel ini telah dipublikasikan di Jurnal Surya Informatika.'],
    };
    expect(validateSlingaManuscriptHonesty(falseSlingaId, 'id').length).toBeGreaterThan(0);

    // Arabic Slinga honesty validation
    const honestSlingaAr: FlagshipProject = {
      ...slingaRaw,
      links: slingaRaw.links.map((l) =>
        l.kind === 'manuscript'
          ? { ...l, label: 'مخطوطة تقنية لمقرر دراسي غير منشورة (PDF من 6 صفحات)' }
          : l,
      ),
      honestyNotes: ['هذه الوثيقة هي مخطوطة تقنية لمقرر دراسي غير منشورة وليست ورقة محكمة.'],
    };
    expect(validateSlingaManuscriptHonesty(honestSlingaAr, 'ar')).toEqual([]);

    const falseSlingaAr: FlagshipProject = {
      ...honestSlingaAr,
      honestyNotes: ['الورقة منشورة في مجلة Jurnal Surya Informatika.'],
    };
    expect(validateSlingaManuscriptHonesty(falseSlingaAr, 'ar').length).toBeGreaterThan(0);

    const missingHonestyAr: FlagshipProject = {
      ...slingaRaw,
      links: slingaRaw.links.map((l) =>
        l.kind === 'manuscript' ? { ...l, label: 'ملف PDF بحثي' } : l,
      ),
      honestyNotes: ['بيانات حقيقية من خزان اختبار.'],
    };
    expect(validateSlingaManuscriptHonesty(missingHonestyAr, 'ar').length).toBeGreaterThan(0);
  });

  it('verifies zero guardrail violations across all src/content/** and src/domain/** files', async () => {
    const contentFiles = await listFilesRecursive(path.join(ROOT, 'src/content'));
    const domainFiles = await listFilesRecursive(path.join(ROOT, 'src/domain'));

    for (const filePath of [...contentFiles, ...domainFiles]) {
      const rel = path.relative(ROOT, filePath);
      if (rel.endsWith('content-guardrails.ts')) {
        continue;
      }
      const raw = await readFile(filePath, 'utf8');
      const violations = scanTextForGuardrailViolations(raw, rel);
      expect(violations, `Guardrail violations in ${rel}`).toEqual([]);
    }
  });

  it('enforces Hexagonal purity: zero astro:* or DOM imports inside src/domain/**', async () => {
    const domainFiles = await listFilesRecursive(path.join(ROOT, 'src/domain'));
    expect(domainFiles.length).toBeGreaterThanOrEqual(7);

    for (const filePath of domainFiles) {
      const rel = path.relative(ROOT, filePath);
      const raw = await readFile(filePath, 'utf8');
      expect(raw, `Forbidden astro import in ${rel}`).not.toMatch(/from\s+['"]astro[:/]/);
      expect(raw, `Forbidden DOM global in ${rel}`).not.toMatch(
        /\b(?:window|document|localStorage)\./,
      );
    }
  });

  it('exposes complete typed English UI copy for V1 sections and V2 i18n readiness', () => {
    expect(enCopy.locale).toBe('en');
    expect(enCopy.dir).toBe('ltr');
    expect(enCopy.sections.systems.number).toBe('01');
    expect(enCopy.sections.benchmarks.number).toBe('02');
    expect(enCopy.sections.labs.number).toBe('03');
    expect(enCopy.sections.background.number).toBe('04');
    expect(enCopy.sections.contact.number).toBe('05');
    expect(enCopy.commandPalette.emptyHeading.length).toBeGreaterThan(0);
    expect(enCopy.contact.copiedToast.length).toBeGreaterThan(0);
  });
});

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCommandIndex, COMMAND_GROUP_ORDER } from '../../src/domain/command-index.js';
import { searchCommandItems } from '../../src/domain/command-search.js';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';
import { scanTextForGuardrailViolations } from '../../src/domain/content-guardrails.js';
import { arCopy } from '../../src/domain/i18n/ar.js';
import { enCopy } from '../../src/domain/i18n/en.js';
import { idCopy } from '../../src/domain/i18n/id.js';
import {
  CV_PDF_ROUTE,
  FLAGSHIP_SLUGS,
  localizedProjectRoute,
  projectRoute,
  RESUME_PDF_ROUTE,
} from '../../src/domain/route-contract.js';
import {
  CommandItemSchema,
  type FlagshipProject,
  FlagshipProjectSchema,
  type Profile,
  ProfileSchema,
} from '../../src/domain/schemas.js';
import {
  resolveLocalizedProfile,
  resolveLocalizedProjects,
} from '../../src/lib/localized-content.js';

const ROOT = process.cwd();

async function loadRealFixtures(): Promise<{
  readonly profile: Profile;
  readonly projects: readonly FlagshipProject[];
}> {
  const profileRaw = JSON.parse(
    await readFile(path.join(ROOT, 'src/content/profile.json'), 'utf8'),
  ) as unknown[];
  const profile = ProfileSchema.parse(profileRaw[0]);

  const projectFiles = (await readdir(path.join(ROOT, 'src/content/projects')))
    .filter((file) => file.endsWith('.json'))
    .sort();
  const projects = await Promise.all(
    projectFiles.map(async (file) => {
      const raw = JSON.parse(
        await readFile(path.join(ROOT, 'src/content/projects', file), 'utf8'),
      ) as unknown;
      return FlagshipProjectSchema.parse(raw);
    }),
  );

  return { profile, projects };
}

describe('command-index (Slice 5)', () => {
  it('builds a deterministic, Zod-valid command index across all 5 groups with unique IDs', async () => {
    const { profile, projects } = await loadRealFixtures();
    const reversedProjects = [...projects].reverse();

    const items = buildCommandIndex({
      projects: reversedProjects,
      profile,
      copy: enCopy,
    });

    // 6 Projects + 6 Sections (Home + 5 numbered) + 2 Documents + 2 Links + 4 Actions (incl. 2 locale switches) = 20
    expect(items).toHaveLength(20);
    expect(COMMAND_GROUP_ORDER).toEqual(['Projects', 'Sections', 'Documents', 'Links', 'Actions']);

    const ids = new Set<string>();
    for (const item of items) {
      CommandItemSchema.parse(item);
      expect(ids.has(item.id), `Duplicate command id: ${item.id}`).toBe(false);
      ids.add(item.id);
    }

    // Projects appear in canonical 1..6 order matching FLAGSHIP_SLUGS
    const projectCommands = items.filter((item) => item.group === 'Projects');
    expect(projectCommands).toHaveLength(6);
    expect(projectCommands.map((item) => item.target)).toEqual(
      FLAGSHIP_SLUGS.map((slug) => projectRoute(slug)),
    );
    expect(projectCommands.every((item) => item.actionType === 'navigate')).toBe(true);

    // Sections include Home + all 5 canonical section anchors
    const sectionCommands = items.filter((item) => item.group === 'Sections');
    expect(sectionCommands.map((item) => item.target)).toEqual([
      '/',
      '/#systems',
      '/#benchmarks',
      '/#labs',
      '/#background',
      '/#contact',
    ]);

    // Documents include Resume & CV PDFs
    const docCommands = items.filter((item) => item.group === 'Documents');
    expect(docCommands.map((item) => item.target)).toEqual([RESUME_PDF_ROUTE, CV_PDF_ROUTE]);
    expect(docCommands.every((item) => item.actionType === 'download')).toBe(true);

    // External profile links
    const linkCommands = items.filter((item) => item.group === 'Links');
    expect(linkCommands.map((item) => item.target)).toEqual([
      profile.githubUrl,
      profile.linkedinUrl,
    ]);
    expect(linkCommands.every((item) => item.actionType === 'external')).toBe(true);

    // Interactive actions include copy-email, toggle-theme, and 2 locale-switch navigate entries
    const actionCommands = items.filter((item) => item.group === 'Actions');
    expect(actionCommands.map((item) => item.actionType)).toEqual([
      'copy-email',
      'toggle-theme',
      'navigate',
      'navigate',
    ]);
    expect(actionCommands.slice(2).map((item) => item.target)).toEqual(['/id', '/ar']);
  });

  it('builds locale-aware targets for id/ar routes, case studies, and /404 fallbacks', async () => {
    const { profile, projects } = await loadRealFixtures();

    // Case study path in Indonesian (using localized ID projects & profile) -> equivalent EN and AR targets
    const idProjects = resolveLocalizedProjects(projects, 'id');
    const idProfile = resolveLocalizedProfile(profile, 'id');
    const idItems = buildCommandIndex({
      projects: idProjects,
      profile: idProfile,
      copy: idCopy,
      currentPath: '/id/projects/slinga-flood-ews',
    });
    expect(idItems).toHaveLength(20);
    expect(idItems.filter((i) => i.group === 'Projects').map((i) => i.target)).toEqual(
      FLAGSHIP_SLUGS.map((slug) => localizedProjectRoute(slug, 'id')),
    );
    expect(idItems.filter((i) => i.group === 'Sections').map((i) => i.target)).toEqual([
      '/id',
      '/id#systems',
      '/id#benchmarks',
      '/id#labs',
      '/id#background',
      '/id#contact',
    ]);
    const idLocaleSwitches = idItems.filter((i) => i.id.startsWith('action-switch-locale-'));
    expect(idLocaleSwitches.map((i) => i.target)).toEqual([
      '/projects/slinga-flood-ews',
      '/ar/projects/slinga-flood-ews',
    ]);
    for (const doc of idItems.filter((i) => i.group === 'Documents')) {
      expect(doc.label).toContain('(EN)');
    }
    expect(searchCommandItems(idItems, 'banjir')[0]?.item.target).toBe(
      '/id/projects/slinga-flood-ews',
    );

    // Home path in Arabic (using localized AR projects & profile) -> Arabic routes + Arabic search
    const arProjects = resolveLocalizedProjects(projects, 'ar');
    const arProfile = resolveLocalizedProfile(profile, 'ar');
    const arItems = buildCommandIndex({
      projects: arProjects,
      profile: arProfile,
      copy: arCopy,
      currentPath: '/ar',
    });
    expect(arItems).toHaveLength(20);
    expect(arItems.filter((i) => i.group === 'Projects').map((i) => i.target)).toEqual(
      FLAGSHIP_SLUGS.map((slug) => localizedProjectRoute(slug, 'ar')),
    );
    expect(arItems.filter((i) => i.group === 'Sections').map((i) => i.target)).toEqual([
      '/ar',
      '/ar#systems',
      '/ar#benchmarks',
      '/ar#labs',
      '/ar#background',
      '/ar#contact',
    ]);
    const arLocaleSwitches = arItems.filter((i) => i.id.startsWith('action-switch-locale-'));
    expect(arLocaleSwitches.map((i) => i.target)).toEqual(['/', '/id']);
    for (const doc of arItems.filter((i) => i.group === 'Documents')) {
      expect(doc.label).toContain('(EN)');
    }

    // Arabic normalized search finds localized projects, actions, documents, and group badges
    expect(searchCommandItems(arItems, 'فيضانات')[0]?.item.target).toBe(
      '/ar/projects/slinga-flood-ews',
    );
    expect(searchCommandItems(arItems, 'البريد')[0]?.item.actionType).toBe('copy-email');
    expect(searchCommandItems(arItems, 'المظهر')[0]?.item.actionType).toBe('toggle-theme');
    expect(searchCommandItems(arItems, 'السيره')[0]?.item.actionType).toBe('download');
    expect(searchCommandItems(arItems, 'المشاريع').some((r) => r.item.group === 'Projects')).toBe(
      true,
    );
    const arMediaVerse = arItems.find((i) => i.id === 'project-mediaverse');
    expect(arMediaVerse?.subtitle).toContain('\u2066DevOps\u2069');

    // /404 path safely falls back locale switches to /, /id, /ar (never /id/404 or /ar/404)
    const notFoundItems = buildCommandIndex({
      projects,
      profile,
      copy: enCopy,
      currentPath: '/404',
    });
    const notFoundSwitches = notFoundItems.filter((i) => i.id.startsWith('action-switch-locale-'));
    expect(notFoundSwitches.map((i) => i.target)).toEqual(['/id', '/ar']);
  });

  it('never leaks raw email, mailto:, or banned guardrail strings in the serialized index', async () => {
    const { profile, projects } = await loadRealFixtures();
    const items = buildCommandIndex({ projects, profile, copy: enCopy });
    const serialized = JSON.stringify(items);

    expect(containsRawEmail(serialized)).toBe(false);
    expect(serialized.toLowerCase()).not.toContain('mailto:');
    expect(scanTextForGuardrailViolations(serialized, 'command-index')).toEqual([]);
  });

  it('ranks primary recruiter queries cleanly when paired with searchCommandItems', async () => {
    const { profile, projects } = await loadRealFixtures();
    const items = buildCommandIndex({ projects, profile, copy: enCopy });

    expect(searchCommandItems(items, 'kotlin')[0]?.item.target).toBe(
      '/projects/kharismart-android-pos',
    );
    expect(searchCommandItems(items, 'docker')[0]?.item.target).toBe('/projects/mediaverse');
    expect(searchCommandItems(items, 'resume')[0]?.item.target).toBe(RESUME_PDF_ROUTE);
    expect(searchCommandItems(items, 'email')[0]?.item.actionType).toBe('copy-email');
    expect(searchCommandItems(items, 'theme')[0]?.item.actionType).toBe('toggle-theme');
    expect(searchCommandItems(items, 'zzzz-no-match-999')).toEqual([]);
  });
});

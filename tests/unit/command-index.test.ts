import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCommandIndex, COMMAND_GROUP_ORDER } from '../../src/domain/command-index.js';
import { searchCommandItems } from '../../src/domain/command-search.js';
import { containsRawEmail } from '../../src/domain/contact-cipher.js';
import { scanTextForGuardrailViolations } from '../../src/domain/content-guardrails.js';
import { enCopy } from '../../src/domain/i18n/en.js';
import {
  CV_PDF_ROUTE,
  FLAGSHIP_SLUGS,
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

    // 6 Projects + 6 Sections (Home + 5 numbered) + 2 Documents + 2 Links + 2 Actions = 18
    expect(items).toHaveLength(18);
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

    // Interactive actions
    const actionCommands = items.filter((item) => item.group === 'Actions');
    expect(actionCommands.map((item) => item.actionType)).toEqual(['copy-email', 'toggle-theme']);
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

import { describe, expect, it } from 'vitest';
import {
  ALL_CATEGORY,
  filterProjectsByCategory,
  getCategoryCounts,
  isProjectFilterCategory,
  sortFlagshipProjects,
} from '../../src/domain/project-filter.js';
import { PROJECT_CATEGORIES, type ProjectCategory } from '../../src/domain/route-contract.js';

interface SampleProject {
  readonly slug: string;
  readonly order: number;
  readonly category: ProjectCategory;
}

const SAMPLE_PROJECTS: readonly SampleProject[] = [
  { slug: 'godot-gamedev-exhibition', order: 6, category: 'Game Engineering (Godot 4)' },
  { slug: 'kedai-paradise-pos', order: 1, category: 'Full-Stack Web & Security' },
  { slug: 'slinga-flood-ews', order: 4, category: 'IoT, Edge & Machine Learning' },
  { slug: 'mediaverse', order: 3, category: 'Cloud & DevOps' },
  { slug: 'k24klik-flutter-redesign', order: 5, category: 'Flutter, Firebase & UI/UX' },
  { slug: 'kharismart-android-pos', order: 2, category: 'Native Android (Kotlin)' },
];

describe('project-filter', () => {
  it('sorts projects ascending by order without mutating the input array', () => {
    const snapshot = [...SAMPLE_PROJECTS];
    const sorted = sortFlagshipProjects(SAMPLE_PROJECTS);

    expect(sorted.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(sorted.map((p) => p.slug)).toEqual([
      'kedai-paradise-pos',
      'kharismart-android-pos',
      'mediaverse',
      'slinga-flood-ews',
      'k24klik-flutter-redesign',
      'godot-gamedev-exhibition',
    ]);
    expect(SAMPLE_PROJECTS).toEqual(snapshot);
  });

  it('filters projects by All or a specific canonical category', () => {
    expect(filterProjectsByCategory(SAMPLE_PROJECTS, ALL_CATEGORY)).toHaveLength(6);

    const cloud = filterProjectsByCategory(SAMPLE_PROJECTS, 'Cloud & DevOps');
    expect(cloud.map((p) => p.slug)).toEqual(['mediaverse']);

    const empty = filterProjectsByCategory([], 'Cloud & DevOps');
    expect(empty).toEqual([]);
  });

  it('computes deterministic category counts in canonical order starting with All', () => {
    const counts = getCategoryCounts(SAMPLE_PROJECTS);
    expect(counts[0]).toEqual({ category: 'All', count: 6 });
    expect(counts.slice(1).map((entry) => entry.category)).toEqual([...PROJECT_CATEGORIES]);
    expect(counts.slice(1).every((entry) => entry.count === 1)).toBe(true);

    const partialCounts = getCategoryCounts([
      { slug: 'a', order: 1, category: 'Cloud & DevOps' },
      { slug: 'b', order: 2, category: 'Cloud & DevOps' },
    ]);
    expect(partialCounts[0]).toEqual({ category: 'All', count: 2 });
    const cloudCount = partialCounts.find((entry) => entry.category === 'Cloud & DevOps');
    const gameCount = partialCounts.find(
      (entry) => entry.category === 'Game Engineering (Godot 4)',
    );
    expect(cloudCount?.count).toBe(2);
    expect(gameCount?.count).toBe(0);
  });

  it('validates filter category strings strictly', () => {
    expect(isProjectFilterCategory('All')).toBe(true);
    for (const category of PROJECT_CATEGORIES) {
      expect(isProjectFilterCategory(category)).toBe(true);
    }
    expect(isProjectFilterCategory('all')).toBe(false);
    expect(isProjectFilterCategory('Web')).toBe(false);
    expect(isProjectFilterCategory('')).toBe(false);
  });
});

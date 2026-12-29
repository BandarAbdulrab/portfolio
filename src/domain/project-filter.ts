import { PROJECT_CATEGORIES, type ProjectCategory } from './route-contract.js';

export const ALL_CATEGORY = 'All' as const;
export type ProjectFilterCategory = typeof ALL_CATEGORY | ProjectCategory;

export interface CategoryCount {
  readonly category: ProjectFilterCategory;
  readonly count: number;
}

const VALID_FILTER_CATEGORIES: ReadonlySet<string> = new Set([ALL_CATEGORY, ...PROJECT_CATEGORIES]);

export function isProjectFilterCategory(value: string): value is ProjectFilterCategory {
  return VALID_FILTER_CATEGORIES.has(value);
}

export function sortFlagshipProjects<T extends { readonly order: number }>(
  projects: readonly T[],
): readonly T[] {
  return [...projects].sort((a, b) => a.order - b.order);
}

export function filterProjectsByCategory<T extends { readonly category: ProjectCategory }>(
  projects: readonly T[],
  category: ProjectFilterCategory,
): readonly T[] {
  if (category === ALL_CATEGORY) {
    return [...projects];
  }
  return projects.filter((project) => project.category === category);
}

export function getCategoryCounts<T extends { readonly category: ProjectCategory }>(
  projects: readonly T[],
): readonly CategoryCount[] {
  const countsByCategory = new Map<ProjectCategory, number>();
  for (const category of PROJECT_CATEGORIES) {
    countsByCategory.set(category, 0);
  }
  for (const project of projects) {
    countsByCategory.set(project.category, (countsByCategory.get(project.category) ?? 0) + 1);
  }

  return [
    { category: ALL_CATEGORY, count: projects.length },
    ...PROJECT_CATEGORIES.map((category) => ({
      category,
      count: countsByCategory.get(category) ?? 0,
    })),
  ];
}

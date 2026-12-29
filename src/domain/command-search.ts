import type { CommandItem } from './schemas.js';

export interface CommandSearchResult<T extends CommandItem = CommandItem> {
  readonly item: T;
  readonly score: number;
}

const ARABIC_DIACRITICS_AND_TATWEEL_REGEX = /[\u064B-\u065F\u0670\u0640]/g;
const ARABIC_ALEF_VARIANTS_REGEX = /[أإآ]/g;
const NON_TOKEN_CHARS_REGEX = /[^\p{L}\p{N}+]+/gu;

export function normalizeSearchText(input: string): string {
  return input
    .replace(ARABIC_DIACRITICS_AND_TATWEEL_REGEX, '')
    .replace(ARABIC_ALEF_VARIANTS_REGEX, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(NON_TOKEN_CHARS_REGEX, ' ')
    .trim();
}

export function scoreCommandItem(item: CommandItem, query: string): number {
  if (query.trim().length === 0) {
    return 1;
  }

  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery.length === 0) {
    return 0;
  }

  const tokens = normalizedQuery.split(' ');
  const label = normalizeSearchText(item.label);
  const labelWords = label.length > 0 ? label.split(' ') : [];
  const subtitle = normalizeSearchText(item.subtitle);
  const group = normalizeSearchText(item.group);
  const keywords = item.keywords.map((kw) => normalizeSearchText(kw)).filter((kw) => kw.length > 0);

  let totalScore = 0;

  for (const token of tokens) {
    let tokenScore = 0;

    if (label === token) {
      tokenScore = 100;
    } else if (label.startsWith(token)) {
      tokenScore = 80;
    } else if (labelWords.some((word) => word.startsWith(token))) {
      tokenScore = 60;
    } else if (label.includes(token)) {
      tokenScore = 45;
    } else if (keywords.some((kw) => kw === token)) {
      tokenScore = 35;
    } else if (keywords.some((kw) => kw.startsWith(token))) {
      tokenScore = 28;
    } else if (keywords.some((kw) => kw.includes(token))) {
      tokenScore = 22;
    } else if (group.includes(token)) {
      tokenScore = 16;
    } else if (subtitle.includes(token)) {
      tokenScore = 12;
    } else {
      return 0;
    }

    totalScore += tokenScore;
  }

  if (label === normalizedQuery) {
    totalScore += 40;
  } else if (label.startsWith(normalizedQuery)) {
    totalScore += 20;
  }

  return totalScore;
}

export function searchCommandItems<T extends CommandItem>(
  items: readonly T[],
  query: string,
  limit?: number,
): readonly CommandSearchResult<T>[] {
  if (limit !== undefined && limit <= 0) {
    return [];
  }

  const trimmedQuery = query.trim();
  const isEmptyQuery = trimmedQuery.length === 0;
  const normalizedQuery = isEmptyQuery ? '' : normalizeSearchText(trimmedQuery);
  if (!isEmptyQuery && normalizedQuery.length === 0) {
    return [];
  }

  const scored: Array<{ readonly item: T; readonly score: number; readonly index: number }> = [];

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (!item) {
      continue;
    }
    const score = isEmptyQuery ? 1 : scoreCommandItem(item, normalizedQuery);
    if (score > 0) {
      scored.push({ item, score, index });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.index - b.index;
  });

  const sliced = limit === undefined ? scored : scored.slice(0, limit);
  return sliced.map(({ item, score }) => ({ item, score }));
}

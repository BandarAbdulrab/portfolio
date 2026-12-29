import {
  ALL_CATEGORY,
  isProjectFilterCategory,
  type ProjectFilterCategory,
} from '../domain/project-filter.js';

const ACTIVE_PILL_CLASSES = [
  'bg-[var(--accent-solid)]',
  'text-white',
  'border-[var(--accent-solid)]',
] as const;

const INACTIVE_PILL_CLASSES = [
  'bg-[var(--bg-surface)]',
  'text-[var(--text-secondary)]',
  'border-[var(--border-strong)]',
] as const;

function applyPillState(button: HTMLButtonElement, isActive: boolean): void {
  button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  if (isActive) {
    button.classList.remove(...INACTIVE_PILL_CLASSES);
    button.classList.add(...ACTIVE_PILL_CLASSES);
  } else {
    button.classList.remove(...ACTIVE_PILL_CLASSES);
    button.classList.add(...INACTIVE_PILL_CLASSES);
  }
}

function updateLiveCount(countEl: HTMLElement | null, visibleCount: number): void {
  if (!countEl) {
    return;
  }
  const prefix = countEl.dataset.prefix ?? 'Showing';
  const singular = countEl.dataset.singular ?? 'system';
  const plural = countEl.dataset.plural ?? 'systems';
  const unit = visibleCount === 1 ? singular : plural;
  countEl.textContent = `${prefix} ${visibleCount} ${unit}`;
}

export function initSystemsFilter(doc: Document = document): void {
  const root = doc.querySelector<HTMLElement>('[data-systems-root]');
  if (!root || root.dataset.filterBound === 'true') {
    return;
  }
  root.dataset.filterBound = 'true';

  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-filter-category]'));
  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-project-card]'));
  const countEl = root.querySelector<HTMLElement>('[data-filter-count]');

  if (buttons.length === 0 || cards.length === 0) {
    return;
  }

  let activeCategory: ProjectFilterCategory = ALL_CATEGORY;

  const applyCategory = (nextCategory: ProjectFilterCategory): void => {
    activeCategory = nextCategory;
    let visibleCount = 0;

    for (const card of cards) {
      const cardCategory = card.dataset.projectCategory ?? '';
      const isVisible = activeCategory === ALL_CATEGORY || cardCategory === activeCategory;
      card.hidden = !isVisible;
      if (isVisible) {
        visibleCount += 1;
      }
    }

    for (const button of buttons) {
      const btnCategory = button.dataset.filterCategory ?? '';
      applyPillState(button, btnCategory === activeCategory);
    }

    updateLiveCount(countEl, visibleCount);
  };

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const rawCategory = button.dataset.filterCategory ?? ALL_CATEGORY;
      const category: ProjectFilterCategory = isProjectFilterCategory(rawCategory)
        ? rawCategory
        : ALL_CATEGORY;
      applyCategory(category);
    });
  }

  applyCategory(ALL_CATEGORY);
}

if (typeof document !== 'undefined') {
  initSystemsFilter(document);
}

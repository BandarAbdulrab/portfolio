export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'theme';

function readCurrentTheme(doc: Document): ThemeMode {
  return doc.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function persistTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Graceful no-op when storage is blocked in private browsing or strict iframes
  }
}

function syncToggleControls(doc: Document, theme: ThemeMode): void {
  const isDark = theme === 'dark';
  const buttons = doc.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  for (const button of buttons) {
    button.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    const labelEl = button.querySelector<HTMLElement>('[data-theme-label]');
    if (labelEl) {
      labelEl.textContent = isDark ? 'Dark' : 'Light';
    }
  }
}

export function applyTheme(theme: ThemeMode, doc: Document = document): ThemeMode {
  doc.documentElement.dataset.theme = theme;
  persistTheme(theme);
  syncToggleControls(doc, theme);
  return theme;
}

export function toggleTheme(doc: Document = document): ThemeMode {
  const current = readCurrentTheme(doc);
  const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
  return applyTheme(next, doc);
}

export function initThemeToggle(doc: Document = document): void {
  const initialTheme = readCurrentTheme(doc);
  syncToggleControls(doc, initialTheme);

  const buttons = doc.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
  for (const button of buttons) {
    if (button.dataset.themeBound === 'true') {
      continue;
    }
    button.dataset.themeBound = 'true';
    button.addEventListener('click', () => {
      toggleTheme(doc);
    });
  }

  if (doc.documentElement.dataset.themeEventBound !== 'true') {
    doc.documentElement.dataset.themeEventBound = 'true';
    window.addEventListener('portfolio:toggle-theme', () => {
      toggleTheme(doc);
    });
  }
}

if (typeof document !== 'undefined') {
  initThemeToggle(document);
}

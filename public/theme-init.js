(() => {
  let theme = 'dark';
  try {
    const stored = localStorage.getItem('theme');
    if (stored === 'dark' || stored === 'light') {
      theme = stored;
    } else if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: light)').matches
    ) {
      theme = 'light';
    }
  } catch {
    try {
      if (
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: light)').matches
      ) {
        theme = 'light';
      }
    } catch {
      theme = 'dark';
    }
  }
  document.documentElement.dataset.theme = theme;
})();

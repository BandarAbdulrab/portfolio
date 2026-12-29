import type { Locale } from '../schemas.js';

export interface SectionHeadingCopy {
  readonly number: string;
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
}

export interface UiCopy {
  readonly locale: Locale;
  readonly dir: 'ltr' | 'rtl';
  readonly skipToContent: string;
  readonly nav: {
    readonly systems: string;
    readonly benchmarks: string;
    readonly labs: string;
    readonly background: string;
    readonly contact: string;
    readonly resume: string;
    readonly searchTrigger: string;
    readonly searchShortcut: string;
    readonly themeToggleLabel: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly statusBadge: string;
    readonly primaryCta: string;
    readonly secondaryCta: string;
    readonly cvCta: string;
  };
  readonly sections: {
    readonly systems: SectionHeadingCopy;
    readonly benchmarks: SectionHeadingCopy;
    readonly labs: SectionHeadingCopy;
    readonly background: SectionHeadingCopy;
    readonly contact: SectionHeadingCopy;
  };
  readonly filter: {
    readonly label: string;
    readonly showingPrefix: string;
    readonly showingUnitSingular: string;
    readonly showingUnitPlural: string;
  };
  readonly benchmarksTable: {
    readonly system: string;
    readonly domain: string;
    readonly target: string;
    readonly result: string;
    readonly inspectAction: string;
    readonly selfLabel: string;
  };
  readonly backgroundSubsections: {
    readonly education: string;
    readonly credentials: string;
    readonly languages: string;
    readonly reading: string;
    readonly trajectory: string;
    readonly stack: string;
  };
  readonly caseStudy: {
    readonly backToSystems: string;
    readonly problemHeading: string;
    readonly architectureHeading: string;
    readonly metricsHeading: string;
    readonly honestyHeading: string;
    readonly visualsHeading: string;
    readonly stackHeading: string;
    readonly linksHeading: string;
    readonly zoomHint: string;
    readonly previousProject: string;
    readonly nextProject: string;
  };
  readonly lightbox: {
    readonly closeLabel: string;
    readonly dialogLabel: string;
  };
  readonly commandPalette: {
    readonly dialogLabel: string;
    readonly inputPlaceholder: string;
    readonly emptyHeading: string;
    readonly emptySuggestion: string;
    readonly closeHint: string;
  };
  readonly contact: {
    readonly composeCta: string;
    readonly copyCta: string;
    readonly copiedToast: string;
    readonly copyFailedToast: string;
    readonly privacyNote: string;
  };
  readonly notFound: {
    readonly code: string;
    readonly heading: string;
    readonly body: string;
    readonly backHome: string;
  };
}

export const enCopy: UiCopy = {
  locale: 'en',
  dir: 'ltr',
  skipToContent: 'Skip to main content',
  nav: {
    systems: 'Systems',
    benchmarks: 'Benchmarks',
    labs: 'Labs',
    background: 'Background',
    contact: 'Contact',
    resume: 'Resume PDF',
    searchTrigger: 'Search',
    searchShortcut: '⌘K',
    themeToggleLabel: 'Toggle dark or light color theme',
  },
  hero: {
    eyebrow: 'Technical Engineering Dossier',
    statusBadge: 'Open for Software Engineering Internship (KP/Magang)',
    primaryCta: 'Inspect 6 Flagship Systems',
    secondaryCta: '1-Page Resume PDF',
    cvCta: '3-Page Full CV PDF',
  },
  sections: {
    systems: {
      number: '01',
      id: 'systems',
      title: 'Flagship Systems',
      subtitle: 'Six end-to-end systems architected, built, and verified with real measurements.',
    },
    benchmarks: {
      number: '02',
      id: 'benchmarks',
      title: 'Verified System Benchmarks',
      subtitle: 'Measured performance, test coverage, and security receipts across shipped builds.',
    },
    labs: {
      number: '03',
      id: 'labs',
      title: 'Supporting Labs & Breadth',
      subtitle:
        'Security practicums, deep learning studies, enterprise networking, and early systems.',
    },
    background: {
      number: '04',
      id: 'background',
      title: 'Background, Credentials & Stack',
      subtitle:
        'Academic standing, verified certifications, languages, reading influences, and trajectory.',
    },
    contact: {
      number: '05',
      id: 'contact',
      title: 'Direct Contact & Career Docs',
      subtitle: 'Bot-safe email assembly on click, plus preserved canonical Resume and CV PDFs.',
    },
  },
  filter: {
    label: 'Filter flagship systems by engineering domain',
    showingPrefix: 'Showing',
    showingUnitSingular: 'system',
    showingUnitPlural: 'systems',
  },
  benchmarksTable: {
    system: 'System',
    domain: 'Domain',
    target: 'Engineering Target',
    result: 'Verified Result',
    inspectAction: 'Inspect Dossier',
    selfLabel: 'This site',
  },
  backgroundSubsections: {
    education: 'Education',
    credentials: 'Verified Credentials',
    languages: 'Languages',
    reading: 'Reading & Influences',
    trajectory: 'Engineering Trajectory',
    stack: 'Technical Stack',
  },
  caseStudy: {
    backToSystems: 'All Flagship Systems',
    problemHeading: 'Problem Context',
    architectureHeading: 'System Architecture',
    metricsHeading: 'Verified Metrics & Receipts',
    honestyHeading: 'Engineering Trade-Offs & Scientific Caveats',
    visualsHeading: 'System Visuals & Architecture Plates',
    stackHeading: 'Technology Stack',
    linksHeading: 'Verified Artifacts & Links',
    zoomHint: 'Inspect full size',
    previousProject: 'Previous Dossier',
    nextProject: 'Next Dossier',
  },
  lightbox: {
    closeLabel: 'Close visual preview',
    dialogLabel: 'Visual asset full-size preview',
  },
  commandPalette: {
    dialogLabel: 'Command palette navigation',
    inputPlaceholder: 'Jump to a flagship system, PDF, link, or action…',
    emptyHeading: 'No matching systems or commands',
    emptySuggestion: 'Try searching "kotlin", "docker", "resume", "email", or "theme".',
    closeHint: 'Esc to close',
  },
  contact: {
    composeCta: 'Compose Email',
    copyCta: 'Copy Email',
    copiedToast: 'Email address copied to clipboard.',
    copyFailedToast: 'Clipboard unavailable — use Compose Email instead.',
    privacyNote: 'Email is decoded client-side on click only; never exposed in static HTML.',
  },
  notFound: {
    code: '404',
    heading: 'Route not found',
    body: 'The requested dossier route does not exist on bandarabdulrab.dev.',
    backHome: 'Return to Engineering Dossier',
  },
};

import type { ProjectFilterCategory } from '../project-filter.js';
import type {
  CommandActionType,
  CommandGroup,
  Locale,
  ProjectLinkKind,
  ProjectVisualKind,
} from '../schemas.js';

export type CountFormat = 'prefix-unit' | 'label-first';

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
  readonly languageSwitcher: {
    readonly label: string;
    readonly shortLabels: Readonly<Record<Locale, string>>;
    readonly nativeNames: Readonly<Record<Locale, string>>;
    readonly switchTo: Readonly<Record<Locale, string>>;
  };
  readonly categories: Readonly<Record<ProjectFilterCategory, string>>;
  readonly arrows: {
    readonly forward: string;
    readonly back: string;
    readonly external: string;
  };
  readonly seo: {
    readonly ogLocale: 'en_US' | 'id_ID' | 'ar_SA';
    readonly homeTitleSuffix: string;
    readonly caseStudyOgAltSuffix: string;
    readonly jobTitle: string;
    readonly knowsLanguages: readonly [string, string, string];
  };
  readonly nav: {
    readonly primaryLabel: string;
    readonly mobileLabel: string;
    readonly systems: string;
    readonly benchmarks: string;
    readonly labs: string;
    readonly background: string;
    readonly contact: string;
    readonly resume: string;
    readonly searchTrigger: string;
    readonly searchShortcut: string;
    readonly themeToggleLabel: string;
    readonly themeDarkLabel: string;
    readonly themeLightLabel: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly corridor: string;
    readonly statusBadge: string;
    readonly postGradBadge: string;
    readonly primaryCta: string;
    readonly secondaryCta: string;
    readonly cvCta: string;
    readonly gpaLabel: string;
    readonly englishLabel: string;
    readonly shippedLabel: string;
    readonly shippedValueSuffix: string;
    readonly degreeLine: string;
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
    readonly countFormat: CountFormat;
    readonly showingPrefix: string;
    readonly showingUnitSingular: string;
    readonly showingUnitPlural: string;
  };
  readonly systemsCard: {
    readonly roleLabel: string;
    readonly stackAriaSuffix: string;
    readonly githubLabel: string;
  };
  readonly benchmarksTable: {
    readonly system: string;
    readonly domain: string;
    readonly target: string;
    readonly result: string;
    readonly dossierColumn: string;
    readonly inspectAction: string;
    readonly selfLabel: string;
  };
  readonly labs: {
    readonly badgePrefix: string;
    readonly techAriaSuffix: string;
    readonly repoLink: string;
    readonly liveLink: string;
    readonly videoLink: string;
  };
  readonly backgroundSubsections: {
    readonly education: string;
    readonly credentials: string;
    readonly languages: string;
    readonly reading: string;
    readonly trajectory: string;
    readonly stack: string;
    readonly verifyCredential: string;
    readonly bookBadge: string;
    readonly mentorBadge: string;
  };
  readonly caseStudy: {
    readonly breadcrumbLabel: string;
    readonly dossierPrefix: string;
    readonly roleHeading: string;
    readonly backToSystems: string;
    readonly problemHeading: string;
    readonly architectureHeading: string;
    readonly metricsHeading: string;
    readonly honestyHeading: string;
    readonly visualsHeading: string;
    readonly stackHeading: string;
    readonly linksHeading: string;
    readonly zoomHint: string;
    readonly plateSingular: string;
    readonly platePlural: string;
    readonly plateHint: string;
    readonly visualKinds: Readonly<Record<ProjectVisualKind, string>>;
    readonly linkKinds: Readonly<Record<ProjectLinkKind, string>>;
    readonly paginationLabel: string;
    readonly previousProject: string;
    readonly nextProject: string;
  };
  readonly lightbox: {
    readonly closeLabel: string;
    readonly closeButtonLabel: string;
    readonly escHint: string;
    readonly prevLabel: string;
    readonly nextLabel: string;
    readonly dialogLabel: string;
  };
  readonly commandPalette: {
    readonly dialogLabel: string;
    readonly listboxLabel: string;
    readonly inputPlaceholder: string;
    readonly emptyHeading: string;
    readonly emptySuggestion: string;
    readonly clearSearchLabel: string;
    readonly closeButtonLabel: string;
    readonly escHint: string;
    readonly navHint: string;
    readonly executeHint: string;
    readonly closeHint: string;
    readonly countFormat: CountFormat;
    readonly countLabel: string;
    readonly countSingular: string;
    readonly countPlural: string;
    readonly themeSwitchedDark: string;
    readonly themeSwitchedLight: string;
    readonly groupLabels: Readonly<Record<CommandGroup, string>>;
    readonly actionHints: Readonly<Record<CommandActionType, string>>;
    readonly commands: {
      readonly homeLabel: string;
      readonly resumeSubtitle: string;
      readonly cvSubtitle: string;
      readonly githubLabel: string;
      readonly githubSubtitle: string;
      readonly linkedinLabel: string;
      readonly linkedinSubtitle: string;
      readonly copyEmailLabel: string;
      readonly copyEmailSubtitle: string;
      readonly toggleThemeLabel: string;
      readonly toggleThemeSubtitle: string;
      readonly switchLocaleLabel: Readonly<Record<Locale, string>>;
      readonly switchLocaleSubtitle: Readonly<Record<Locale, string>>;
      readonly groupKeywords: Readonly<Record<CommandGroup, readonly string[]>>;
    };
  };
  readonly contact: {
    readonly dispatchHeading: string;
    readonly availabilityCopy: string;
    readonly docsHeading: string;
    readonly docsSubtitle: string;
    readonly pdfBadge: string;
    readonly profileBadge: string;
    readonly mailtoSubject: string;
    readonly composeCta: string;
    readonly copyCta: string;
    readonly copiedToast: string;
    readonly copyFailedToast: string;
    readonly privacyNote: string;
  };
  readonly footer: {
    readonly techSummary: string;
    readonly sourceLabel: string;
  };
  readonly notFound: {
    readonly code: string;
    readonly heading: string;
    readonly body: string;
    readonly backHome: string;
  };
}

import type { UiCopy } from './i18n/types.js';
import { sortFlagshipProjects } from './project-filter.js';
import {
  getAlternateRoutes,
  localeHomeRoute,
  localizedProjectRoute,
  localizedSectionHref,
  SUPPORTED_LOCALES,
} from './route-contract.js';
import type { CommandGroup, CommandItem, FlagshipProject, Locale, Profile } from './schemas.js';

export interface CommandIndexInput {
  readonly projects: readonly FlagshipProject[];
  readonly profile: Profile;
  readonly copy: UiCopy;
  readonly currentPath?: string;
}

export const COMMAND_GROUP_ORDER: readonly CommandGroup[] = [
  'Projects',
  'Sections',
  'Documents',
  'Links',
  'Actions',
] as const;

const LOCALE_SWITCH_KEYWORDS: Readonly<Record<Locale, readonly string[]>> = {
  en: ['english', 'en', 'inggris', 'إنجليزي', 'انجليزي', 'language', 'bahasa', 'لغة'],
  id: ['indonesian', 'indonesia', 'id', 'bahasa', 'إندونيسي', 'اندونيسي', 'language', 'لغة'],
  ar: ['arabic', 'ar', 'arab', 'العربية', 'عربي', 'rtl', 'language', 'bahasa', 'لغة'],
};

export function buildCommandIndex(input: CommandIndexInput): readonly CommandItem[] {
  const { profile, copy } = input;
  const locale = copy.locale;
  const currentPath = input.currentPath ?? localeHomeRoute(locale);
  const alternates = getAlternateRoutes(currentPath);
  const orderedProjects = sortFlagshipProjects(input.projects);
  const cmdCopy = copy.commandPalette.commands;
  const groupLabels = copy.commandPalette.groupLabels;
  const groupKeywords = cmdCopy.groupKeywords;

  const projectItems: readonly CommandItem[] = orderedProjects.map((project) => {
    const localizedCategory = copy.categories[project.category];
    return {
      id: `project-${project.slug}`,
      label: project.shortTitle,
      subtitle: `${localizedCategory} · ${project.yearRange}`,
      group: 'Projects',
      actionType: 'navigate',
      target: localizedProjectRoute(project.slug, locale),
      keywords: [
        project.slug,
        project.title,
        project.category,
        localizedCategory,
        groupLabels.Projects,
        ...groupKeywords.Projects,
        ...project.stack,
      ],
    };
  });

  const sectionItems: readonly CommandItem[] = [
    {
      id: 'section-home',
      label: cmdCopy.homeLabel,
      subtitle: profile.tagline,
      group: 'Sections',
      actionType: 'navigate',
      target: localeHomeRoute(locale),
      keywords: [
        'home',
        'top',
        'dossier',
        'overview',
        'hero',
        'start',
        'beranda',
        'الرئيسية',
        groupLabels.Sections,
        ...groupKeywords.Sections,
      ],
    },
    {
      id: 'section-systems',
      label: `${copy.sections.systems.number} / ${copy.sections.systems.title}`,
      subtitle: copy.sections.systems.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: localizedSectionHref(copy.sections.systems.id, locale),
      keywords: [
        'systems',
        'projects',
        'flagship',
        'portfolio',
        'filter',
        '01',
        'sistem',
        'الأنظمة',
        groupLabels.Sections,
        ...groupKeywords.Sections,
      ],
    },
    {
      id: 'section-benchmarks',
      label: `${copy.sections.benchmarks.number} / ${copy.sections.benchmarks.title}`,
      subtitle: copy.sections.benchmarks.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: localizedSectionHref(copy.sections.benchmarks.id, locale),
      keywords: [
        'benchmarks',
        'metrics',
        'performance',
        'lighthouse',
        'receipts',
        '02',
        'tolok ukur',
        'المعايير',
        groupLabels.Sections,
        ...groupKeywords.Sections,
      ],
    },
    {
      id: 'section-labs',
      label: `${copy.sections.labs.number} / ${copy.sections.labs.title}`,
      subtitle: copy.sections.labs.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: localizedSectionHref(copy.sections.labs.id, locale),
      keywords: [
        'labs',
        'security',
        'steganography',
        'deep learning',
        'cisco',
        '03',
        'lab',
        'المختبرات',
        groupLabels.Sections,
        ...groupKeywords.Sections,
      ],
    },
    {
      id: 'section-background',
      label: `${copy.sections.background.number} / ${copy.sections.background.title}`,
      subtitle: copy.sections.background.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: localizedSectionHref(copy.sections.background.id, locale),
      keywords: [
        'background',
        'education',
        'gpa',
        'credentials',
        'efset',
        'languages',
        'reading',
        'stack',
        'trajectory',
        '04',
        'pendidikan',
        'التعليم',
        'الشهادات',
        groupLabels.Sections,
        ...groupKeywords.Sections,
      ],
    },
    {
      id: 'section-contact',
      label: `${copy.sections.contact.number} / ${copy.sections.contact.title}`,
      subtitle: copy.sections.contact.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: localizedSectionHref(copy.sections.contact.id, locale),
      keywords: [
        'contact',
        'hire',
        'internship',
        'documents',
        'reach',
        '05',
        'kontak',
        'التواصل',
        groupLabels.Sections,
        ...groupKeywords.Sections,
      ],
    },
  ];

  const documentItems: readonly CommandItem[] = [
    {
      id: 'doc-resume',
      label: copy.hero.secondaryCta,
      subtitle: cmdCopy.resumeSubtitle,
      group: 'Documents',
      actionType: 'download',
      target: profile.resumePdfPath,
      keywords: [
        'resume',
        'pdf',
        'cv',
        'download',
        'career',
        'hire',
        '1-page',
        'السيرة',
        'السيره',
        groupLabels.Documents,
        ...groupKeywords.Documents,
      ],
    },
    {
      id: 'doc-cv',
      label: copy.hero.cvCta,
      subtitle: cmdCopy.cvSubtitle,
      group: 'Documents',
      actionType: 'download',
      target: profile.cvPdfPath,
      keywords: [
        'cv',
        'curriculum',
        'vitae',
        'pdf',
        'download',
        'resume',
        '3-page',
        'السيرة الذاتية',
        groupLabels.Documents,
        ...groupKeywords.Documents,
      ],
    },
  ];

  const linkItems: readonly CommandItem[] = [
    {
      id: 'link-github',
      label: cmdCopy.githubLabel,
      subtitle: cmdCopy.githubSubtitle,
      group: 'Links',
      actionType: 'external',
      target: profile.githubUrl,
      keywords: [
        'github',
        'code',
        'repos',
        'source',
        'git',
        groupLabels.Links,
        ...groupKeywords.Links,
      ],
    },
    {
      id: 'link-linkedin',
      label: cmdCopy.linkedinLabel,
      subtitle: cmdCopy.linkedinSubtitle,
      group: 'Links',
      actionType: 'external',
      target: profile.linkedinUrl,
      keywords: [
        'linkedin',
        'profile',
        'network',
        'career',
        'recruiter',
        groupLabels.Links,
        ...groupKeywords.Links,
      ],
    },
  ];

  const localeSwitchItems: readonly CommandItem[] = SUPPORTED_LOCALES.filter(
    (targetLocale) => targetLocale !== locale,
  ).map((targetLocale) => ({
    id: `action-switch-locale-${targetLocale}`,
    label: cmdCopy.switchLocaleLabel[targetLocale],
    subtitle: cmdCopy.switchLocaleSubtitle[targetLocale],
    group: 'Actions',
    actionType: 'navigate',
    target: alternates[targetLocale],
    keywords: [
      ...LOCALE_SWITCH_KEYWORDS[targetLocale],
      copy.languageSwitcher.nativeNames[targetLocale],
      groupLabels.Actions,
      ...groupKeywords.Actions,
    ],
  }));

  const actionItems: readonly CommandItem[] = [
    {
      id: 'action-copy-email',
      label: cmdCopy.copyEmailLabel,
      subtitle: cmdCopy.copyEmailSubtitle,
      group: 'Actions',
      actionType: 'copy-email',
      target: 'copy-email',
      keywords: [
        'email',
        'mail',
        'contact',
        'copy',
        'reach',
        'hire',
        'clipboard',
        'salin',
        'البريد',
        'نسخ',
        groupLabels.Actions,
        ...groupKeywords.Actions,
      ],
    },
    {
      id: 'action-toggle-theme',
      label: cmdCopy.toggleThemeLabel,
      subtitle: cmdCopy.toggleThemeSubtitle,
      group: 'Actions',
      actionType: 'toggle-theme',
      target: 'toggle-theme',
      keywords: [
        'theme',
        'dark',
        'light',
        'mode',
        'color',
        'appearance',
        'switch',
        'tema',
        'gelap',
        'terang',
        'المظهر',
        'داكن',
        'فاتح',
        groupLabels.Actions,
        ...groupKeywords.Actions,
      ],
    },
    ...localeSwitchItems,
  ];

  return [...projectItems, ...sectionItems, ...documentItems, ...linkItems, ...actionItems];
}

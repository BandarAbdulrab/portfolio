import type { UiCopy } from './i18n/en.js';
import { sortFlagshipProjects } from './project-filter.js';
import { projectRoute } from './route-contract.js';
import type { CommandGroup, CommandItem, FlagshipProject, Profile } from './schemas.js';

export interface CommandIndexInput {
  readonly projects: readonly FlagshipProject[];
  readonly profile: Profile;
  readonly copy: UiCopy;
}

export const COMMAND_GROUP_ORDER: readonly CommandGroup[] = [
  'Projects',
  'Sections',
  'Documents',
  'Links',
  'Actions',
] as const;

export function buildCommandIndex(input: CommandIndexInput): readonly CommandItem[] {
  const { profile, copy } = input;
  const orderedProjects = sortFlagshipProjects(input.projects);

  const projectItems: readonly CommandItem[] = orderedProjects.map((project) => ({
    id: `project-${project.slug}`,
    label: project.shortTitle,
    subtitle: `${project.category} · ${project.yearRange}`,
    group: 'Projects',
    actionType: 'navigate',
    target: projectRoute(project.slug),
    keywords: [project.slug, project.title, project.category, ...project.stack],
  }));

  const sectionItems: readonly CommandItem[] = [
    {
      id: 'section-home',
      label: 'Home — Engineering Dossier',
      subtitle: profile.tagline,
      group: 'Sections',
      actionType: 'navigate',
      target: '/',
      keywords: ['home', 'top', 'dossier', 'overview', 'hero', 'start'],
    },
    {
      id: 'section-systems',
      label: `${copy.sections.systems.number} / ${copy.sections.systems.title}`,
      subtitle: copy.sections.systems.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: `/#${copy.sections.systems.id}`,
      keywords: ['systems', 'projects', 'flagship', 'portfolio', 'filter', '01'],
    },
    {
      id: 'section-benchmarks',
      label: `${copy.sections.benchmarks.number} / ${copy.sections.benchmarks.title}`,
      subtitle: copy.sections.benchmarks.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: `/#${copy.sections.benchmarks.id}`,
      keywords: ['benchmarks', 'metrics', 'performance', 'lighthouse', 'receipts', '02'],
    },
    {
      id: 'section-labs',
      label: `${copy.sections.labs.number} / ${copy.sections.labs.title}`,
      subtitle: copy.sections.labs.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: `/#${copy.sections.labs.id}`,
      keywords: ['labs', 'security', 'steganography', 'deep learning', 'cisco', '03'],
    },
    {
      id: 'section-background',
      label: `${copy.sections.background.number} / ${copy.sections.background.title}`,
      subtitle: copy.sections.background.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: `/#${copy.sections.background.id}`,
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
      ],
    },
    {
      id: 'section-contact',
      label: `${copy.sections.contact.number} / ${copy.sections.contact.title}`,
      subtitle: copy.sections.contact.subtitle,
      group: 'Sections',
      actionType: 'navigate',
      target: `/#${copy.sections.contact.id}`,
      keywords: ['contact', 'hire', 'internship', 'documents', 'reach', '05'],
    },
  ];

  const documentItems: readonly CommandItem[] = [
    {
      id: 'doc-resume',
      label: copy.hero.secondaryCta,
      subtitle: 'Download 1-Page Engineering Resume (PDF)',
      group: 'Documents',
      actionType: 'download',
      target: profile.resumePdfPath,
      keywords: ['resume', 'pdf', 'cv', 'download', 'career', 'hire', '1-page'],
    },
    {
      id: 'doc-cv',
      label: copy.hero.cvCta,
      subtitle: 'Download 3-Page Comprehensive Curriculum Vitae (PDF)',
      group: 'Documents',
      actionType: 'download',
      target: profile.cvPdfPath,
      keywords: ['cv', 'curriculum', 'vitae', 'pdf', 'download', 'resume', '3-page'],
    },
  ];

  const linkItems: readonly CommandItem[] = [
    {
      id: 'link-github',
      label: 'GitHub — @BandarAbdulrab',
      subtitle: 'Inspect source repositories, commits, and documentation',
      group: 'Links',
      actionType: 'external',
      target: profile.githubUrl,
      keywords: ['github', 'code', 'repos', 'source', 'git'],
    },
    {
      id: 'link-linkedin',
      label: 'LinkedIn — Bandar Abdulrab',
      subtitle: 'View professional profile and engineering trajectory',
      group: 'Links',
      actionType: 'external',
      target: profile.linkedinUrl,
      keywords: ['linkedin', 'profile', 'network', 'career', 'recruiter'],
    },
  ];

  const actionItems: readonly CommandItem[] = [
    {
      id: 'action-copy-email',
      label: 'Copy Email Address',
      subtitle: 'Decode and copy bot-safe contact email to clipboard',
      group: 'Actions',
      actionType: 'copy-email',
      target: 'copy-email',
      keywords: ['email', 'mail', 'contact', 'copy', 'reach', 'hire', 'clipboard'],
    },
    {
      id: 'action-toggle-theme',
      label: 'Toggle Dark / Light Theme',
      subtitle: 'Switch between Royal Amethyst Dark and Alabaster Light',
      group: 'Actions',
      actionType: 'toggle-theme',
      target: 'toggle-theme',
      keywords: ['theme', 'dark', 'light', 'mode', 'color', 'appearance', 'switch'],
    },
  ];

  return [...projectItems, ...sectionItems, ...documentItems, ...linkItems, ...actionItems];
}

import arDossierRaw from '../content/i18n/ar/dossier.json';
import arGodotRaw from '../content/i18n/ar/projects/godot-gamedev-exhibition.json';
import arK24KlikRaw from '../content/i18n/ar/projects/k24klik-flutter-redesign.json';
import arKedaiRaw from '../content/i18n/ar/projects/kedai-paradise-pos.json';
import arKharisMartRaw from '../content/i18n/ar/projects/kharismart-android-pos.json';
import arMediaVerseRaw from '../content/i18n/ar/projects/mediaverse.json';
import arSlingaRaw from '../content/i18n/ar/projects/slinga-flood-ews.json';
import idDossierRaw from '../content/i18n/id/dossier.json';
import idGodotRaw from '../content/i18n/id/projects/godot-gamedev-exhibition.json';
import idK24KlikRaw from '../content/i18n/id/projects/k24klik-flutter-redesign.json';
import idKedaiRaw from '../content/i18n/id/projects/kedai-paradise-pos.json';
import idKharisMartRaw from '../content/i18n/id/projects/kharismart-android-pos.json';
import idMediaVerseRaw from '../content/i18n/id/projects/mediaverse.json';
import idSlingaRaw from '../content/i18n/id/projects/slinga-flood-ews.json';
import {
  type DossierBundle,
  type DossierOverlay,
  DossierOverlaySchema,
  mergeLocalizedDossier,
  mergeLocalizedProfile,
  mergeLocalizedProject,
  type ProjectOverlay,
  ProjectOverlaySchema,
} from '../domain/i18n/localize.js';
import { sortFlagshipProjects } from '../domain/project-filter.js';
import type { FlagshipSlug, Locale, NonDefaultLocale } from '../domain/route-contract.js';
import type { FlagshipProject, Profile } from '../domain/schemas.js';

export interface LocalizedHomeData extends DossierBundle {
  readonly projects: readonly FlagshipProject[];
}

const DOSSIER_OVERLAYS: Readonly<Record<NonDefaultLocale, DossierOverlay>> = {
  id: DossierOverlaySchema.parse(idDossierRaw),
  ar: DossierOverlaySchema.parse(arDossierRaw),
};

const PROJECT_OVERLAYS: Readonly<
  Record<NonDefaultLocale, Readonly<Record<FlagshipSlug, ProjectOverlay>>>
> = {
  id: {
    'kedai-paradise-pos': ProjectOverlaySchema.parse(idKedaiRaw),
    'kharismart-android-pos': ProjectOverlaySchema.parse(idKharisMartRaw),
    mediaverse: ProjectOverlaySchema.parse(idMediaVerseRaw),
    'slinga-flood-ews': ProjectOverlaySchema.parse(idSlingaRaw),
    'k24klik-flutter-redesign': ProjectOverlaySchema.parse(idK24KlikRaw),
    'godot-gamedev-exhibition': ProjectOverlaySchema.parse(idGodotRaw),
  },
  ar: {
    'kedai-paradise-pos': ProjectOverlaySchema.parse(arKedaiRaw),
    'kharismart-android-pos': ProjectOverlaySchema.parse(arKharisMartRaw),
    mediaverse: ProjectOverlaySchema.parse(arMediaVerseRaw),
    'slinga-flood-ews': ProjectOverlaySchema.parse(arSlingaRaw),
    'k24klik-flutter-redesign': ProjectOverlaySchema.parse(arK24KlikRaw),
    'godot-gamedev-exhibition': ProjectOverlaySchema.parse(arGodotRaw),
  },
};

function sortDossierBundle(dossier: DossierBundle): DossierBundle {
  return {
    profile: dossier.profile,
    labs: sortFlagshipProjects(dossier.labs),
    benchmarks: sortFlagshipProjects(dossier.benchmarks),
    credentials: sortFlagshipProjects(dossier.credentials),
    education: sortFlagshipProjects(dossier.education),
    languages: sortFlagshipProjects(dossier.languages),
    reading: sortFlagshipProjects(dossier.reading),
    milestones: sortFlagshipProjects(dossier.milestones),
    stack: sortFlagshipProjects(dossier.stack),
  };
}

export function getDossierOverlay(locale: NonDefaultLocale): DossierOverlay {
  return DOSSIER_OVERLAYS[locale];
}

export function getProjectOverlay(locale: NonDefaultLocale, slug: FlagshipSlug): ProjectOverlay {
  return PROJECT_OVERLAYS[locale][slug];
}

export function resolveLocalizedProfile(canonical: Profile, locale: Locale): Profile {
  if (locale === 'en') {
    return canonical;
  }
  return mergeLocalizedProfile(canonical, getDossierOverlay(locale).profile, locale);
}

export function resolveLocalizedDossier(canonical: DossierBundle, locale: Locale): DossierBundle {
  const sortedCanonical = sortDossierBundle(canonical);
  if (locale === 'en') {
    return sortedCanonical;
  }
  return mergeLocalizedDossier(sortedCanonical, getDossierOverlay(locale));
}

export function resolveLocalizedProject(
  canonical: FlagshipProject,
  locale: Locale,
): FlagshipProject {
  if (locale === 'en') {
    return canonical;
  }
  return mergeLocalizedProject(canonical, getProjectOverlay(locale, canonical.slug));
}

export function resolveLocalizedProjects(
  canonicalProjects: readonly FlagshipProject[],
  locale: Locale,
): readonly FlagshipProject[] {
  const sortedCanonical = sortFlagshipProjects(canonicalProjects);
  if (locale === 'en') {
    return sortedCanonical;
  }
  return sortedCanonical.map((project) => resolveLocalizedProject(project, locale));
}

export function resolveLocalizedHomeData(
  canonical: DossierBundle,
  canonicalProjects: readonly FlagshipProject[],
  locale: Locale,
): LocalizedHomeData {
  const dossier = resolveLocalizedDossier(canonical, locale);
  const projects = resolveLocalizedProjects(canonicalProjects, locale);
  return {
    ...dossier,
    projects,
  };
}

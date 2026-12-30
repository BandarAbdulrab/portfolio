import { z } from 'zod/v4';
import { FLAGSHIP_SLUGS, NON_DEFAULT_LOCALES, type NonDefaultLocale } from '../route-contract.js';
import type {
  BenchmarkRow,
  Credential,
  Education,
  FlagshipProject,
  Language,
  Milestone,
  Profile,
  ReadingInfluence,
  StackGroup,
  SupportingLab,
} from '../schemas.js';

const NonEmptyString = z.string().trim().min(1);
const NonDefaultLocaleSchema = z.enum(NON_DEFAULT_LOCALES);

export interface DossierBundle {
  readonly profile: Profile;
  readonly labs: readonly SupportingLab[];
  readonly benchmarks: readonly BenchmarkRow[];
  readonly credentials: readonly Credential[];
  readonly education: readonly Education[];
  readonly languages: readonly Language[];
  readonly reading: readonly ReadingInfluence[];
  readonly milestones: readonly Milestone[];
  readonly stack: readonly StackGroup[];
}

export const ProfileOverlaySchema = z
  .object({
    brandName: NonEmptyString.optional(),
    legalName: NonEmptyString.optional(),
    positioning: NonEmptyString,
    tagline: NonEmptyString,
    locationCurrent: NonEmptyString,
    locationHome: NonEmptyString,
    careerGoalNear: NonEmptyString,
    careerGoalPostGrad: NonEmptyString,
    portraitAlt: NonEmptyString,
  })
  .strict();
export type ProfileOverlay = z.infer<typeof ProfileOverlaySchema>;

export const LabOverlaySchema = z
  .object({
    title: NonEmptyString,
    summary: NonEmptyString,
    thumbnailAlt: NonEmptyString.optional(),
  })
  .strict();

export const BenchmarkOverlaySchema = z
  .object({
    systemName: NonEmptyString,
    domain: NonEmptyString,
    target: NonEmptyString,
    verifiedResult: NonEmptyString,
  })
  .strict();

export const CredentialOverlaySchema = z
  .object({
    title: NonEmptyString,
    scoreOrGrade: NonEmptyString,
    issuer: NonEmptyString,
    date: NonEmptyString,
    detail: NonEmptyString.optional(),
  })
  .strict();

export const EducationOverlaySchema = z
  .object({
    institution: NonEmptyString,
    location: NonEmptyString,
    period: NonEmptyString,
    credential: NonEmptyString,
    highlight: NonEmptyString,
    details: NonEmptyString.optional(),
  })
  .strict();

export const LanguageOverlaySchema = z
  .object({
    name: NonEmptyString,
    proficiency: NonEmptyString,
    detail: NonEmptyString,
  })
  .strict();

export const ReadingOverlaySchema = z
  .object({
    title: NonEmptyString,
    authorOrRole: NonEmptyString,
  })
  .strict();

export const MilestoneOverlaySchema = z
  .object({
    period: NonEmptyString,
    location: NonEmptyString,
    title: NonEmptyString,
    summary: NonEmptyString,
  })
  .strict();

export const StackOverlaySchema = z
  .object({
    category: NonEmptyString,
  })
  .strict();

export const DossierOverlaySchema = z
  .object({
    locale: NonDefaultLocaleSchema,
    profile: ProfileOverlaySchema,
    labs: z.record(NonEmptyString, LabOverlaySchema),
    benchmarks: z.record(NonEmptyString, BenchmarkOverlaySchema),
    credentials: z.record(NonEmptyString, CredentialOverlaySchema),
    education: z.record(NonEmptyString, EducationOverlaySchema),
    languages: z.record(NonEmptyString, LanguageOverlaySchema),
    reading: z.record(NonEmptyString, ReadingOverlaySchema),
    milestones: z.record(NonEmptyString, MilestoneOverlaySchema),
    stack: z.record(NonEmptyString, StackOverlaySchema),
  })
  .strict();
export type DossierOverlay = z.infer<typeof DossierOverlaySchema>;

export const ProjectMetricOverlaySchema = z
  .object({
    label: NonEmptyString,
    value: NonEmptyString,
    context: NonEmptyString.optional(),
  })
  .strict();

export const ProjectVisualOverlaySchema = z
  .object({
    alt: NonEmptyString,
    caption: NonEmptyString,
  })
  .strict();

export const ProjectLinkOverlaySchema = z
  .object({
    label: NonEmptyString,
  })
  .strict();

export const ProjectOverlaySchema = z
  .object({
    slug: z.enum(FLAGSHIP_SLUGS),
    locale: NonDefaultLocaleSchema,
    title: NonEmptyString,
    shortTitle: NonEmptyString,
    tagline: NonEmptyString,
    yearRange: NonEmptyString,
    role: NonEmptyString,
    problem: NonEmptyString,
    architecturePoints: z.array(NonEmptyString).min(1),
    honestyNotes: z.array(NonEmptyString),
    metrics: z.array(ProjectMetricOverlaySchema).min(1),
    visuals: z.array(ProjectVisualOverlaySchema).min(1),
    links: z.array(ProjectLinkOverlaySchema).min(1),
  })
  .strict();
export type ProjectOverlay = z.infer<typeof ProjectOverlaySchema>;

function assertKeyBijection<T extends { readonly id: string }>(
  collectionName: string,
  canonicalItems: readonly T[],
  overlayMap: Readonly<Record<string, unknown>>,
): void {
  const canonicalIds = new Set(canonicalItems.map((item) => item.id));
  const overlayIds = Object.keys(overlayMap);

  for (const id of canonicalIds) {
    if (!Object.hasOwn(overlayMap, id)) {
      throw new Error(`Overlay "${collectionName}" is missing required key "${id}".`);
    }
  }

  for (const id of overlayIds) {
    if (!canonicalIds.has(id)) {
      throw new Error(`Overlay "${collectionName}" contains unknown extra key "${id}".`);
    }
  }
}

function assertOptionalParity(
  fieldPath: string,
  canonicalValue: string | undefined,
  overlayValue: string | undefined,
): void {
  const canonicalHas = canonicalValue !== undefined;
  const overlayHas = overlayValue !== undefined;
  if (canonicalHas && !overlayHas) {
    throw new Error(
      `Overlay field "${fieldPath}" is required because canonical record defines it.`,
    );
  }
  if (!canonicalHas && overlayHas) {
    throw new Error(`Overlay field "${fieldPath}" is forbidden because canonical record omits it.`);
  }
}

export function mergeLocalizedProfile(
  canonical: Profile,
  overlay: ProfileOverlay,
  locale: NonDefaultLocale,
): Profile {
  return {
    ...canonical,
    brandName: overlay.brandName ?? canonical.brandName,
    legalName: overlay.legalName ?? canonical.legalName,
    positioning: overlay.positioning,
    tagline: overlay.tagline,
    locationCurrent: overlay.locationCurrent,
    locationHome: overlay.locationHome,
    careerGoalNear: overlay.careerGoalNear,
    careerGoalPostGrad: overlay.careerGoalPostGrad,
    portraitAlt: overlay.portraitAlt,
    locale,
  };
}

export function mergeLocalizedDossier(
  canonical: DossierBundle,
  overlay: DossierOverlay,
): DossierBundle {
  assertKeyBijection('labs', canonical.labs, overlay.labs);
  assertKeyBijection('benchmarks', canonical.benchmarks, overlay.benchmarks);
  assertKeyBijection('credentials', canonical.credentials, overlay.credentials);
  assertKeyBijection('education', canonical.education, overlay.education);
  assertKeyBijection('languages', canonical.languages, overlay.languages);
  assertKeyBijection('reading', canonical.reading, overlay.reading);
  assertKeyBijection('milestones', canonical.milestones, overlay.milestones);
  assertKeyBijection('stack', canonical.stack, overlay.stack);

  const profile = mergeLocalizedProfile(canonical.profile, overlay.profile, overlay.locale);

  const labs: readonly SupportingLab[] = canonical.labs.map((lab) => {
    const patch = overlay.labs[lab.id];
    if (!patch) {
      throw new Error(`Overlay "labs" is missing required key "${lab.id}".`);
    }
    assertOptionalParity(`labs.${lab.id}.thumbnailAlt`, lab.thumbnailAlt, patch.thumbnailAlt);

    const merged: SupportingLab = {
      id: lab.id,
      order: lab.order,
      title: patch.title,
      year: lab.year,
      summary: patch.summary,
      stack: lab.stack,
      repoUrl: lab.repoUrl,
      ...(lab.liveUrl !== undefined ? { liveUrl: lab.liveUrl } : {}),
      ...(lab.videoUrl !== undefined ? { videoUrl: lab.videoUrl } : {}),
      ...(lab.thumbnailSrc !== undefined ? { thumbnailSrc: lab.thumbnailSrc } : {}),
      ...(patch.thumbnailAlt !== undefined ? { thumbnailAlt: patch.thumbnailAlt } : {}),
      ...(lab.thumbnailWidth !== undefined ? { thumbnailWidth: lab.thumbnailWidth } : {}),
      ...(lab.thumbnailHeight !== undefined ? { thumbnailHeight: lab.thumbnailHeight } : {}),
      ...(lab.cardThumbSrc !== undefined ? { cardThumbSrc: lab.cardThumbSrc } : {}),
      ...(lab.cardThumbWidth !== undefined ? { cardThumbWidth: lab.cardThumbWidth } : {}),
      ...(lab.cardThumbHeight !== undefined ? { cardThumbHeight: lab.cardThumbHeight } : {}),
      locale: overlay.locale,
    };
    return merged;
  });

  const benchmarks: readonly BenchmarkRow[] = canonical.benchmarks.map((row) => {
    const patch = overlay.benchmarks[row.id];
    if (!patch) {
      throw new Error(`Overlay "benchmarks" is missing required key "${row.id}".`);
    }
    return {
      ...row,
      systemName: patch.systemName,
      domain: patch.domain,
      target: patch.target,
      verifiedResult: patch.verifiedResult,
    };
  });

  const credentials: readonly Credential[] = canonical.credentials.map((cred) => {
    const patch = overlay.credentials[cred.id];
    if (!patch) {
      throw new Error(`Overlay "credentials" is missing required key "${cred.id}".`);
    }
    assertOptionalParity(`credentials.${cred.id}.detail`, cred.detail, patch.detail);

    const merged: Credential = {
      id: cred.id,
      order: cred.order,
      title: patch.title,
      scoreOrGrade: patch.scoreOrGrade,
      issuer: patch.issuer,
      date: patch.date,
      ...(patch.detail !== undefined ? { detail: patch.detail } : {}),
      ...(cred.verifyUrl !== undefined ? { verifyUrl: cred.verifyUrl } : {}),
    };
    return merged;
  });

  const education: readonly Education[] = canonical.education.map((edu) => {
    const patch = overlay.education[edu.id];
    if (!patch) {
      throw new Error(`Overlay "education" is missing required key "${edu.id}".`);
    }
    assertOptionalParity(`education.${edu.id}.details`, edu.details, patch.details);

    const merged: Education = {
      id: edu.id,
      order: edu.order,
      institution: patch.institution,
      location: patch.location,
      period: patch.period,
      credential: patch.credential,
      highlight: patch.highlight,
      ...(patch.details !== undefined ? { details: patch.details } : {}),
    };
    return merged;
  });

  const languages: readonly Language[] = canonical.languages.map((lang) => {
    const patch = overlay.languages[lang.id];
    if (!patch) {
      throw new Error(`Overlay "languages" is missing required key "${lang.id}".`);
    }
    return {
      ...lang,
      name: patch.name,
      proficiency: patch.proficiency,
      detail: patch.detail,
    };
  });

  const reading: readonly ReadingInfluence[] = canonical.reading.map((entry) => {
    const patch = overlay.reading[entry.id];
    if (!patch) {
      throw new Error(`Overlay "reading" is missing required key "${entry.id}".`);
    }
    return {
      ...entry,
      title: patch.title,
      authorOrRole: patch.authorOrRole,
    };
  });

  const milestones: readonly Milestone[] = canonical.milestones.map((milestone) => {
    const patch = overlay.milestones[milestone.id];
    if (!patch) {
      throw new Error(`Overlay "milestones" is missing required key "${milestone.id}".`);
    }
    return {
      ...milestone,
      period: patch.period,
      location: patch.location,
      title: patch.title,
      summary: patch.summary,
    };
  });

  const stack: readonly StackGroup[] = canonical.stack.map((group) => {
    const patch = overlay.stack[group.id];
    if (!patch) {
      throw new Error(`Overlay "stack" is missing required key "${group.id}".`);
    }
    return {
      ...group,
      category: patch.category,
    };
  });

  return {
    profile,
    labs,
    benchmarks,
    credentials,
    education,
    languages,
    reading,
    milestones,
    stack,
  };
}

function assertArrayLengthParity(
  slug: string,
  fieldName: string,
  canonicalItems: readonly unknown[],
  overlayItems: readonly unknown[],
): void {
  if (overlayItems.length !== canonicalItems.length) {
    throw new Error(
      `Project overlay "${slug}" ${fieldName} length mismatch: expected ${canonicalItems.length}, got ${overlayItems.length}.`,
    );
  }
}

export function mergeLocalizedProject(
  canonical: FlagshipProject,
  overlay: ProjectOverlay,
): FlagshipProject {
  if (overlay.slug !== canonical.slug) {
    throw new Error(
      `Project overlay slug mismatch: expected "${canonical.slug}", got "${overlay.slug}".`,
    );
  }

  assertArrayLengthParity(
    canonical.slug,
    'architecturePoints',
    canonical.architecturePoints,
    overlay.architecturePoints,
  );
  assertArrayLengthParity(
    canonical.slug,
    'honestyNotes',
    canonical.honestyNotes,
    overlay.honestyNotes,
  );
  assertArrayLengthParity(canonical.slug, 'metrics', canonical.metrics, overlay.metrics);
  assertArrayLengthParity(canonical.slug, 'visuals', canonical.visuals, overlay.visuals);
  assertArrayLengthParity(canonical.slug, 'links', canonical.links, overlay.links);

  const metrics = canonical.metrics.map((metric, idx) => {
    const patch = overlay.metrics[idx];
    if (!patch) {
      throw new Error(`Project overlay "${canonical.slug}" missing metrics[${idx}].`);
    }
    assertOptionalParity(
      `projects.${canonical.slug}.metrics[${idx}].context`,
      metric.context,
      patch.context,
    );
    return {
      label: patch.label,
      value: patch.value,
      ...(patch.context !== undefined ? { context: patch.context } : {}),
    };
  });

  const visuals = canonical.visuals.map((visual, idx) => {
    const patch = overlay.visuals[idx];
    if (!patch) {
      throw new Error(`Project overlay "${canonical.slug}" missing visuals[${idx}].`);
    }
    return {
      ...visual,
      alt: patch.alt,
      caption: patch.caption,
    };
  });

  const links = canonical.links.map((link, idx) => {
    const patch = overlay.links[idx];
    if (!patch) {
      throw new Error(`Project overlay "${canonical.slug}" missing links[${idx}].`);
    }
    return {
      ...link,
      label: patch.label,
    };
  });

  return {
    ...canonical,
    title: overlay.title,
    shortTitle: overlay.shortTitle,
    tagline: overlay.tagline,
    yearRange: overlay.yearRange,
    role: overlay.role,
    problem: overlay.problem,
    architecturePoints: [...overlay.architecturePoints],
    honestyNotes: [...overlay.honestyNotes],
    metrics,
    visuals,
    links,
    locale: overlay.locale,
  };
}

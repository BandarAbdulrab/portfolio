import { z } from 'zod/v4';
import {
  CANONICAL_ORIGIN,
  CV_PDF_ROUTE,
  FLAGSHIP_SLUGS,
  type Locale,
  PROJECT_CATEGORIES,
  projectOgPath,
  RESUME_PDF_ROUTE,
  SUPPORTED_LOCALES,
} from './route-contract.js';

const NonEmptyString = z.string().trim().min(1);
const HttpsUrl = z.url({ protocol: /^https$/, error: 'External links must use https://' });
const LocalImagePath = z
  .string()
  .trim()
  .refine((value) => value.startsWith('/images/'), {
    message: 'Visual src must be a local /images/ path',
  });

export const LocaleSchema = z.enum(SUPPORTED_LOCALES);
export type { Locale };

export const EmailCipherPayloadSchema = z
  .object({
    xorKey: z.int().min(1).max(255),
    offset: z.int().min(1).max(127),
    userCodes: z.array(z.int()).min(1),
    domainCodes: z.array(z.int()).min(1),
  })
  .strict();

export const ProjectMetricSchema = z
  .object({
    label: NonEmptyString,
    value: NonEmptyString,
    context: NonEmptyString.optional(),
  })
  .strict();
export type ProjectMetric = z.infer<typeof ProjectMetricSchema>;

export const ProjectVisualKindSchema = z.enum(['screenshot', 'photo', 'diagram', 'chart']);
export type ProjectVisualKind = z.infer<typeof ProjectVisualKindSchema>;

export const ProjectVisualSchema = z
  .object({
    src: LocalImagePath,
    alt: NonEmptyString,
    caption: NonEmptyString,
    width: z.int().positive(),
    height: z.int().positive(),
    kind: ProjectVisualKindSchema,
    cardThumbSrc: LocalImagePath.optional(),
    cardThumbWidth: z.int().positive().optional(),
    cardThumbHeight: z.int().positive().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasAnyThumb =
      data.cardThumbSrc !== undefined ||
      data.cardThumbWidth !== undefined ||
      data.cardThumbHeight !== undefined;
    if (hasAnyThumb) {
      if (data.cardThumbSrc === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['cardThumbSrc'],
          message: 'cardThumbSrc is required when cardThumb dimensions are set',
        });
      }
      if (data.cardThumbWidth === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['cardThumbWidth'],
          message: 'cardThumbWidth is required when cardThumbSrc is set',
        });
      }
      if (data.cardThumbHeight === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['cardThumbHeight'],
          message: 'cardThumbHeight is required when cardThumbSrc is set',
        });
      }
    }
  });
export type ProjectVisual = z.infer<typeof ProjectVisualSchema>;

export const ProjectLinkKindSchema = z.enum(['github', 'live', 'figma', 'releases', 'manuscript']);
export type ProjectLinkKind = z.infer<typeof ProjectLinkKindSchema>;

export const ProjectLinkSchema = z
  .object({
    label: NonEmptyString,
    href: HttpsUrl,
    kind: ProjectLinkKindSchema,
  })
  .strict();
export type ProjectLink = z.infer<typeof ProjectLinkSchema>;

export const FlagshipProjectSchema = z
  .object({
    slug: z.enum(FLAGSHIP_SLUGS),
    order: z.int().min(1).max(20),
    title: NonEmptyString,
    shortTitle: NonEmptyString,
    tagline: NonEmptyString,
    category: z.enum(PROJECT_CATEGORIES),
    yearRange: NonEmptyString,
    role: NonEmptyString,
    problem: NonEmptyString,
    architecturePoints: z.array(NonEmptyString).min(1),
    honestyNotes: z.array(NonEmptyString),
    stack: z.array(NonEmptyString).min(1),
    metrics: z.array(ProjectMetricSchema).min(1),
    visuals: z.array(ProjectVisualSchema).min(1),
    links: z.array(ProjectLinkSchema).min(1),
    ogImagePath: NonEmptyString,
    locale: LocaleSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const expectedOgPath = projectOgPath(data.slug);
    if (data.ogImagePath !== expectedOgPath) {
      ctx.addIssue({
        code: 'custom',
        path: ['ogImagePath'],
        message: `ogImagePath must equal ${expectedOgPath}`,
      });
    }
  });
export type FlagshipProject = z.infer<typeof FlagshipProjectSchema>;

export const SupportingLabSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(50),
    title: NonEmptyString,
    year: NonEmptyString,
    summary: NonEmptyString,
    stack: z.array(NonEmptyString).min(1),
    repoUrl: HttpsUrl,
    liveUrl: HttpsUrl.optional(),
    videoUrl: HttpsUrl.optional(),
    thumbnailSrc: LocalImagePath.optional(),
    thumbnailAlt: NonEmptyString.optional(),
    thumbnailWidth: z.int().positive().optional(),
    thumbnailHeight: z.int().positive().optional(),
    cardThumbSrc: LocalImagePath.optional(),
    cardThumbWidth: z.int().positive().optional(),
    cardThumbHeight: z.int().positive().optional(),
    locale: LocaleSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.thumbnailSrc !== undefined) {
      if (data.thumbnailAlt === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['thumbnailAlt'],
          message: 'thumbnailAlt is required when thumbnailSrc is set',
        });
      }
      if (data.thumbnailWidth === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['thumbnailWidth'],
          message: 'thumbnailWidth is required when thumbnailSrc is set',
        });
      }
      if (data.thumbnailHeight === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['thumbnailHeight'],
          message: 'thumbnailHeight is required when thumbnailSrc is set',
        });
      }
    }
    const hasAnyCardThumb =
      data.cardThumbSrc !== undefined ||
      data.cardThumbWidth !== undefined ||
      data.cardThumbHeight !== undefined;
    if (hasAnyCardThumb) {
      if (data.cardThumbSrc === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['cardThumbSrc'],
          message: 'cardThumbSrc is required when cardThumb dimensions are set',
        });
      }
      if (data.cardThumbWidth === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['cardThumbWidth'],
          message: 'cardThumbWidth is required when cardThumbSrc is set',
        });
      }
      if (data.cardThumbHeight === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['cardThumbHeight'],
          message: 'cardThumbHeight is required when cardThumbSrc is set',
        });
      }
    }
  });
export type SupportingLab = z.infer<typeof SupportingLabSchema>;

export const BenchmarkRowSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(50),
    systemName: NonEmptyString,
    domain: NonEmptyString,
    target: NonEmptyString,
    verifiedResult: NonEmptyString,
    projectSlug: z.enum(FLAGSHIP_SLUGS).nullable(),
  })
  .strict();
export type BenchmarkRow = z.infer<typeof BenchmarkRowSchema>;

export const CredentialSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(50),
    title: NonEmptyString,
    scoreOrGrade: NonEmptyString,
    issuer: NonEmptyString,
    date: NonEmptyString,
    detail: NonEmptyString.optional(),
    verifyUrl: HttpsUrl.optional(),
  })
  .strict();
export type Credential = z.infer<typeof CredentialSchema>;

export const EducationSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(20),
    institution: NonEmptyString,
    location: NonEmptyString,
    period: NonEmptyString,
    credential: NonEmptyString,
    highlight: NonEmptyString,
    details: NonEmptyString.optional(),
  })
  .strict();
export type Education = z.infer<typeof EducationSchema>;

export const LanguageSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(20),
    name: NonEmptyString,
    proficiency: NonEmptyString,
    detail: NonEmptyString,
  })
  .strict();
export type Language = z.infer<typeof LanguageSchema>;

export const ReadingInfluenceSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(20),
    kind: z.enum(['book', 'mentor']),
    title: NonEmptyString,
    authorOrRole: NonEmptyString,
    url: HttpsUrl.optional(),
  })
  .strict();
export type ReadingInfluence = z.infer<typeof ReadingInfluenceSchema>;

export const MilestoneSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(20),
    period: NonEmptyString,
    location: NonEmptyString,
    title: NonEmptyString,
    summary: NonEmptyString,
  })
  .strict();
export type Milestone = z.infer<typeof MilestoneSchema>;

export const StackGroupSchema = z
  .object({
    id: NonEmptyString,
    order: z.int().min(1).max(20),
    category: NonEmptyString,
    items: z.array(NonEmptyString).min(1),
  })
  .strict();
export type StackGroup = z.infer<typeof StackGroupSchema>;

export const ProfileSchema = z
  .object({
    id: z.literal('bandar-abdulrab'),
    brandName: NonEmptyString,
    legalName: NonEmptyString,
    positioning: NonEmptyString,
    tagline: NonEmptyString,
    locationCurrent: NonEmptyString,
    locationHome: NonEmptyString,
    careerGoalNear: NonEmptyString,
    careerGoalPostGrad: NonEmptyString,
    canonicalOrigin: z.literal(CANONICAL_ORIGIN),
    githubUrl: HttpsUrl,
    linkedinUrl: HttpsUrl,
    portfolioRepoUrl: HttpsUrl,
    resumePdfPath: z.literal(RESUME_PDF_ROUTE),
    cvPdfPath: z.literal(CV_PDF_ROUTE),
    portraitSrc: LocalImagePath,
    portraitAlt: NonEmptyString,
    portraitWidth: z.int().positive(),
    portraitHeight: z.int().positive(),
    contactCipher: EmailCipherPayloadSchema,
    locale: LocaleSchema.optional(),
  })
  .strict();
export type Profile = z.infer<typeof ProfileSchema>;

export const CommandGroupSchema = z.enum(['Projects', 'Sections', 'Documents', 'Links', 'Actions']);
export type CommandGroup = z.infer<typeof CommandGroupSchema>;

export const CommandActionTypeSchema = z.enum([
  'navigate',
  'external',
  'download',
  'copy-email',
  'toggle-theme',
]);
export type CommandActionType = z.infer<typeof CommandActionTypeSchema>;

export const CommandItemSchema = z
  .object({
    id: NonEmptyString,
    label: NonEmptyString,
    subtitle: NonEmptyString,
    group: CommandGroupSchema,
    actionType: CommandActionTypeSchema,
    target: NonEmptyString,
    keywords: z.array(NonEmptyString),
  })
  .strict();
export type CommandItem = z.infer<typeof CommandItemSchema>;

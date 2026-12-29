import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import {
  BenchmarkRowSchema,
  CredentialSchema,
  EducationSchema,
  FlagshipProjectSchema,
  LanguageSchema,
  MilestoneSchema,
  ProfileSchema,
  ReadingInfluenceSchema,
  StackGroupSchema,
  SupportingLabSchema,
} from './domain/schemas.js';

const projects = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/projects' }),
  schema: FlagshipProjectSchema,
});

const profile = defineCollection({
  loader: file('src/content/profile.json'),
  schema: ProfileSchema,
});

const labs = defineCollection({
  loader: file('src/content/labs.json'),
  schema: SupportingLabSchema,
});

const benchmarks = defineCollection({
  loader: file('src/content/benchmarks.json'),
  schema: BenchmarkRowSchema,
});

const credentials = defineCollection({
  loader: file('src/content/credentials.json'),
  schema: CredentialSchema,
});

const education = defineCollection({
  loader: file('src/content/education.json'),
  schema: EducationSchema,
});

const languages = defineCollection({
  loader: file('src/content/languages.json'),
  schema: LanguageSchema,
});

const reading = defineCollection({
  loader: file('src/content/reading.json'),
  schema: ReadingInfluenceSchema,
});

const milestones = defineCollection({
  loader: file('src/content/milestones.json'),
  schema: MilestoneSchema,
});

const stack = defineCollection({
  loader: file('src/content/stack.json'),
  schema: StackGroupSchema,
});

export const collections = {
  projects,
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

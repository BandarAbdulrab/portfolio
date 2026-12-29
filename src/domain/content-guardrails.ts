import { containsRawEmail } from './contact-cipher.js';
import type { FlagshipProject } from './schemas.js';

export interface GuardrailViolation {
  readonly rule: string;
  readonly source: string;
  readonly detail: string;
}

interface BannedPatternRule {
  readonly rule: string;
  readonly pattern: RegExp;
  readonly detail: string;
}

const BANNED_CONTENT_RULES: readonly BannedPatternRule[] = [
  {
    rule: 'banned-academy-football',
    pattern: /\b(?:academy\s+football|football\s+academy)\b/i,
    detail: 'Excluded topic: Academy football experience must not appear in portfolio content',
  },
  {
    rule: 'banned-middle-school',
    pattern: /\b(?:middle\s+school|junior\s+high)\b/i,
    detail: 'Excluded topic: Middle school background must not appear in portfolio content',
  },
  {
    rule: 'banned-hs-leadership',
    pattern: /\b(?:class\s+leader|broadcasting)\b/i,
    detail: 'Excluded topic: High school Class Leader / Broadcasting must not appear',
  },
  {
    rule: 'banned-hour-of-code',
    pattern: /\bhour\s+of\s+code\b/i,
    detail: 'Excluded topic: Hour of Code must not appear in portfolio content',
  },
  {
    rule: 'banned-iferp',
    pattern: /\biferp\b/i,
    detail: 'Excluded topic: 2020 IFERP webinars must not appear in portfolio content',
  },
  {
    rule: 'banned-unread-book',
    pattern: /the\s+plant\s+was\s+never\s+the\s+problem/i,
    detail: 'Excluded book: unread title must not be listed',
  },
  {
    rule: 'banned-dead-domain',
    pattern: /kedaiparadise\.my\.id/i,
    detail: 'Dead temporary URL kedaiparadise.my.id must never be linked or referenced',
  },
  {
    rule: 'banned-phone-number',
    pattern: /(?:\+62|\+966)[\s.-]?\d(?:[\s.-]?\d){7,12}\b/,
    detail: 'Private phone numbers must remain strictly inside career PDFs',
  },
  {
    rule: 'banned-os-path',
    pattern: /(?:[A-Za-z]:\\Users\\|\/Users\/[A-Za-z0-9._-]+\/|file:\/\/\/)/,
    detail: 'Local operating system file paths must never appear in public content',
  },
];

const UNPUBLISHED_MANUSCRIPT_PHRASE = /unpublished\s+coursework\s+technical\s+manuscript/i;
const FALSE_PUBLICATION_CLAIM = /\bpublished\s+in\s+jurnal\s+surya\s+informatika\b/i;

export function scanTextForGuardrailViolations(
  text: string,
  source: string,
): readonly GuardrailViolation[] {
  const violations: GuardrailViolation[] = [];

  for (const entry of BANNED_CONTENT_RULES) {
    if (entry.pattern.test(text)) {
      violations.push({
        rule: entry.rule,
        source,
        detail: entry.detail,
      });
    }
  }

  if (containsRawEmail(text)) {
    violations.push({
      rule: 'banned-raw-email',
      source,
      detail: 'Raw email address literal detected; use contactCipher instead',
    });
  }

  return violations;
}

export function validateSlingaManuscriptHonesty(
  project: FlagshipProject,
): readonly GuardrailViolation[] {
  if (project.slug !== 'slinga-flood-ews') {
    return [];
  }

  const violations: GuardrailViolation[] = [];
  const manuscriptLinks = project.links.filter((link) => link.kind === 'manuscript');
  const manuscriptText = [
    ...manuscriptLinks.map((link) => link.label),
    ...project.honestyNotes,
  ].join('\n');

  if (!UNPUBLISHED_MANUSCRIPT_PHRASE.test(manuscriptText)) {
    violations.push({
      rule: 'slinga-manuscript-honesty-required',
      source: project.slug,
      detail:
        'Slinga Flood EWS must explicitly label the 6-page IMRaD PDF as an unpublished coursework technical manuscript',
    });
  }

  const fullProjectText = [
    project.title,
    project.tagline,
    project.problem,
    ...project.architecturePoints,
    ...project.honestyNotes,
    ...project.links.map((link) => link.label),
  ].join('\n');

  if (FALSE_PUBLICATION_CLAIM.test(fullProjectText)) {
    violations.push({
      rule: 'slinga-false-publication-claim',
      source: project.slug,
      detail: 'Slinga Flood EWS must never claim publication in Jurnal Surya Informatika',
    });
  }

  return violations;
}

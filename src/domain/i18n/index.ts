import type { Locale } from '../route-contract.js';
import { arCopy } from './ar.js';
import { enCopy } from './en.js';
import { idCopy } from './id.js';
import type { CountFormat, SectionHeadingCopy, UiCopy } from './types.js';

export type { CountFormat, SectionHeadingCopy, UiCopy };
export { arCopy, enCopy, idCopy };

export const UI_COPY_BY_LOCALE: Readonly<Record<Locale, UiCopy>> = {
  en: enCopy,
  id: idCopy,
  ar: arCopy,
};

export function getUiCopy(locale: Locale): UiCopy {
  return UI_COPY_BY_LOCALE[locale];
}

const ARABIC_SCRIPT_REGEX = /[\u0600-\u06FF]/;

export function isPureLtrToken(value: string): boolean {
  return !ARABIC_SCRIPT_REGEX.test(value);
}

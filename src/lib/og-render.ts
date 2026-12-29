import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori, { type SatoriOptions } from 'satori';
import { OG_HEIGHT, OG_WIDTH, type SatoriNode } from '../domain/og-template.js';

const FONTS_DIR = path.resolve(process.cwd(), 'src/assets/fonts');

let cachedFontsPromise: Promise<SatoriOptions['fonts']> | null = null;

function loadSatoriFonts(): Promise<SatoriOptions['fonts']> {
  if (!cachedFontsPromise) {
    cachedFontsPromise = Promise.all([
      readFile(path.join(FONTS_DIR, 'instrument-serif-latin-400-normal.woff')),
      readFile(path.join(FONTS_DIR, 'plus-jakarta-sans-latin-400-normal.woff')),
      readFile(path.join(FONTS_DIR, 'plus-jakarta-sans-latin-600-normal.woff')),
      readFile(path.join(FONTS_DIR, 'jetbrains-mono-latin-400-normal.woff')),
      readFile(path.join(FONTS_DIR, 'jetbrains-mono-latin-500-normal.woff')),
    ]).then(([instrumentSerif400, jakarta400, jakarta600, mono400, mono500]) => [
      { name: 'Instrument Serif', data: instrumentSerif400, weight: 400, style: 'normal' },
      { name: 'Plus Jakarta Sans', data: jakarta400, weight: 400, style: 'normal' },
      { name: 'Plus Jakarta Sans', data: jakarta600, weight: 600, style: 'normal' },
      { name: 'JetBrains Mono', data: mono400, weight: 400, style: 'normal' },
      { name: 'JetBrains Mono', data: mono500, weight: 500, style: 'normal' },
    ]);
  }
  return cachedFontsPromise;
}

export async function renderOgPng(cardNode: SatoriNode): Promise<Uint8Array<ArrayBuffer>> {
  const fonts = await loadSatoriFonts();
  const svg = await satori(cardNode as unknown as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts,
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_WIDTH },
  });
  return new Uint8Array(resvg.render().asPng());
}

import { getCollection } from 'astro:content';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import type { APIRoute } from 'astro';
import satori, { type SatoriOptions } from 'satori';
import { buildHomeOgCard, OG_HEIGHT, OG_WIDTH } from '../domain/og-template.js';

const FONTS_DIR = path.resolve(process.cwd(), 'src/assets/fonts');

async function loadSatoriFonts(): Promise<SatoriOptions['fonts']> {
  const [instrumentSerif400, jakarta400, jakarta600, mono400, mono500] = await Promise.all([
    readFile(path.join(FONTS_DIR, 'instrument-serif-latin-400-normal.woff')),
    readFile(path.join(FONTS_DIR, 'plus-jakarta-sans-latin-400-normal.woff')),
    readFile(path.join(FONTS_DIR, 'plus-jakarta-sans-latin-600-normal.woff')),
    readFile(path.join(FONTS_DIR, 'jetbrains-mono-latin-400-normal.woff')),
    readFile(path.join(FONTS_DIR, 'jetbrains-mono-latin-500-normal.woff')),
  ]);

  return [
    { name: 'Instrument Serif', data: instrumentSerif400, weight: 400, style: 'normal' },
    { name: 'Plus Jakarta Sans', data: jakarta400, weight: 400, style: 'normal' },
    { name: 'Plus Jakarta Sans', data: jakarta600, weight: 600, style: 'normal' },
    { name: 'JetBrains Mono', data: mono400, weight: 400, style: 'normal' },
    { name: 'JetBrains Mono', data: mono500, weight: 500, style: 'normal' },
  ];
}

export const GET: APIRoute = async () => {
  const [profileEntries, projectEntries, fonts] = await Promise.all([
    getCollection('profile'),
    getCollection('projects'),
    loadSatoriFonts(),
  ]);

  const profile = profileEntries[0]?.data;
  if (!profile) {
    throw new Error('Missing profile entry in src/content/profile.json');
  }

  const cardNode = buildHomeOgCard(profile, projectEntries.length);
  const svg = await satori(cardNode as unknown as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts,
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_WIDTH },
  });
  const pngBytes = new Uint8Array(resvg.render().asPng());

  return new Response(pngBytes, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
};

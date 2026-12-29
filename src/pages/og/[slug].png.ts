import { getCollection } from 'astro:content';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import type { APIRoute, GetStaticPaths } from 'astro';
import satori, { type SatoriOptions } from 'satori';
import { buildProjectOgCard, OG_HEIGHT, OG_WIDTH } from '../../domain/og-template.js';
import type { FlagshipProject, Profile } from '../../domain/schemas.js';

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

interface OgRouteProps {
  readonly project: FlagshipProject;
  readonly profile: Profile;
}

export const getStaticPaths: GetStaticPaths = async () => {
  const [projectEntries, profileEntries] = await Promise.all([
    getCollection('projects'),
    getCollection('profile'),
  ]);

  const profile = profileEntries[0]?.data;
  if (!profile) {
    throw new Error('Missing profile entry in src/content/profile.json');
  }

  return projectEntries.map((entry) => ({
    params: { slug: entry.data.slug },
    props: {
      project: entry.data,
      profile,
    } satisfies OgRouteProps,
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { project, profile } = props as OgRouteProps;
  const fonts = await loadSatoriFonts();

  const cardNode = buildProjectOgCard(project, profile);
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

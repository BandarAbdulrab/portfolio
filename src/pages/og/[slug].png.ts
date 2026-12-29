import { getCollection } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';
import { buildProjectOgCard } from '../../domain/og-template.js';
import type { FlagshipProject, Profile } from '../../domain/schemas.js';
import { renderOgPng } from '../../lib/og-render.js';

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
  const cardNode = buildProjectOgCard(project, profile);
  const pngBytes = await renderOgPng(cardNode);

  return new Response(pngBytes, {
    headers: {
      'Content-Type': 'image/png',
    },
  });
};

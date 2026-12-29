import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { buildHomeOgCard } from '../domain/og-template.js';
import { renderOgPng } from '../lib/og-render.js';

export const GET: APIRoute = async () => {
  const [profileEntries, projectEntries, labEntries] = await Promise.all([
    getCollection('profile'),
    getCollection('projects'),
    getCollection('labs'),
  ]);

  const profile = profileEntries[0]?.data;
  if (!profile) {
    throw new Error('Missing profile entry in src/content/profile.json');
  }

  const cardNode = buildHomeOgCard(profile, projectEntries.length, labEntries.length);
  const pngBytes = await renderOgPng(cardNode);

  return new Response(pngBytes, {
    headers: {
      'Content-Type': 'image/png',
    },
  });
};

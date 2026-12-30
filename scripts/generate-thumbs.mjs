import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const IMAGES_DIR = path.join(ROOT, 'public/images');
const THUMBS_DIR = path.join(IMAGES_DIR, 'thumbs');

/**
 * Deterministic homepage card thumbnail specs.
 * Full-resolution source files in public/images/ stay untouched for case-study pages & Lightbox zoom.
 */
const THUMB_SPECS = [
  // 5 Flagship Systems cards (aspect-[16/10] -> 800x500 crisp at 1.5x-2x DPR inside ~520px card)
  { file: 'kedai-dashboard.webp', width: 800, height: 500, fit: 'cover', position: 'centre' },
  { file: 'kharismart-handover.webp', width: 800, height: 500, fit: 'cover', position: 'centre' },
  { file: 'slinga-exhibition.webp', width: 800, height: 500, fit: 'cover', position: 'centre' },
  { file: 'k24klik-live-app.webp', width: 800, height: 500, fit: 'cover', position: 'centre' },
  { file: 'godot-breachpoint.webp', width: 800, height: 500, fit: 'cover', position: 'centre' },
  // 2 Supporting Labs thumbnails (rendered inside ~250px md:col-span-3 column, preserve natural ratio)
  { file: 'security-stego.webp', width: 600, height: null, fit: 'inside', position: 'centre' },
  { file: 'habit-dashboard.webp', width: 600, height: null, fit: 'inside', position: 'centre' },
];

await mkdir(THUMBS_DIR, { recursive: true });

let totalBefore = 0;
let totalAfter = 0;

for (const spec of THUMB_SPECS) {
  const inputPath = path.join(IMAGES_DIR, spec.file);
  const outputPath = path.join(THUMBS_DIR, spec.file);
  const beforeSize = (await stat(inputPath)).size;
  totalBefore += beforeSize;

  const pipeline = sharp(inputPath).resize({
    width: spec.width,
    ...(spec.height !== null ? { height: spec.height } : {}),
    fit: spec.fit,
    position: spec.position,
    withoutEnlargement: true,
  });

  const info = await pipeline
    .webp({ quality: 78, effort: 6, smartSubsample: true })
    .toFile(outputPath);

  totalAfter += info.size;
  const pct = (((beforeSize - info.size) / beforeSize) * 100).toFixed(1);
  console.log(
    `${spec.file.padEnd(28)} ${info.width}x${info.height}  ${(beforeSize / 1024).toFixed(1).padStart(5)} KiB -> ${(info.size / 1024).toFixed(1).padStart(5)} KiB  (-${pct}%)`,
  );
}

const totalSaved = totalBefore - totalAfter;
console.log(
  `\nTOTAL: ${(totalBefore / 1024).toFixed(1)} KiB -> ${(totalAfter / 1024).toFixed(1)} KiB (saved ${(totalSaved / 1024).toFixed(1)} KiB / -${((totalSaved / totalBefore) * 100).toFixed(1)}%)`,
);

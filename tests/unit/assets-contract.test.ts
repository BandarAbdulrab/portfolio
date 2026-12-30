import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { scanTextForGuardrailViolations } from '../../src/domain/content-guardrails.js';
import { CV_PDF_ROUTE, RESUME_PDF_ROUTE } from '../../src/domain/route-contract.js';
import {
  FlagshipProjectSchema,
  ProfileSchema,
  SupportingLabSchema,
} from '../../src/domain/schemas.js';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');

interface WebpMetadata {
  width: number;
  height: number;
  hasExif: boolean;
  hasXmp: boolean;
}

interface ImageReference {
  src: string;
  width: number;
  height: number;
  sourceFile: string;
}

function parseWebpMetadata(buf: Buffer, label: string): WebpMetadata {
  if (buf.length < 30) {
    throw new Error(`${label}: WebP file too small (${buf.length} bytes)`);
  }
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error(`${label}: invalid RIFF/WEBP magic header`);
  }

  let width = 0;
  let height = 0;
  let hasExif = false;
  let hasXmp = false;

  let offset = 12;
  while (offset + 8 <= buf.length) {
    const fourcc = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    const payloadStart = offset + 8;

    if (payloadStart + chunkSize > buf.length) {
      break;
    }

    if (fourcc === 'EXIF') {
      hasExif = true;
    } else if (fourcc === 'XMP ') {
      hasXmp = true;
    } else if (fourcc === 'VP8X' && chunkSize >= 10) {
      width = 1 + buf.readUIntLE(payloadStart + 4, 3);
      height = 1 + buf.readUIntLE(payloadStart + 7, 3);
    } else if (fourcc === 'VP8L' && width === 0 && chunkSize >= 5) {
      if (buf[payloadStart] !== 0x2f) {
        throw new Error(`${label}: invalid VP8L signature byte`);
      }
      const bits = buf.readUInt32LE(payloadStart + 1);
      width = (bits & 0x3fff) + 1;
      height = ((bits >> 14) & 0x3fff) + 1;
    } else if (fourcc === 'VP8 ' && width === 0 && chunkSize >= 10) {
      if (
        buf[payloadStart + 3] !== 0x9d ||
        buf[payloadStart + 4] !== 0x01 ||
        buf[payloadStart + 5] !== 0x2a
      ) {
        throw new Error(`${label}: invalid VP8 keyframe start code`);
      }
      width = buf.readUInt16LE(payloadStart + 6) & 0x3fff;
      height = buf.readUInt16LE(payloadStart + 8) & 0x3fff;
    }

    offset = payloadStart + chunkSize + (chunkSize % 2);
  }

  if (width <= 0 || height <= 0) {
    throw new Error(`${label}: failed to decode WebP width/height`);
  }

  return { width, height, hasExif, hasXmp };
}

function parseSvgDimensions(svgText: string, label: string) {
  const viewBoxMatch = svgText.match(/\bviewBox="0\s+0\s+(\d+)\s+(\d+)"/);
  const widthMatch = svgText.match(/<svg\b[^>]*\bwidth="(\d+)"/);
  const heightMatch = svgText.match(/<svg\b[^>]*\bheight="(\d+)"/);

  if (!viewBoxMatch || !widthMatch || !heightMatch) {
    throw new Error(`${label}: missing explicit viewBox, width, or height on root <svg>`);
  }

  return {
    viewBoxWidth: Number(viewBoxMatch[1]),
    viewBoxHeight: Number(viewBoxMatch[2]),
    width: Number(widthMatch[1]),
    height: Number(heightMatch[1]),
  };
}

async function readJsonFile<T>(relativePath: string): Promise<T> {
  const raw = await readFile(path.join(ROOT, relativePath), 'utf8');
  return JSON.parse(raw) as T;
}

async function collectAllImageReferences(): Promise<{
  readonly fullRes: ImageReference[];
  readonly cardThumbs: ImageReference[];
}> {
  const fullRes: ImageReference[] = [];
  const cardThumbs: ImageReference[] = [];

  const profileEntries = await readJsonFile<unknown[]>('src/content/profile.json');
  const profile = ProfileSchema.parse(profileEntries[0]);
  fullRes.push({
    src: profile.portraitSrc,
    width: profile.portraitWidth,
    height: profile.portraitHeight,
    sourceFile: 'src/content/profile.json',
  });

  const labEntries = await readJsonFile<unknown[]>('src/content/labs.json');
  for (const rawLab of labEntries) {
    const lab = SupportingLabSchema.parse(rawLab);
    if (lab.thumbnailSrc && lab.thumbnailWidth !== undefined && lab.thumbnailHeight !== undefined) {
      fullRes.push({
        src: lab.thumbnailSrc,
        width: lab.thumbnailWidth,
        height: lab.thumbnailHeight,
        sourceFile: `src/content/labs.json#${lab.id}`,
      });
    }
    if (lab.cardThumbSrc && lab.cardThumbWidth !== undefined && lab.cardThumbHeight !== undefined) {
      cardThumbs.push({
        src: lab.cardThumbSrc,
        width: lab.cardThumbWidth,
        height: lab.cardThumbHeight,
        sourceFile: `src/content/labs.json#${lab.id}[cardThumb]`,
      });
    }
  }

  const projectsDir = path.join(ROOT, 'src/content/projects');
  const projectFiles = (await readdir(projectsDir)).filter((f) => f.endsWith('.json')).sort();
  for (const fileName of projectFiles) {
    const rawProject = await readJsonFile<unknown>(`src/content/projects/${fileName}`);
    const project = FlagshipProjectSchema.parse(rawProject);
    for (const visual of project.visuals) {
      fullRes.push({
        src: visual.src,
        width: visual.width,
        height: visual.height,
        sourceFile: `src/content/projects/${fileName}`,
      });
      if (
        visual.cardThumbSrc &&
        visual.cardThumbWidth !== undefined &&
        visual.cardThumbHeight !== undefined
      ) {
        cardThumbs.push({
          src: visual.cardThumbSrc,
          width: visual.cardThumbWidth,
          height: visual.cardThumbHeight,
          sourceFile: `src/content/projects/${fileName}[cardThumb]`,
        });
      }
    }
  }

  return { fullRes, cardThumbs };
}

describe('media & document asset contracts (Slice 2)', () => {
  it('verifies both career PDFs exist with valid %PDF- headers, %%EOF trailers, and sane byte sizes', async () => {
    const pdfRoutes = [RESUME_PDF_ROUTE, CV_PDF_ROUTE];

    for (const route of pdfRoutes) {
      const diskPath = path.join(PUBLIC_DIR, route.slice(1));
      const buf = await readFile(diskPath);

      expect(buf.subarray(0, 5).toString('ascii'), `${route} magic header`).toBe('%PDF-');
      const tail = buf.subarray(Math.max(0, buf.length - 1024)).toString('latin1');
      expect(tail, `${route} EOF marker`).toContain('%%EOF');
      expect(buf.length, `${route} minimum size`).toBeGreaterThan(10_000);
      expect(buf.length, `${route} maximum size`).toBeLessThan(5_000_000);
    }
  });

  it('verifies every /images/*.webp referenced in content has valid RIFF/WEBP bytes, stripped metadata, size cap, and exact dimension parity', async () => {
    const { fullRes: refs, cardThumbs } = await collectAllImageReferences();
    const webpRefs = refs.filter((ref) => ref.src.endsWith('.webp'));
    const svgRefs = refs.filter((ref) => ref.src.endsWith('.svg'));

    expect(webpRefs).toHaveLength(15);
    expect(svgRefs).toHaveLength(2);

    const diskEntries = await readdir(path.join(PUBLIC_DIR, 'images'), { withFileTypes: true });
    const diskImages = diskEntries
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
    const referencedNames = refs.map((ref) => path.basename(ref.src)).sort();
    expect(diskImages).toEqual(referencedNames);

    for (const ref of webpRefs) {
      const diskPath = path.join(PUBLIC_DIR, ref.src.slice(1));
      const buf = await readFile(diskPath);

      expect(buf.length, `${ref.src} minimum bytes`).toBeGreaterThan(1_000);
      expect(buf.length, `${ref.src} 500 KiB optimization cap`).toBeLessThanOrEqual(500_000);

      const meta = parseWebpMetadata(buf, ref.src);
      expect(meta.hasExif, `${ref.src} must have stripped EXIF`).toBe(false);
      expect(meta.hasXmp, `${ref.src} must have stripped XMP`).toBe(false);
      expect(meta.width, `${ref.src} width parity with ${ref.sourceFile}`).toBe(ref.width);
      expect(meta.height, `${ref.src} height parity with ${ref.sourceFile}`).toBe(ref.height);
    }

    // Verify all 7 homepage card thumbnails under public/images/thumbs/
    expect(cardThumbs).toHaveLength(7);
    const diskThumbs = (await readdir(path.join(PUBLIC_DIR, 'images/thumbs'))).sort();
    const referencedThumbs = cardThumbs.map((ref) => path.basename(ref.src)).sort();
    expect(diskThumbs).toEqual(referencedThumbs);

    for (const thumb of cardThumbs) {
      expect(thumb.src, `${thumb.sourceFile} must live under /images/thumbs/`).toMatch(
        /^\/images\/thumbs\/[a-z0-9-]+\.webp$/,
      );
      const diskPath = path.join(PUBLIC_DIR, thumb.src.slice(1));
      const buf = await readFile(diskPath);

      expect(buf.length, `${thumb.src} minimum bytes`).toBeGreaterThan(1_000);
      expect(buf.length, `${thumb.src} 45 KiB homepage thumb budget`).toBeLessThanOrEqual(46_080);

      const meta = parseWebpMetadata(buf, thumb.src);
      expect(meta.hasExif, `${thumb.src} must have stripped EXIF`).toBe(false);
      expect(meta.hasXmp, `${thumb.src} must have stripped XMP`).toBe(false);
      expect(meta.width, `${thumb.src} width parity with ${thumb.sourceFile}`).toBe(thumb.width);
      expect(meta.height, `${thumb.src} height parity with ${thumb.sourceFile}`).toBe(thumb.height);
    }
  });

  it('verifies bespoke editorial SVG plates are valid, accessible, dimension-exact, guardrail-clean, and strictly CSP Option A compliant', async () => {
    const { fullRes: refs } = await collectAllImageReferences();
    const svgRefs = refs.filter((ref) => ref.src.endsWith('.svg'));

    expect(svgRefs.map((r) => r.src).sort()).toEqual([
      '/images/k24klik-system-plate.svg',
      '/images/mediaverse-architecture.svg',
    ]);

    for (const ref of svgRefs) {
      const diskPath = path.join(PUBLIC_DIR, ref.src.slice(1));
      const svgText = await readFile(diskPath, 'utf8');

      expect(svgText, `${ref.src} root svg + xmlns`).toMatch(
        /<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/,
      );
      expect(svgText, `${ref.src} closing svg tag`).toContain('</svg>');
      expect(svgText, `${ref.src} accessible role="img"`).toMatch(/<svg\b[^>]*\brole="img"/);
      expect(svgText, `${ref.src} accessible <title>`).toMatch(/<title>[^<]+<\/title>/);

      const dims = parseSvgDimensions(svgText, ref.src);
      expect(dims.width, `${ref.src} width parity`).toBe(ref.width);
      expect(dims.height, `${ref.src} height parity`).toBe(ref.height);
      expect(dims.viewBoxWidth, `${ref.src} viewBox width parity`).toBe(ref.width);
      expect(dims.viewBoxHeight, `${ref.src} viewBox height parity`).toBe(ref.height);

      // Strict CSP Option A & SVG security invariants (zero inline styles, zero scripts/handlers/external refs)
      expect(svgText, `${ref.src} forbids inline style="..."`).not.toMatch(/\bstyle\s*=/i);
      expect(svgText, `${ref.src} forbids <style> tags`).not.toMatch(/<style\b/i);
      expect(svgText, `${ref.src} forbids <script> tags`).not.toMatch(/<script\b/i);
      expect(svgText, `${ref.src} forbids inline on*= handlers`).not.toMatch(/\bon[a-z]+\s*=/i);
      expect(svgText, `${ref.src} forbids <foreignObject>`).not.toMatch(/<foreignObject\b/i);
      expect(svgText, `${ref.src} forbids external http(s) refs`).not.toMatch(
        /\b(?:href|xlink:href|src)\s*=\s*["']https?:/i,
      );

      const guardrailViolations = scanTextForGuardrailViolations(svgText, ref.src);
      expect(guardrailViolations, `${ref.src} content guardrails`).toEqual([]);
    }
  });

  it('includes a standalone SIL OFL 1.1 notice covering all committed .woff Satori font files (MED-01)', async () => {
    const fontsDir = path.join(ROOT, 'src/assets/fonts');
    const diskEntries = await readdir(fontsDir);
    const woffFiles = diskEntries.filter((name) => name.endsWith('.woff')).sort();
    expect(woffFiles).toHaveLength(5);

    const noticePath = path.join(fontsDir, 'OFL-LICENSES.txt');
    const noticeText = await readFile(noticePath, 'utf8');

    expect(noticeText).toContain('SIL OPEN FONT LICENSE Version 1.1');
    expect(noticeText).toContain('The Instrument Serif Project Authors');
    expect(noticeText).toContain('The Plus Jakarta Sans Project Authors');
    expect(noticeText).toContain('The JetBrains Mono Project Authors');

    for (const fontFile of woffFiles) {
      expect(noticeText, `OFL-LICENSES.txt must inventory ${fontFile}`).toContain(fontFile);
    }

    expect(scanTextForGuardrailViolations(noticeText, 'src/assets/fonts/OFL-LICENSES.txt')).toEqual(
      [],
    );
  });

  it('rejects portrait or lab records missing image dimensions under Zod 4 strict schemas', async () => {
    const profileEntries = await readJsonFile<Record<string, unknown>[]>(
      'src/content/profile.json',
    );
    const {
      portraitWidth: _pw,
      portraitHeight: _ph,
      ...profileMissingDims
    } = profileEntries[0] ?? {};
    expect(ProfileSchema.safeParse(profileMissingDims).success).toBe(false);

    const labEntries = await readJsonFile<Record<string, unknown>[]>('src/content/labs.json');
    const labWithThumb = labEntries.find((item) => typeof item.thumbnailSrc === 'string');
    expect(labWithThumb).toBeDefined();
    if (labWithThumb) {
      const { thumbnailWidth: _tw, thumbnailHeight: _th, ...labMissingDims } = labWithThumb;
      expect(SupportingLabSchema.safeParse(labMissingDims).success).toBe(false);

      const labPartialCardThumb = {
        ...labWithThumb,
        cardThumbSrc: '/images/thumbs/security-stego.webp',
        cardThumbWidth: undefined,
        cardThumbHeight: undefined,
      };
      expect(SupportingLabSchema.safeParse(labPartialCardThumb).success).toBe(false);
    }

    const sampleProject = await readJsonFile<Record<string, unknown>>(
      'src/content/projects/kedai-paradise-pos.json',
    );
    const visuals = sampleProject.visuals as Record<string, unknown>[];
    const brokenProject = {
      ...sampleProject,
      visuals: [
        {
          ...visuals[0],
          cardThumbSrc: '/images/thumbs/kedai-dashboard.webp',
          cardThumbWidth: undefined,
          cardThumbHeight: undefined,
        },
        ...visuals.slice(1),
      ],
    };
    expect(FlagshipProjectSchema.safeParse(brokenProject).success).toBe(false);
  });
});

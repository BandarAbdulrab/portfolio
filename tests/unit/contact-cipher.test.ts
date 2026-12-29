import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildMailtoHref,
  containsRawEmail,
  decodeEmail,
  encodeEmailParts,
  parseCipherDataset,
} from '../../src/domain/contact-cipher.js';
import { ProfileSchema } from '../../src/domain/schemas.js';

const ROOT = process.cwd();
const EXPECTED_CONTACT_SHA256 = 'adb5badc48d301b2ecfc3396cdbc40a92fcc18c31c79f81051880be7a3479437';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

async function listFilesRecursive(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFilesRecursive(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

describe('contact-cipher', () => {
  it('encodes and decodes synthetic addresses cleanly with mailto assembly', () => {
    const payload = encodeEmailParts('alice.dev', 'example.test', 73, 17);
    expect(decodeEmail(payload)).toBe('alice.dev@example.test');
    expect(buildMailtoHref(payload)).toBe('mailto:alice.dev@example.test');
    expect(buildMailtoHref(payload, 'Internship Inquiry (2027)')).toBe(
      'mailto:alice.dev@example.test?subject=Internship%20Inquiry%20(2027)',
    );
    expect(buildMailtoHref(payload, '   ')).toBe('mailto:alice.dev@example.test');
  });

  it('satisfies round-trip and non-leakage invariants across 100 deterministic property cases', () => {
    const rng = createRng(20261229);
    const localAlphabet = 'abcdefghijklmnopqrstuvwxyz0123456789._-';
    const domainAlphabet = 'abcdefghijklmnopqrstuvwxyz0123456789-';

    const randomString = (alphabet: string, minLen: number, maxLen: number): string => {
      const len = minLen + Math.floor(rng() * (maxLen - minLen + 1));
      let out = '';
      for (let i = 0; i < len; i += 1) {
        const idx = Math.floor(rng() * alphabet.length);
        out += alphabet[idx] ?? 'a';
      }
      return out;
    };

    for (let i = 0; i < 100; i += 1) {
      const localPart = `a${randomString(localAlphabet, 3, 14)}z`;
      const domainPart = `${randomString(domainAlphabet, 3, 10)}.${randomString('abcdefghijklmnopqrstuvwxyz', 2, 4)}`;
      const xorKey = 1 + Math.floor(rng() * 255);
      const offset = 1 + Math.floor(rng() * 127);

      const payload = encodeEmailParts(localPart, domainPart, xorKey, offset);
      const decoded = decodeEmail(payload);
      expect(decoded).toBe(`${localPart}@${domainPart}`);

      const serialized = JSON.stringify(payload);
      expect(containsRawEmail(serialized)).toBe(false);
      expect(serialized).not.toContain(localPart);
      expect(serialized).not.toContain(domainPart);
      expect(serialized).not.toContain('@');
    }
  });

  it('rejects invalid cipher inputs and parameters', () => {
    expect(() => encodeEmailParts('', 'example.test')).toThrow();
    expect(() => encodeEmailParts('alice', '')).toThrow();
    expect(() => encodeEmailParts('alice@bad', 'example.test')).toThrow();
    expect(() => encodeEmailParts('alice', 'bad@example.test')).toThrow();
    expect(() => encodeEmailParts('alice', 'no-dot')).toThrow();
    expect(() => encodeEmailParts('alíce', 'example.test')).toThrow();
    expect(() => encodeEmailParts('alice', 'example.test', 0, 19)).toThrow();
    expect(() => encodeEmailParts('alice', 'example.test', 256, 19)).toThrow();
    expect(() => encodeEmailParts('alice', 'example.test', 90, 0)).toThrow();
    expect(() => encodeEmailParts('alice', 'example.test', 90, 128)).toThrow();
    expect(() =>
      decodeEmail({ xorKey: 0, offset: 19, userCodes: [1], domainCodes: [1] }),
    ).toThrow();
    expect(() =>
      decodeEmail({ xorKey: 90, offset: 19, userCodes: [], domainCodes: [1] }),
    ).toThrow();
  });

  it('parses cipher datasets strictly and rejects malformed or out-of-range tokens', () => {
    const encoded = encodeEmailParts('alice.dev', 'example.test', 73, 17);
    const parsed = parseCipherDataset({
      cipherXor: String(encoded.xorKey),
      cipherOffset: String(encoded.offset),
      cipherUser: encoded.userCodes.join(','),
      cipherDomain: encoded.domainCodes.join(','),
    });
    expect(parsed).toEqual(encoded);

    // Rejects partial/corrupted tokens (must not silently filter out NaN)
    expect(
      parseCipherDataset({
        cipherXor: '73',
        cipherOffset: '17',
        cipherUser: `${encoded.userCodes[0]},corrupted,${encoded.userCodes[1]}`,
        cipherDomain: encoded.domainCodes.join(','),
      }),
    ).toBeNull();

    // Rejects trailing garbage like "73abc" or out-of-range bounds
    expect(
      parseCipherDataset({
        cipherXor: '73abc',
        cipherOffset: '17',
        cipherUser: encoded.userCodes.join(','),
        cipherDomain: encoded.domainCodes.join(','),
      }),
    ).toBeNull();
    expect(
      parseCipherDataset({
        cipherXor: '0',
        cipherOffset: '17',
        cipherUser: encoded.userCodes.join(','),
        cipherDomain: encoded.domainCodes.join(','),
      }),
    ).toBeNull();
    expect(
      parseCipherDataset({
        cipherXor: '73',
        cipherOffset: '128',
        cipherUser: encoded.userCodes.join(','),
        cipherDomain: encoded.domainCodes.join(','),
      }),
    ).toBeNull();
  });

  it('detects raw email strings accurately without false positives on scoped packages or URLs', () => {
    expect(containsRawEmail('Contact me at alice@example.com today')).toBe(true);
    expect(containsRawEmail('ALICE.DEV+1@SUB.EXAMPLE.CO.ID')).toBe(true);
    expect(containsRawEmail("import tailwindcss from '@tailwindcss/vite';")).toBe(false);
    expect(containsRawEmail('https://github.com/BandarAbdulrab')).toBe(false);
    expect(containsRawEmail('No email here @ all')).toBe(false);
  });

  it('decodes profile.json contactCipher to the exact expected SHA-256 digest with zero raw email in src/', async () => {
    const profileRaw = await readFile(path.join(ROOT, 'src/content/profile.json'), 'utf8');
    expect(containsRawEmail(profileRaw)).toBe(false);

    const parsedList = JSON.parse(profileRaw) as unknown[];
    expect(Array.isArray(parsedList)).toBe(true);
    expect(parsedList).toHaveLength(1);

    const profile = ProfileSchema.parse(parsedList[0]);
    const decoded = decodeEmail(profile.contactCipher);
    const digest = createHash('sha256').update(decoded).digest('hex');

    expect(digest).toBe(EXPECTED_CONTACT_SHA256);
    expect(containsRawEmail(decoded)).toBe(true);

    const srcFiles = await listFilesRecursive(path.join(ROOT, 'src'));
    for (const filePath of srcFiles) {
      const content = await readFile(filePath, 'utf8');
      expect(
        containsRawEmail(content),
        `Raw email address detected in ${path.relative(ROOT, filePath)}`,
      ).toBe(false);
    }
  });
});

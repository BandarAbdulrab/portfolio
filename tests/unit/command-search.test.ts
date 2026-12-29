import { describe, expect, it } from 'vitest';
import {
  normalizeSearchText,
  scoreCommandItem,
  searchCommandItems,
} from '../../src/domain/command-search.js';
import type { CommandItem } from '../../src/domain/schemas.js';

const SAMPLE_ITEMS: readonly CommandItem[] = [
  {
    id: 'proj-kedai',
    label: 'Kedai Paradise POS',
    subtitle: 'Full-Stack Web & Security — PHP 8.2, MySQL 3NF, 3-Pool Financial Control',
    group: 'Projects',
    actionType: 'navigate',
    target: '/projects/kedai-paradise-pos',
    keywords: ['php', 'mysql', 'pos', 'finance', 'owasp', 'lighthouse'],
  },
  {
    id: 'proj-kharismart',
    label: 'KharisMart Android POS',
    subtitle: 'Native Android (Kotlin) — Offline-First Jetpack Compose & Room SQLite',
    group: 'Projects',
    actionType: 'navigate',
    target: '/projects/kharismart-android-pos',
    keywords: ['kotlin', 'android', 'compose', 'room', 'pos', 'barcode'],
  },
  {
    id: 'proj-mediaverse',
    label: 'MediaVerse',
    subtitle: 'Cloud & DevOps — Docker Compose, Nginx, Jellyfin, S3 Rclone FUSE',
    group: 'Projects',
    actionType: 'navigate',
    target: '/projects/mediaverse',
    keywords: ['docker', 'nginx', 's3', 'cloudflare', 'ssl', 'k6'],
  },
  {
    id: 'doc-resume',
    label: 'Resume',
    subtitle: 'Download 1-Page Engineering Resume (PDF)',
    group: 'Documents',
    actionType: 'download',
    target: '/docs/Bandar_Abdulrab_Resume.pdf',
    keywords: ['pdf', 'cv', 'career', 'hire'],
  },
  {
    id: 'action-copy-email',
    label: 'Copy Email Address',
    subtitle: 'Copy bot-safe contact email to clipboard',
    group: 'Actions',
    actionType: 'copy-email',
    target: 'copy-email',
    keywords: ['contact', 'mail', 'reach', 'hire'],
  },
];

describe('command-search', () => {
  it('normalizes whitespace, casing, and punctuation safely', () => {
    expect(normalizeSearchText('  KharisMart — Android (Kotlin)!  ')).toBe(
      'kharismart android kotlin',
    );
    expect(normalizeSearchText('   \t\n  ')).toBe('');
    expect(normalizeSearchText('C++ / ESP32-S3')).toBe('c++ esp32 s3');
  });

  it('returns all items in original order for empty or whitespace queries and respects limit', () => {
    const all = searchCommandItems(SAMPLE_ITEMS, '   ');
    expect(all.map((r) => r.item.id)).toEqual(SAMPLE_ITEMS.map((i) => i.id));
    expect(all.every((r) => r.score > 0)).toBe(true);

    const limited = searchCommandItems(SAMPLE_ITEMS, '', 2);
    expect(limited).toHaveLength(2);
    expect(limited.map((r) => r.item.id)).toEqual(['proj-kedai', 'proj-kharismart']);

    expect(searchCommandItems(SAMPLE_ITEMS, 'pos', 0)).toEqual([]);
    expect(searchCommandItems(SAMPLE_ITEMS, 'pos', -5)).toEqual([]);
  });

  it('ranks exact > prefix > word > substring > keyword/subtitle matches deterministically', () => {
    const items: readonly CommandItem[] = [
      {
        id: 'subtitle-only',
        label: 'System Diagnostics',
        subtitle: 'Inspect media pipelines',
        group: 'Actions',
        actionType: 'navigate',
        target: '/#diagnostics',
        keywords: ['inspect'],
      },
      {
        id: 'keyword-only',
        label: 'Cloud Streaming',
        subtitle: 'Self-hosted edge platform',
        group: 'Projects',
        actionType: 'navigate',
        target: '/projects/mediaverse',
        keywords: ['media', 'docker'],
      },
      {
        id: 'substring',
        label: 'Hypermedia Index',
        subtitle: 'REST hypermedia exploration',
        group: 'Sections',
        actionType: 'navigate',
        target: '/#hypermedia',
        keywords: [],
      },
      {
        id: 'word-boundary',
        label: 'Open Media Lab',
        subtitle: 'Lab entry',
        group: 'Sections',
        actionType: 'navigate',
        target: '/#labs',
        keywords: [],
      },
      {
        id: 'prefix',
        label: 'MediaVerse',
        subtitle: 'Cloud & DevOps',
        group: 'Projects',
        actionType: 'navigate',
        target: '/projects/mediaverse',
        keywords: [],
      },
      {
        id: 'exact',
        label: 'Media',
        subtitle: 'Exact label',
        group: 'Sections',
        actionType: 'navigate',
        target: '/#media',
        keywords: [],
      },
    ];

    const ranked = searchCommandItems(items, 'media');
    expect(ranked.map((r) => r.item.id)).toEqual([
      'exact',
      'prefix',
      'word-boundary',
      'substring',
      'keyword-only',
      'subtitle-only',
    ]);
  });

  it('enforces multi-token AND semantics across label, subtitle, keywords, and group', () => {
    const kotlinPos = searchCommandItems(SAMPLE_ITEMS, 'kotlin pos');
    expect(kotlinPos.map((r) => r.item.id)).toEqual(['proj-kharismart']);

    const dockerProjects = searchCommandItems(SAMPLE_ITEMS, 'projects docker');
    expect(dockerProjects.map((r) => r.item.id)).toEqual(['proj-mediaverse']);

    const disjoint = searchCommandItems(SAMPLE_ITEMS, 'kotlin docker');
    expect(disjoint).toEqual([]);
  });

  it('handles adversarial, Unicode, punctuation, and long queries without throwing', () => {
    const adversarialQueries = [
      '',
      '   ',
      '!!!???///---',
      'معرض الألعاب 4',
      'x'.repeat(500),
      'pos   kotlin   android   compose',
      '__proto__ constructor toString',
      'a b c d e f g h i j',
    ];

    for (const query of adversarialQueries) {
      const results = searchCommandItems(SAMPLE_ITEMS, query);
      expect(results.length).toBeLessThanOrEqual(SAMPLE_ITEMS.length);
      for (let i = 0; i < results.length; i += 1) {
        const current = results[i];
        expect(current).toBeDefined();
        expect(current?.score).toBeGreaterThan(0);
        if (i > 0) {
          const prev = results[i - 1];
          expect(prev?.score ?? 0).toBeGreaterThanOrEqual(current?.score ?? 0);
        }
      }
    }

    expect(scoreCommandItem(SAMPLE_ITEMS[0] as CommandItem, 'zzz-no-match')).toBe(0);
    // Non-empty symbol-only queries must yield empty state, never all items
    expect(scoreCommandItem(SAMPLE_ITEMS[0] as CommandItem, '!!!???///---')).toBe(0);
    expect(searchCommandItems(SAMPLE_ITEMS, '!!!???///---')).toEqual([]);
    expect(searchCommandItems(SAMPLE_ITEMS, '@@@')).toEqual([]);
  });

  it('normalizes Arabic diacritics, tatweel, hamza, ta marbuta, and alef maqsura for search', () => {
    expect(normalizeSearchText('السِّيرَةُ الذَّاتِيَّةُ')).toBe('السيره الذاتيه');
    expect(normalizeSearchText('الســـيرة الذاتية')).toBe('السيره الذاتيه');
    expect(normalizeSearchText('إدارة أنظمة الآلة على مستوى')).toBe('اداره انظمه الاله علي مستوي');

    const arabicItems: readonly CommandItem[] = [
      {
        id: 'ar-systems',
        label: '01 / الأنظمة الرئيسية',
        subtitle: 'ستة أنظمة متكاملة بقياسات حقيقية',
        group: 'Sections',
        actionType: 'navigate',
        target: '/ar#systems',
        keywords: ['الأنظمة', 'المشاريع', 'الأقسام'],
      },
      {
        id: 'ar-resume',
        label: 'السيرة المختصرة (صفحة واحدة) PDF (EN)',
        subtitle: 'تنزيل السيرة الهندسية المختصرة باللغة الإنجليزية',
        group: 'Documents',
        actionType: 'download',
        target: '/docs/Bandar_Abdulrab_Resume.pdf',
        keywords: ['السيرة', 'المستندات', 'pdf'],
      },
      {
        id: 'ar-email',
        label: 'نسخ البريد الإلكتروني',
        subtitle: 'فك تشفير ونسخ البريد الإلكتروني الآمن',
        group: 'Actions',
        actionType: 'copy-email',
        target: 'copy-email',
        keywords: ['بريد', 'تواصل', 'الإجراءات'],
      },
    ];

    expect(searchCommandItems(arabicItems, 'انظمه')[0]?.item.id).toBe('ar-systems');
    expect(searchCommandItems(arabicItems, 'سيره')[0]?.item.id).toBe('ar-resume');
    expect(searchCommandItems(arabicItems, 'الكتروني')[0]?.item.id).toBe('ar-email');
    expect(searchCommandItems(arabicItems, 'اجراءات')[0]?.item.id).toBe('ar-email');
  });

  it('satisfies idempotency and diacritic/tatweel invariance across deterministic Arabic fuzzing', () => {
    const baseWords = ['الأنظمة', 'السيرة', 'الإلكتروني', 'المشاريع', 'المستوى', 'إدارة', 'الآلة'];
    const diacritics = ['\u064E', '\u064F', '\u0650', '\u0651', '\u0652', '\u064B', '\u0670'];
    const tatweel = '\u0640';

    let seed = 1337;
    const nextRand = (): number => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed;
    };

    for (let i = 0; i < 50; i += 1) {
      const word = baseWords[i % baseWords.length] ?? 'الأنظمة';
      let decorated = '';
      for (const ch of word) {
        decorated += ch;
        if (nextRand() % 2 === 0) {
          decorated += diacritics[nextRand() % diacritics.length] ?? '';
        }
        if (nextRand() % 3 === 0) {
          decorated += tatweel;
        }
      }

      const cleanBase = normalizeSearchText(word);
      const cleanDecorated = normalizeSearchText(decorated);
      expect(cleanDecorated).toBe(cleanBase);
      expect(normalizeSearchText(cleanDecorated)).toBe(cleanDecorated);
    }
  });
});

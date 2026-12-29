import type { FlagshipProject, Profile } from './schemas.js';

export const OG_WIDTH = 1200 as const;
export const OG_HEIGHT = 630 as const;

export type SatoriStyle = Readonly<Record<string, string | number>>;
export type SatoriChild = SatoriNode | string | number;

export interface SatoriNode {
  readonly type: string;
  readonly props: {
    readonly style?: SatoriStyle;
    readonly children?: SatoriChild | readonly SatoriChild[];
  };
}

export interface PngHeaderInfo {
  readonly isPng: boolean;
  readonly isIhdr: boolean;
  readonly width: number;
  readonly height: number;
}

const PNG_SIGNATURE = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const PALETTE = {
  bgCanvas: '#111116',
  bgSurface: '#181820',
  borderHairline: '#2C2C3C',
  textPrimary: '#ECEAF2',
  textSecondary: '#B2AEC4',
  textMuted: '#9691AA',
  accentText: '#B69EFF',
  accentSolid: '#6941E6',
  statusVerified: '#6EE7B7',
} as const;

function el(
  type: string,
  style: SatoriStyle,
  children?: SatoriChild | readonly SatoriChild[],
): SatoriNode {
  return children === undefined ? { type, props: { style } } : { type, props: { style, children } };
}

export function parsePngDimensions(bytes: Uint8Array): PngHeaderInfo {
  if (bytes.byteLength < 24) {
    return { isPng: false, isIhdr: false, width: 0, height: 0 };
  }

  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (bytes[i] !== PNG_SIGNATURE[i]) {
      return { isPng: false, isIhdr: false, width: 0, height: 0 };
    }
  }

  const chunkType = String.fromCharCode(
    bytes[12] ?? 0,
    bytes[13] ?? 0,
    bytes[14] ?? 0,
    bytes[15] ?? 0,
  );
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return {
    isPng: true,
    isIhdr: chunkType === 'IHDR',
    width: view.getUint32(16, false),
    height: view.getUint32(20, false),
  };
}

function buildReceiptCell(
  label: string,
  value: string,
  highlight: boolean,
  withStartBorder: boolean,
): SatoriNode {
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      flex: 1,
      paddingTop: 18,
      paddingBottom: 18,
      paddingLeft: 22,
      paddingRight: 22,
      ...(withStartBorder ? { borderLeft: `1px solid ${PALETTE.borderHairline}` } : {}),
    },
    [
      el(
        'div',
        {
          display: 'flex',
          fontFamily: 'JetBrains Mono',
          fontSize: 13,
          fontWeight: 500,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: PALETTE.textMuted,
        },
        label,
      ),
      el(
        'div',
        {
          display: 'flex',
          marginTop: 8,
          fontFamily: 'JetBrains Mono',
          fontSize: 19,
          fontWeight: 500,
          color: highlight ? PALETTE.statusVerified : PALETTE.textPrimary,
        },
        value,
      ),
    ],
  );
}

export function buildHomeOgCard(profile: Profile, flagshipCount: number, labCount = 5): SatoriNode {
  const canonicalHost = new URL(profile.canonicalOrigin).host;
  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      width: OG_WIDTH,
      height: OG_HEIGHT,
      backgroundColor: PALETTE.bgCanvas,
      color: PALETTE.textPrimary,
      fontFamily: 'Plus Jakarta Sans',
    },
    [
      el('div', {
        display: 'flex',
        width: '100%',
        height: 6,
        backgroundColor: PALETTE.accentSolid,
      }),
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flex: 1,
          paddingTop: 48,
          paddingBottom: 48,
          paddingLeft: 60,
          paddingRight: 60,
        },
        [
          el(
            'div',
            {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 18,
              borderBottom: `1px solid ${PALETTE.borderHairline}`,
            },
            [
              el(
                'div',
                {
                  display: 'flex',
                  fontFamily: 'JetBrains Mono',
                  fontSize: 15,
                  fontWeight: 500,
                  letterSpacing: '0.12em',
                  color: PALETTE.accentText,
                },
                'SYSTEMS DOSSIER  ·  PURBALINGGA  /  JEDDAH',
              ),
              el(
                'div',
                {
                  display: 'flex',
                  fontFamily: 'JetBrains Mono',
                  fontSize: 15,
                  fontWeight: 400,
                  color: PALETTE.textMuted,
                },
                canonicalHost,
              ),
            ],
          ),
          el(
            'div',
            {
              display: 'flex',
              flexDirection: 'column',
              paddingTop: 16,
              paddingBottom: 16,
            },
            [
              el(
                'div',
                {
                  display: 'flex',
                  fontFamily: 'Instrument Serif',
                  fontSize: 82,
                  fontWeight: 400,
                  lineHeight: 1.04,
                  color: PALETTE.textPrimary,
                },
                profile.brandName,
              ),
              el(
                'div',
                {
                  display: 'flex',
                  marginTop: 14,
                  fontFamily: 'Plus Jakarta Sans',
                  fontSize: 24,
                  fontWeight: 600,
                  color: PALETTE.accentText,
                },
                'Software & Systems Engineer',
              ),
              el(
                'div',
                {
                  display: 'flex',
                  marginTop: 12,
                  maxWidth: 980,
                  fontFamily: 'Plus Jakarta Sans',
                  fontSize: 22,
                  fontWeight: 400,
                  lineHeight: 1.44,
                  color: PALETTE.textSecondary,
                },
                profile.tagline,
              ),
            ],
          ),
          el(
            'div',
            {
              display: 'flex',
              flexDirection: 'row',
              width: '100%',
              backgroundColor: PALETTE.bgSurface,
              border: `1px solid ${PALETTE.borderHairline}`,
              borderRadius: 6,
            },
            [
              buildReceiptCell(
                'Shipped Systems',
                `${flagshipCount} Flagship · ${labCount} Labs`,
                false,
                false,
              ),
              buildReceiptCell('Verified Baseline', 'GPA 3.78 · EF SET C2', true, true),
              buildReceiptCell('Core Domains', 'Web · Android · Cloud · ML', false, true),
            ],
          ),
        ],
      ),
    ],
  );
}

function formatFooterStack(stack: readonly string[], maxChars = 54): string {
  const chosen: string[] = [];
  for (const item of stack) {
    const candidate = chosen.length === 0 ? item : `${chosen.join('  ·  ')}  ·  ${item}`;
    if (chosen.length >= 2 && candidate.length > maxChars) {
      break;
    }
    chosen.push(item);
    if (chosen.length >= 4) {
      break;
    }
  }
  return chosen.join('  ·  ');
}

export function buildProjectOgCard(project: FlagshipProject, profile: Profile): SatoriNode {
  const dossierCode = String(project.order).padStart(2, '0');
  const topMetrics = project.metrics.slice(0, 3);
  const stackLine = formatFooterStack(project.stack);
  const titleFontSize = project.title.length > 54 ? 52 : 58;
  const canonicalHost = new URL(profile.canonicalOrigin).host;

  return el(
    'div',
    {
      display: 'flex',
      flexDirection: 'column',
      width: OG_WIDTH,
      height: OG_HEIGHT,
      backgroundColor: PALETTE.bgCanvas,
      color: PALETTE.textPrimary,
      fontFamily: 'Plus Jakarta Sans',
    },
    [
      el('div', {
        display: 'flex',
        width: '100%',
        height: 6,
        backgroundColor: PALETTE.accentSolid,
      }),
      el(
        'div',
        {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flex: 1,
          paddingTop: 44,
          paddingBottom: 42,
          paddingLeft: 60,
          paddingRight: 60,
        },
        [
          el(
            'div',
            {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingBottom: 18,
              borderBottom: `1px solid ${PALETTE.borderHairline}`,
            },
            [
              el(
                'div',
                {
                  display: 'flex',
                  fontFamily: 'JetBrains Mono',
                  fontSize: 15,
                  fontWeight: 500,
                  letterSpacing: '0.1em',
                  color: PALETTE.accentText,
                },
                `DOSSIER ${dossierCode}  ·  ${project.category.toUpperCase()}`,
              ),
              el(
                'div',
                {
                  display: 'flex',
                  fontFamily: 'JetBrains Mono',
                  fontSize: 15,
                  fontWeight: 400,
                  color: PALETTE.textMuted,
                },
                `${profile.brandName}  ·  ${project.yearRange}`,
              ),
            ],
          ),
          el(
            'div',
            {
              display: 'flex',
              flexDirection: 'column',
              paddingTop: 12,
              paddingBottom: 12,
            },
            [
              el(
                'div',
                {
                  display: 'flex',
                  fontFamily: 'Instrument Serif',
                  fontSize: titleFontSize,
                  fontWeight: 400,
                  lineHeight: 1.08,
                  color: PALETTE.textPrimary,
                },
                project.title,
              ),
              el(
                'div',
                {
                  display: 'flex',
                  marginTop: 14,
                  maxWidth: 1040,
                  fontFamily: 'Plus Jakarta Sans',
                  fontSize: 21,
                  fontWeight: 400,
                  lineHeight: 1.42,
                  color: PALETTE.textSecondary,
                },
                project.tagline,
              ),
            ],
          ),
          el(
            'div',
            {
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            },
            [
              el(
                'div',
                {
                  display: 'flex',
                  flexDirection: 'row',
                  width: '100%',
                  backgroundColor: PALETTE.bgSurface,
                  border: `1px solid ${PALETTE.borderHairline}`,
                  borderRadius: 6,
                },
                topMetrics.map((metric, index) =>
                  buildReceiptCell(metric.label, metric.value, index === 0, index > 0),
                ),
              ),
              el(
                'div',
                {
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 24,
                  paddingTop: 14,
                  borderTop: `1px solid ${PALETTE.borderHairline}`,
                },
                [
                  el(
                    'div',
                    {
                      display: 'flex',
                      fontFamily: 'JetBrains Mono',
                      fontSize: 14,
                      fontWeight: 400,
                      color: PALETTE.textMuted,
                    },
                    stackLine,
                  ),
                  el(
                    'div',
                    {
                      display: 'flex',
                      flexShrink: 0,
                      fontFamily: 'JetBrains Mono',
                      fontSize: 14,
                      fontWeight: 500,
                      color: PALETTE.accentText,
                    },
                    `${canonicalHost}/projects/${project.slug}`,
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    ],
  );
}

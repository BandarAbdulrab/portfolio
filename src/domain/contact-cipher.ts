export interface EmailCipherPayload {
  readonly xorKey: number;
  readonly offset: number;
  readonly userCodes: readonly number[];
  readonly domainCodes: readonly number[];
}

const PRINTABLE_ASCII_REGEX = /^[\x21-\x7e]+$/;
const RAW_EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+\b/;

function assertValidCipherParams(xorKey: number, offset: number): void {
  if (!Number.isInteger(xorKey) || xorKey < 1 || xorKey > 255) {
    throw new RangeError('xorKey must be an integer between 1 and 255');
  }
  if (!Number.isInteger(offset) || offset < 1 || offset > 127) {
    throw new RangeError('offset must be an integer between 1 and 127');
  }
}

function encodeAsciiPart(part: string, xorKey: number, offset: number): readonly number[] {
  const codes: number[] = [];
  for (let i = 0; i < part.length; i += 1) {
    const charCode = part.charCodeAt(i);
    codes.push((charCode ^ xorKey) + offset);
  }
  return codes;
}

function decodeAsciiPart(codes: readonly number[], xorKey: number, offset: number): string {
  if (codes.length === 0) {
    throw new RangeError('Cipher code array must not be empty');
  }
  let result = '';
  for (const code of codes) {
    if (!Number.isInteger(code)) {
      throw new RangeError('Cipher code must be an integer');
    }
    const charCode = (code - offset) ^ xorKey;
    if (charCode < 0x21 || charCode > 0x7e) {
      throw new RangeError('Decoded character is outside printable ASCII range');
    }
    result += String.fromCharCode(charCode);
  }
  return result;
}

export function encodeEmailParts(
  localPart: string,
  domainPart: string,
  xorKey = 90,
  offset = 19,
): EmailCipherPayload {
  assertValidCipherParams(xorKey, offset);

  if (localPart.length === 0 || domainPart.length === 0) {
    throw new RangeError('Email local and domain parts must be non-empty');
  }
  if (localPart.includes('@') || domainPart.includes('@')) {
    throw new RangeError('Email parts must not contain @');
  }
  if (!domainPart.includes('.')) {
    throw new RangeError('Email domain part must include a dot');
  }
  if (!PRINTABLE_ASCII_REGEX.test(localPart) || !PRINTABLE_ASCII_REGEX.test(domainPart)) {
    throw new RangeError('Email parts must contain printable ASCII characters only');
  }

  return {
    xorKey,
    offset,
    userCodes: encodeAsciiPart(localPart, xorKey, offset),
    domainCodes: encodeAsciiPart(domainPart, xorKey, offset),
  };
}

export function decodeEmail(payload: EmailCipherPayload): string {
  assertValidCipherParams(payload.xorKey, payload.offset);
  const localPart = decodeAsciiPart(payload.userCodes, payload.xorKey, payload.offset);
  const domainPart = decodeAsciiPart(payload.domainCodes, payload.xorKey, payload.offset);
  return `${localPart}${String.fromCharCode(64)}${domainPart}`;
}

export function buildMailtoHref(payload: EmailCipherPayload, subject?: string): string {
  const email = decodeEmail(payload);
  const trimmedSubject = subject?.trim();
  if (trimmedSubject && trimmedSubject.length > 0) {
    return `mailto:${email}?subject=${encodeURIComponent(trimmedSubject)}`;
  }
  return `mailto:${email}`;
}

export function containsRawEmail(text: string): boolean {
  return RAW_EMAIL_REGEX.test(text);
}

export interface CipherDatasetInput {
  readonly cipherXor?: string | undefined;
  readonly cipherOffset?: string | undefined;
  readonly cipherUser?: string | undefined;
  readonly cipherDomain?: string | undefined;
}

const STRICT_INT_REGEX = /^-?\d+$/;

function parseStrictCodeList(raw: string | undefined): readonly number[] | null {
  if (!raw || raw.trim().length === 0) {
    return null;
  }
  const tokens = raw.split(',');
  const codes: number[] = [];
  for (const token of tokens) {
    const trimmed = token.trim();
    if (!STRICT_INT_REGEX.test(trimmed)) {
      return null;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isSafeInteger(parsed)) {
      return null;
    }
    codes.push(parsed);
  }
  return codes.length > 0 ? codes : null;
}

export function parseCipherDataset(dataset: CipherDatasetInput): EmailCipherPayload | null {
  const rawXor = dataset.cipherXor?.trim() ?? '';
  const rawOffset = dataset.cipherOffset?.trim() ?? '';
  if (!STRICT_INT_REGEX.test(rawXor) || !STRICT_INT_REGEX.test(rawOffset)) {
    return null;
  }

  const xorKey = Number.parseInt(rawXor, 10);
  const offset = Number.parseInt(rawOffset, 10);
  if (xorKey < 1 || xorKey > 255 || offset < 1 || offset > 127) {
    return null;
  }

  const userCodes = parseStrictCodeList(dataset.cipherUser);
  const domainCodes = parseStrictCodeList(dataset.cipherDomain);
  if (!userCodes || !domainCodes) {
    return null;
  }

  return { xorKey, offset, userCodes, domainCodes };
}

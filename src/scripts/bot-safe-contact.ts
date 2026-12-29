import { buildMailtoHref, decodeEmail, type EmailCipherPayload } from '../domain/contact-cipher.js';

export interface MailtoEventDetail {
  readonly href: string;
}

const DEFAULT_SUBJECT = 'Engineering Inquiry — bandarabdulrab.dev';
const TOAST_DURATION_MS = 4500;

function parseCodeList(raw: string | undefined): readonly number[] | null {
  if (!raw) {
    return null;
  }
  const parts = raw
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((num) => Number.isInteger(num));
  return parts.length > 0 ? parts : null;
}

function readCipherPayload(root: HTMLElement): EmailCipherPayload | null {
  const xorKey = Number.parseInt(root.dataset.cipherXor ?? '', 10);
  const offset = Number.parseInt(root.dataset.cipherOffset ?? '', 10);
  const userCodes = parseCodeList(root.dataset.cipherUser);
  const domainCodes = parseCodeList(root.dataset.cipherDomain);

  if (!Number.isInteger(xorKey) || !Number.isInteger(offset) || !userCodes || !domainCodes) {
    return null;
  }

  return { xorKey, offset, userCodes, domainCodes };
}

export function initBotSafeContact(doc: Document = document): void {
  const roots = doc.querySelectorAll<HTMLElement>('[data-contact-root]');

  for (const root of roots) {
    if (root.dataset.contactBound === 'true') {
      continue;
    }
    root.dataset.contactBound = 'true';

    const composeBtn = root.querySelector<HTMLButtonElement>('[data-contact-compose]');
    const copyBtn = root.querySelector<HTMLButtonElement>('[data-contact-copy]');
    const toastEl = root.querySelector<HTMLElement>('[data-contact-toast]');
    const copiedMessage = root.dataset.toastCopied ?? 'Email address copied to clipboard.';
    const failedMessage =
      root.dataset.toastFailed ?? 'Clipboard unavailable — use Compose Email instead.';

    let toastTimer: ReturnType<typeof setTimeout> | undefined;

    const showToast = (message: string, isError = false): void => {
      if (!toastEl) {
        return;
      }
      if (toastTimer !== undefined) {
        clearTimeout(toastTimer);
      }
      toastEl.textContent = message;
      toastEl.dataset.toastState = isError ? 'error' : 'success';
      toastTimer = setTimeout(() => {
        toastEl.textContent = '';
        delete toastEl.dataset.toastState;
        toastTimer = undefined;
      }, TOAST_DURATION_MS);
    };

    const copyDecodedEmail = async (): Promise<void> => {
      const payload = readCipherPayload(root);
      if (!payload) {
        showToast(failedMessage, true);
        return;
      }
      try {
        const address = decodeEmail(payload);
        if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
          showToast(failedMessage, true);
          return;
        }
        await navigator.clipboard.writeText(address);
        showToast(copiedMessage, false);
      } catch {
        showToast(failedMessage, true);
      }
    };

    if (composeBtn) {
      composeBtn.addEventListener('click', () => {
        const payload = readCipherPayload(root);
        if (!payload) {
          showToast(failedMessage, true);
          return;
        }
        const href = buildMailtoHref(payload, DEFAULT_SUBJECT);
        const event = new CustomEvent<MailtoEventDetail>('portfolio:mailto', {
          detail: { href },
          bubbles: true,
          cancelable: true,
        });
        const allowed = composeBtn.dispatchEvent(event);
        if (allowed) {
          window.location.assign(href);
        }
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        void copyDecodedEmail();
      });
    }

    if (doc.documentElement.dataset.contactCopyEventBound !== 'true') {
      doc.documentElement.dataset.contactCopyEventBound = 'true';
      window.addEventListener('portfolio:copy-email', () => {
        void copyDecodedEmail();
      });
    }
  }
}

if (typeof document !== 'undefined') {
  initBotSafeContact(document);
}

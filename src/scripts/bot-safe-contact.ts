import { buildMailtoHref, decodeEmail, parseCipherDataset } from '../domain/contact-cipher.js';

export interface MailtoEventDetail {
  readonly href: string;
}

const DEFAULT_SUBJECT = 'Engineering Inquiry — bandarabdulrab.dev';
const TOAST_DURATION_MS = 4500;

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
    const mailtoSubject = root.dataset.mailtoSubject?.trim() || DEFAULT_SUBJECT;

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
      const payload = parseCipherDataset(root.dataset);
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
        const payload = parseCipherDataset(root.dataset);
        if (!payload) {
          showToast(failedMessage, true);
          return;
        }
        let href: string;
        try {
          href = buildMailtoHref(payload, mailtoSubject);
        } catch {
          showToast(failedMessage, true);
          return;
        }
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
  }
}

if (typeof document !== 'undefined') {
  initBotSafeContact(document);
}

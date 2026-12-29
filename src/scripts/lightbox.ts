interface LightboxItem {
  readonly trigger: HTMLButtonElement;
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
  readonly width: number;
  readonly height: number;
  readonly kind: string;
}

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function formatCounter(index: number, total: number): string {
  const current = String(index + 1).padStart(2, '0');
  const count = String(total).padStart(2, '0');
  return `${current} / ${count}`;
}

export function initLightbox(doc: Document = document): void {
  const dialog = doc.querySelector<HTMLDialogElement>('dialog[data-lightbox-dialog]');
  if (!dialog || dialog.dataset.lightboxBound === 'true') {
    return;
  }

  const triggers = Array.from(doc.querySelectorAll<HTMLButtonElement>('[data-lightbox-trigger]'));
  if (triggers.length === 0) {
    return;
  }

  const imageEl = dialog.querySelector<HTMLImageElement>('[data-lightbox-image]');
  const captionEl = dialog.querySelector<HTMLElement>('[data-lightbox-caption]');
  const kindEl = dialog.querySelector<HTMLElement>('[data-lightbox-kind]');
  const counterEl = dialog.querySelector<HTMLElement>('[data-lightbox-counter]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-close]');
  const prevBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-prev]');
  const nextBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-next]');

  if (!imageEl || !captionEl) {
    return;
  }

  dialog.dataset.lightboxBound = 'true';

  const items: LightboxItem[] = triggers
    .map((trigger) => ({
      trigger,
      src: trigger.dataset.lightboxSrc ?? '',
      alt: trigger.dataset.lightboxAlt ?? '',
      caption: trigger.dataset.lightboxCaption ?? '',
      width: parsePositiveInt(trigger.dataset.lightboxWidth, 1200),
      height: parsePositiveInt(trigger.dataset.lightboxHeight, 720),
      kind: trigger.dataset.lightboxKind ?? 'visual',
    }))
    .filter((item) => item.src.length > 0);

  if (items.length === 0) {
    return;
  }

  let currentIndex = 0;
  let lastTrigger: HTMLButtonElement | null = null;

  const hasMultiple = items.length > 1;
  if (prevBtn) {
    prevBtn.hidden = !hasMultiple;
  }
  if (nextBtn) {
    nextBtn.hidden = !hasMultiple;
  }

  const renderIndex = (index: number): void => {
    const normalized = ((index % items.length) + items.length) % items.length;
    const item = items[normalized];
    if (!item) {
      return;
    }

    currentIndex = normalized;
    imageEl.src = item.src;
    imageEl.alt = item.alt;
    imageEl.width = item.width;
    imageEl.height = item.height;
    captionEl.textContent = item.caption;

    if (kindEl) {
      kindEl.textContent = item.kind;
    }
    if (counterEl) {
      counterEl.textContent = formatCounter(normalized, items.length);
    }
  };

  const openAt = (index: number, trigger: HTMLButtonElement): void => {
    lastTrigger = trigger;
    renderIndex(index);
    if (!dialog.open) {
      dialog.showModal();
    }
  };

  for (let idx = 0; idx < items.length; idx += 1) {
    const item = items[idx];
    if (!item) {
      continue;
    }
    item.trigger.addEventListener('click', () => {
      openAt(idx, item.trigger);
    });
  }

  closeBtn?.addEventListener('click', () => {
    if (dialog.open) {
      dialog.close();
    }
  });

  prevBtn?.addEventListener('click', () => {
    if (hasMultiple) {
      renderIndex(currentIndex - 1);
    }
  });

  nextBtn?.addEventListener('click', () => {
    if (hasMultiple) {
      renderIndex(currentIndex + 1);
    }
  });

  dialog.addEventListener('click', (event: MouseEvent) => {
    if (event.target === dialog && dialog.open) {
      dialog.close();
    }
  });

  dialog.addEventListener('keydown', (event: KeyboardEvent) => {
    if (!dialog.open || !hasMultiple) {
      return;
    }
    const isRtl = doc.documentElement.dir === 'rtl';
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderIndex(currentIndex + (isRtl ? -1 : 1));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderIndex(currentIndex + (isRtl ? 1 : -1));
    }
  });

  dialog.addEventListener('close', () => {
    const restoreTarget = lastTrigger;
    lastTrigger = null;
    if (restoreTarget?.isConnected) {
      restoreTarget.focus();
    }
  });
}

if (typeof document !== 'undefined') {
  initLightbox(document);
}

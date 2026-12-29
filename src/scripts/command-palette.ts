import { searchCommandItems } from '../domain/command-search.js';
import { decodeEmail, type EmailCipherPayload } from '../domain/contact-cipher.js';
import type { CommandActionType, CommandGroup, CommandItem } from '../domain/schemas.js';

export interface CommandOpenEventDetail {
  readonly href: string;
  readonly actionType: 'external' | 'download';
}

interface CommandOptionEntry {
  readonly element: HTMLLIElement;
  readonly item: CommandItem;
}

const VALID_GROUPS: ReadonlySet<string> = new Set<CommandGroup>([
  'Projects',
  'Sections',
  'Documents',
  'Links',
  'Actions',
]);

const VALID_ACTIONS: ReadonlySet<string> = new Set<CommandActionType>([
  'navigate',
  'external',
  'download',
  'copy-email',
  'toggle-theme',
]);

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

function readCipherPayload(dialog: HTMLDialogElement): EmailCipherPayload | null {
  const xorKey = Number.parseInt(dialog.dataset.cipherXor ?? '', 10);
  const offset = Number.parseInt(dialog.dataset.cipherOffset ?? '', 10);
  const userCodes = parseCodeList(dialog.dataset.cipherUser);
  const domainCodes = parseCodeList(dialog.dataset.cipherDomain);

  if (!Number.isInteger(xorKey) || !Number.isInteger(offset) || !userCodes || !domainCodes) {
    return null;
  }

  return { xorKey, offset, userCodes, domainCodes };
}

function parseOptionEntry(element: HTMLLIElement): CommandOptionEntry | null {
  const id = element.dataset.cmdId ?? '';
  const label = element.dataset.cmdLabel ?? '';
  const subtitle = element.dataset.cmdSubtitle ?? '';
  const group = element.dataset.cmdGroup ?? '';
  const actionType = element.dataset.cmdAction ?? '';
  const target = element.dataset.cmdTarget ?? '';
  const rawKeywords = element.dataset.cmdKeywords ?? '';

  if (
    id.length === 0 ||
    label.length === 0 ||
    !VALID_GROUPS.has(group) ||
    !VALID_ACTIONS.has(actionType) ||
    target.length === 0
  ) {
    return null;
  }

  const keywords = rawKeywords
    .split('\u001f')
    .map((kw) => kw.trim())
    .filter((kw) => kw.length > 0);

  return {
    element,
    item: {
      id,
      label,
      subtitle,
      group: group as CommandGroup,
      actionType: actionType as CommandActionType,
      target,
      keywords,
    },
  };
}

export function initCommandPalette(doc: Document = document): void {
  const dialog = doc.querySelector<HTMLDialogElement>('dialog[data-command-dialog]');
  if (!dialog || dialog.dataset.commandBound === 'true') {
    return;
  }

  const input = dialog.querySelector<HTMLInputElement>('[data-command-input]');
  const listEl = dialog.querySelector<HTMLUListElement>('[data-command-list]');
  const emptyEl = dialog.querySelector<HTMLElement>('[data-command-empty]');
  const resetBtn = dialog.querySelector<HTMLButtonElement>('[data-command-reset]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-command-close]');
  const countEl = dialog.querySelector<HTMLElement>('[data-command-count]');
  const toastEl = doc.querySelector<HTMLElement>('[data-command-toast]');

  if (!input || !listEl || !emptyEl) {
    return;
  }

  const entries: CommandOptionEntry[] = Array.from(
    listEl.querySelectorAll<HTMLLIElement>('[data-command-option]'),
  )
    .map(parseOptionEntry)
    .filter((entry): entry is CommandOptionEntry => entry !== null);

  if (entries.length === 0) {
    return;
  }

  dialog.dataset.commandBound = 'true';

  const entryById = new Map<string, CommandOptionEntry>(
    entries.map((entry) => [entry.item.id, entry]),
  );
  const allItems: readonly CommandItem[] = entries.map((entry) => entry.item);

  const copiedMessage = dialog.dataset.toastCopied ?? 'Email address copied to clipboard.';
  const failedMessage =
    dialog.dataset.toastFailed ?? 'Clipboard unavailable — use Compose Email instead.';

  let visibleEntries: CommandOptionEntry[] = [...entries];
  let activeIndex = 0;
  let lastActiveElement: HTMLElement | null = null;
  let shouldRestoreFocus = true;
  let lastKeyboardCloseAt = 0;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const showToast = (message: string): void => {
    if (!toastEl) {
      return;
    }
    if (toastTimer !== undefined) {
      clearTimeout(toastTimer);
    }
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastTimer = setTimeout(() => {
      toastEl.textContent = '';
      toastEl.hidden = true;
      toastTimer = undefined;
    }, TOAST_DURATION_MS);
  };

  const setActiveIndex = (nextIndex: number, scrollIntoView = true): void => {
    if (visibleEntries.length === 0) {
      activeIndex = -1;
      input.removeAttribute('aria-activedescendant');
      return;
    }

    const normalized =
      ((nextIndex % visibleEntries.length) + visibleEntries.length) % visibleEntries.length;
    activeIndex = normalized;

    for (let idx = 0; idx < visibleEntries.length; idx += 1) {
      const entry = visibleEntries[idx];
      if (!entry) {
        continue;
      }
      const isSelected = idx === normalized;
      entry.element.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (isSelected) {
        input.setAttribute('aria-activedescendant', entry.element.id);
        if (scrollIntoView) {
          entry.element.scrollIntoView({ block: 'nearest' });
        }
      }
    }
  };

  const applyFilter = (query: string): void => {
    const ranked = searchCommandItems(allItems, query);
    const matchedIds = new Set(ranked.map((result) => result.item.id));

    for (const entry of entries) {
      if (!matchedIds.has(entry.item.id)) {
        entry.element.hidden = true;
        entry.element.setAttribute('aria-selected', 'false');
      }
    }

    const nextVisible: CommandOptionEntry[] = [];
    for (const result of ranked) {
      const entry = entryById.get(result.item.id);
      if (!entry) {
        continue;
      }
      entry.element.hidden = false;
      listEl.appendChild(entry.element);
      nextVisible.push(entry);
    }

    visibleEntries = nextVisible;
    const hasResults = visibleEntries.length > 0;
    listEl.hidden = !hasResults;
    emptyEl.hidden = hasResults;

    if (countEl) {
      countEl.textContent =
        visibleEntries.length === 1 ? '1 command' : `${visibleEntries.length} commands`;
    }

    setActiveIndex(hasResults ? 0 : -1, false);
  };

  const closePalette = (restoreFocus = true): void => {
    shouldRestoreFocus = restoreFocus;
    if (dialog.open) {
      dialog.close();
    }
  };

  const openPalette = (trigger?: HTMLElement | null): void => {
    // Close any other open modal dialog (e.g., case-study lightbox) cleanly
    const openDialogs = doc.querySelectorAll<HTMLDialogElement>('dialog[open]');
    for (const openDialog of openDialogs) {
      if (openDialog !== dialog) {
        openDialog.close();
      }
    }

    if (!dialog.open) {
      const currentActive = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;
      lastActiveElement = trigger ?? currentActive;
      shouldRestoreFocus = true;
      input.value = '';
      applyFilter('');
      dialog.showModal();
    }

    input.focus();
  };

  const copyDecodedEmail = async (): Promise<void> => {
    const payload = readCipherPayload(dialog);
    if (!payload) {
      showToast(failedMessage);
      return;
    }
    try {
      const address = decodeEmail(payload);
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        showToast(failedMessage);
        return;
      }
      await navigator.clipboard.writeText(address);
      showToast(copiedMessage);
    } catch {
      showToast(failedMessage);
    }
  };

  const executeEntry = (entry: CommandOptionEntry): void => {
    const { actionType, target } = entry.item;

    if (actionType === 'navigate') {
      closePalette(false);
      window.location.assign(target);
      return;
    }

    if (actionType === 'external' || actionType === 'download') {
      closePalette(true);
      const openEvent = new CustomEvent<CommandOpenEventDetail>('portfolio:command-open', {
        detail: { href: target, actionType },
        bubbles: true,
        cancelable: true,
      });
      const allowed = window.dispatchEvent(openEvent);
      if (allowed) {
        const opened = window.open(target, '_blank', 'noopener,noreferrer');
        if (!opened) {
          window.location.assign(target);
        }
      }
      return;
    }

    if (actionType === 'copy-email') {
      closePalette(true);
      void copyDecodedEmail();
      return;
    }

    if (actionType === 'toggle-theme') {
      closePalette(true);
      window.dispatchEvent(new CustomEvent('portfolio:toggle-theme'));
      const nextTheme = doc.documentElement.dataset.theme === 'light' ? 'Light' : 'Dark';
      showToast(`Switched to ${nextTheme} theme.`);
    }
  };

  // Trigger buttons (Header Search pill or any future trigger)
  const triggers = doc.querySelectorAll<HTMLElement>('[data-command-palette-trigger]');
  for (const trigger of triggers) {
    trigger.addEventListener('click', (event: MouseEvent) => {
      event.preventDefault();
      // Ignore keyboard-synthesized clicks (detail === 0) leaked from Enter/Escape focus restoration
      if (event.detail === 0 && Date.now() - lastKeyboardCloseAt < 250) {
        return;
      }
      openPalette(trigger);
    });
  }

  // Global Ctrl+K / Cmd+K shortcut
  doc.addEventListener('keydown', (event: KeyboardEvent) => {
    const isCommandShortcut =
      (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k';
    if (!isCommandShortcut) {
      return;
    }
    event.preventDefault();
    if (dialog.open) {
      closePalette(true);
    } else {
      openPalette();
    }
  });

  // Real-time search filtering
  input.addEventListener('input', () => {
    applyFilter(input.value);
  });

  // Keyboard navigation inside dialog
  dialog.addEventListener('keydown', (event: KeyboardEvent) => {
    if (!dialog.open) {
      return;
    }

    if (event.key === 'ArrowDown') {
      if (visibleEntries.length > 0) {
        event.preventDefault();
        setActiveIndex(activeIndex + 1, true);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      if (visibleEntries.length > 0) {
        event.preventDefault();
        setActiveIndex(activeIndex - 1, true);
      }
      return;
    }

    if (event.key === 'Enter' && event.target !== resetBtn && event.target !== closeBtn) {
      const activeEntry = activeIndex >= 0 ? visibleEntries[activeIndex] : undefined;
      if (activeEntry) {
        event.preventDefault();
        event.stopPropagation();
        lastKeyboardCloseAt = Date.now();
        executeEntry(activeEntry);
      }
    }
  });

  // Mouse hover & click on options
  for (const entry of entries) {
    entry.element.addEventListener('pointermove', () => {
      const visibleIdx = visibleEntries.indexOf(entry);
      if (visibleIdx >= 0 && visibleIdx !== activeIndex) {
        setActiveIndex(visibleIdx, false);
      }
    });

    entry.element.addEventListener('click', () => {
      executeEntry(entry);
    });
  }

  // Empty-state one-click reset
  resetBtn?.addEventListener('click', () => {
    input.value = '';
    applyFilter('');
    input.focus();
  });

  // Close button & backdrop click
  closeBtn?.addEventListener('click', () => {
    closePalette(true);
  });

  dialog.addEventListener('click', (event: MouseEvent) => {
    if (event.target === dialog && dialog.open) {
      closePalette(true);
    }
  });

  // Native close event restores focus cleanly
  dialog.addEventListener('close', () => {
    const restoreTarget = shouldRestoreFocus ? lastActiveElement : null;
    lastActiveElement = null;
    shouldRestoreFocus = true;
    if (restoreTarget?.isConnected) {
      restoreTarget.focus();
    }
  });
}

if (typeof document !== 'undefined') {
  initCommandPalette(document);
}

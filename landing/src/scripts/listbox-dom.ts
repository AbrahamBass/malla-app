import {
  createListboxState,
  reduceListbox,
  type ListboxEvent,
  type ListboxOption,
  type ListboxState,
} from '@/lib/listbox';

/**
 * DOM layer of the custom listbox (markup in components/directory/listbox.astro).
 * Everything is event-delegated on `document`, so listboxes that arrive later inside a server island just work.
 * Behaviour lives in lib/listbox.ts (pure state machine, unit-tested).
 */
const states = new WeakMap<HTMLElement, ListboxState>();

function parts(root: HTMLElement) {
  return {
    button: root.querySelector<HTMLButtonElement>('[data-lb-button]'),
    list: root.querySelector<HTMLElement>('[data-lb-list]'),
    input: root.querySelector<HTMLInputElement>('[data-lb-input]'),
    text: root.querySelector<HTMLElement>('[data-lb-text]'),
    optionEls: [...root.querySelectorAll<HTMLElement>('[role="option"]')],
  };
}

function readOptions(root: HTMLElement): ListboxOption[] {
  return parts(root).optionEls.map((el) => ({
    value: el.dataset.value ?? '',
    label: el.querySelector('[data-lb-option-label]')?.textContent?.trim() ?? el.textContent?.trim() ?? '',
  }));
}

function stateOf(root: HTMLElement): ListboxState {
  let state = states.get(root);
  if (!state) {
    state = createListboxState(readOptions(root), parts(root).input?.value ?? '');
    states.set(root, state);
  }
  return state;
}

function render(root: HTMLElement, state: ListboxState): void {
  const { button, list, input, text, optionEls } = parts(root);
  if (!button || !list) return;
  button.setAttribute('aria-expanded', String(state.open));
  list.hidden = !state.open;
  const active = state.open ? optionEls[state.activeIndex] : undefined;
  if (active) {
    button.setAttribute('aria-activedescendant', active.id);
  } else {
    button.removeAttribute('aria-activedescendant');
  }
  optionEls.forEach((el, index) => {
    el.dataset.active = String(state.open && index === state.activeIndex);
    el.setAttribute('aria-selected', String(index === state.selectedIndex));
  });
  const selected = optionEls[state.selectedIndex];
  if (selected && text) {
    text.textContent =
      selected.dataset.buttonLabel ?? selected.querySelector('[data-lb-option-label]')?.textContent?.trim() ?? '';
    button.dataset.set = String((selected.dataset.value ?? '') !== '');
  }
  if (input && selected) {
    input.value = selected.dataset.value ?? '';
  }
  if (active) {
    active.scrollIntoView({ block: 'nearest' });
  }
}

function dispatch(root: HTMLElement, event: ListboxEvent): boolean {
  const options = readOptions(root);
  const result = reduceListbox(stateOf(root), event, options, Date.now());
  states.set(root, result.state);
  render(root, result.state);
  if (result.commit !== null) {
    const option = options[result.commit];
    root.dispatchEvent(
      new CustomEvent('lb:change', {
        bubbles: true,
        detail: { name: root.dataset.name ?? '', value: option?.value ?? '' },
      }),
    );
  }
  return result.handled;
}

/** Sets the value from outside (URL changes) without emitting a change event. */
export function setListboxValue(root: HTMLElement, value: string): void {
  const options = readOptions(root);
  const index = options.findIndex((option) => option.value === value);
  const next: ListboxState = {
    ...createListboxState(options, value),
    selectedIndex: index >= 0 ? index : 0,
    activeIndex: index >= 0 ? index : 0,
  };
  states.set(root, next);
  render(root, next);
}

function rootOf(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>('[data-lb]') : null;
}

function closeOthers(except: HTMLElement | null): void {
  document.querySelectorAll<HTMLElement>('[data-lb]').forEach((root) => {
    if (root !== except && stateOf(root).open) dispatch(root, { type: 'close' });
  });
}

let registered = false;

export function registerListboxes(): void {
  if (registered) return;
  registered = true;

  document.addEventListener('click', (event) => {
    const root = rootOf(event.target);
    const target = event.target as Element;
    if (!root) {
      closeOthers(null);
      return;
    }
    closeOthers(root);
    const option = target.closest<HTMLElement>('[role="option"]');
    if (option) {
      dispatch(root, { type: 'select', index: parts(root).optionEls.indexOf(option) });
      parts(root).button?.focus();
      return;
    }
    if (target.closest('[data-lb-button]')) {
      dispatch(root, { type: 'toggle' });
    }
  });

  document.addEventListener('keydown', (event) => {
    const root = rootOf(event.target);
    if (!root || !(event.target as Element).closest('[data-lb-button]')) return;
    const handled = dispatch(root, {
      type: 'key',
      key: event.key,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
    });
    if (handled) event.preventDefault();
  });

  // Keep focus on the button while pointing at options (also avoids a blur that would close the list).
  document.addEventListener('pointerdown', (event) => {
    const root = rootOf(event.target);
    if (root && (event.target as Element).closest('[data-lb-list]')) {
      event.preventDefault();
    } else if (!root) {
      closeOthers(null);
    }
  });

  document.addEventListener('pointermove', (event) => {
    const root = rootOf(event.target);
    const option = (event.target as Element).closest<HTMLElement>('[role="option"]');
    if (root && option && stateOf(root).open) {
      const index = parts(root).optionEls.indexOf(option);
      if (index !== stateOf(root).activeIndex) dispatch(root, { type: 'hover', index });
    }
  });

  document.addEventListener('focusout', (event) => {
    const root = rootOf(event.target);
    if (!root) return;
    const next = (event as FocusEvent).relatedTarget;
    if (!(next instanceof Node) || !root.contains(next)) {
      dispatch(root, { type: 'blur' });
    }
  });
}

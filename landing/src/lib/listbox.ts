import { normalizeText } from './text';

/**
 * Pure state machine for a select-only combobox (button that opens a listbox).
 * The DOM layer only translates events into these actions and renders the returned state.
 */
export interface ListboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ListboxState {
  open: boolean;
  /** Option that has the visual focus (aria-activedescendant). -1 when none. */
  activeIndex: number;
  /** Option that is currently selected. -1 when none. */
  selectedIndex: number;
  /** Type-ahead buffer. */
  query: string;
  queryAt: number;
}

export type ListboxEvent =
  | { type: 'toggle' }
  | { type: 'open' }
  | { type: 'close' }
  | { type: 'blur' }
  | { type: 'hover'; index: number }
  | { type: 'select'; index: number }
  | { type: 'key'; key: string; altKey?: boolean; ctrlKey?: boolean; metaKey?: boolean };

export interface ListboxResult {
  state: ListboxState;
  /** Index to commit as the new value, or null. */
  commit: number | null;
  /** True when the key was handled and the browser default must be prevented. */
  handled: boolean;
}

export const typeaheadTimeoutMs = 500;
const pageStep = 10;

export function createListboxState(options: ListboxOption[], selectedValue: string): ListboxState {
  const selectedIndex = options.findIndex((option) => option.value === selectedValue);
  return { open: false, activeIndex: selectedIndex, selectedIndex, query: '', queryAt: 0 };
}

function isEnabled(options: ListboxOption[], index: number): boolean {
  const option = options[index];
  return option !== undefined && !option.disabled;
}

export function firstEnabled(options: ListboxOption[]): number {
  return options.findIndex((option) => !option.disabled);
}

export function lastEnabled(options: ListboxOption[]): number {
  for (let index = options.length - 1; index >= 0; index -= 1) {
    if (isEnabled(options, index)) return index;
  }
  return -1;
}

/** Moves `steps` enabled options in a direction, stopping at the ends (no wrap). */
export function moveActive(options: ListboxOption[], from: number, direction: 1 | -1, steps = 1): number {
  if (from < 0) {
    return direction === 1 ? firstEnabled(options) : lastEnabled(options);
  }
  let current = from;
  let remaining = steps;
  for (let index = from + direction; index >= 0 && index < options.length && remaining > 0; index += direction) {
    if (isEnabled(options, index)) {
      current = index;
      remaining -= 1;
    }
  }
  return current;
}

/** Finds the next option whose label starts with the buffer, wrapping around. */
export function findTypeahead(options: ListboxOption[], buffer: string, from: number): number {
  const needle = normalizeText(buffer);
  if (!needle || options.length === 0) return -1;
  const repeated = needle.length > 1 && [...needle].every((char) => char === needle[0]);
  const text = repeated ? (needle[0] as string) : needle;
  const startOffset = repeated || needle.length === 1 ? 1 : 0;
  for (let step = 0; step < options.length; step += 1) {
    const index = ((from < 0 ? 0 : from + startOffset) + step) % options.length;
    const option = options[index];
    if (option && !option.disabled && normalizeText(option.label).startsWith(text)) {
      return index;
    }
  }
  return -1;
}

function opened(state: ListboxState, options: ListboxOption[], target?: 'first' | 'last'): ListboxState {
  let activeIndex = state.selectedIndex >= 0 && isEnabled(options, state.selectedIndex) ? state.selectedIndex : -1;
  if (target === 'first') activeIndex = firstEnabled(options);
  else if (target === 'last') activeIndex = lastEnabled(options);
  else if (activeIndex < 0) activeIndex = firstEnabled(options);
  return { ...state, open: true, activeIndex, query: '', queryAt: 0 };
}

function closed(state: ListboxState): ListboxState {
  return { ...state, open: false, query: '', queryAt: 0 };
}

function commitActive(state: ListboxState, options: ListboxOption[]): ListboxResult {
  const index = state.activeIndex;
  const next = closed(isEnabled(options, index) ? { ...state, selectedIndex: index } : state);
  return { state: next, commit: isEnabled(options, index) ? index : null, handled: true };
}

function typeahead(state: ListboxState, options: ListboxOption[], char: string, now: number): ListboxResult {
  const fresh = now - state.queryAt > typeaheadTimeoutMs;
  const buffer = (fresh ? '' : state.query) + char;
  const base = state.open ? state : opened(state, options);
  const index = findTypeahead(options, buffer, base.activeIndex);
  const next = { ...base, query: buffer, queryAt: now };
  return { state: index >= 0 ? { ...next, activeIndex: index } : next, commit: null, handled: true };
}

export function reduceListbox(
  state: ListboxState,
  event: ListboxEvent,
  options: ListboxOption[],
  now = 0,
): ListboxResult {
  const none = (next: ListboxState = state, handled = false): ListboxResult => ({
    state: next,
    commit: null,
    handled,
  });

  switch (event.type) {
    case 'toggle':
      return none(state.open ? closed(state) : opened(state, options), true);
    case 'open':
      return none(state.open ? state : opened(state, options), true);
    case 'close':
    case 'blur':
      return state.open ? none(closed(state)) : none();
    case 'hover':
      return isEnabled(options, event.index) ? none({ ...state, activeIndex: event.index }) : none();
    case 'select':
      return isEnabled(options, event.index)
        ? { state: closed({ ...state, selectedIndex: event.index, activeIndex: event.index }), commit: event.index, handled: true }
        : none();
    case 'key':
      break;
  }

  const { key } = event;
  const printable = key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;

  if (!state.open) {
    switch (key) {
      case 'ArrowDown':
      case 'ArrowUp':
      case 'Enter':
      case ' ':
        return none(opened(state, options), true);
      case 'Home':
        return none(opened(state, options, 'first'), true);
      case 'End':
        return none(opened(state, options, 'last'), true);
      default:
        return printable && key !== ' ' ? typeahead(state, options, key, now) : none();
    }
  }

  switch (key) {
    case 'ArrowDown':
      return event.altKey ? none(state, true) : none({ ...state, activeIndex: moveActive(options, state.activeIndex, 1) }, true);
    case 'ArrowUp':
      return event.altKey ? commitActive(state, options) : none({ ...state, activeIndex: moveActive(options, state.activeIndex, -1) }, true);
    case 'PageDown':
      return none({ ...state, activeIndex: moveActive(options, state.activeIndex, 1, pageStep) }, true);
    case 'PageUp':
      return none({ ...state, activeIndex: moveActive(options, state.activeIndex, -1, pageStep) }, true);
    case 'Home':
      return none({ ...state, activeIndex: firstEnabled(options) }, true);
    case 'End':
      return none({ ...state, activeIndex: lastEnabled(options) }, true);
    case 'Enter':
      return commitActive(state, options);
    case ' ':
      if (state.query && now - state.queryAt <= typeaheadTimeoutMs) {
        return typeahead(state, options, ' ', now);
      }
      return commitActive(state, options);
    case 'Escape':
      return none(closed(state), true);
    case 'Tab': {
      const result = commitActive(state, options);
      return { ...result, handled: false };
    }
    default:
      return printable ? typeahead(state, options, key, now) : none();
  }
}

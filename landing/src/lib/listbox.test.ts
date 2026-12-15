import { describe, expect, it } from 'vitest';
import {
  createListboxState,
  findTypeahead,
  moveActive,
  reduceListbox,
  typeaheadTimeoutMs,
  type ListboxEvent,
  type ListboxOption,
  type ListboxState,
} from './listbox';

const options: ListboxOption[] = [
  { value: '', label: 'Todas las ciudades' },
  { value: 'bogota', label: 'Bogotá' },
  { value: 'cali', label: 'Cali' },
  { value: 'cartagena', label: 'Cartagena', disabled: true },
  { value: 'medellin', label: 'Medellín' },
];

function key(state: ListboxState, name: string, now = 0, extra: Partial<Extract<ListboxEvent, { type: 'key' }>> = {}) {
  return reduceListbox(state, { type: 'key', key: name, ...extra }, options, now);
}

const closed = createListboxState(options, '');
const open = reduceListbox(closed, { type: 'open' }, options).state;

describe('initial state', () => {
  it('selects the option that matches the value', () => {
    expect(createListboxState(options, 'cali')).toMatchObject({ selectedIndex: 2, activeIndex: 2, open: false });
    expect(createListboxState(options, 'nope').selectedIndex).toBe(-1);
  });
});

describe('opening and closing', () => {
  it('opens on the selected option', () => {
    const state = createListboxState(options, 'cali');
    expect(reduceListbox(state, { type: 'toggle' }, options).state).toMatchObject({ open: true, activeIndex: 2 });
  });

  it('opens on the first option when nothing is selected', () => {
    const state = createListboxState(options, 'x');
    expect(reduceListbox(state, { type: 'open' }, options).state.activeIndex).toBe(0);
  });

  it('toggles closed without committing', () => {
    const result = reduceListbox(open, { type: 'toggle' }, options);
    expect(result.state.open).toBe(false);
    expect(result.commit).toBeNull();
  });

  it('closes on blur and ignores blur when already closed', () => {
    expect(reduceListbox(open, { type: 'blur' }, options).state.open).toBe(false);
    expect(reduceListbox(closed, { type: 'blur' }, options).state).toBe(closed);
  });
});

describe('keyboard when closed', () => {
  it.each(['ArrowDown', 'ArrowUp', 'Enter', ' '])('%s opens', (name) => {
    const result = key(closed, name);
    expect(result.state.open).toBe(true);
    expect(result.handled).toBe(true);
  });

  it('Home and End open on the first and last enabled option', () => {
    expect(key(closed, 'Home').state.activeIndex).toBe(0);
    expect(key(closed, 'End').state).toMatchObject({ open: true, activeIndex: 4 });
  });

  it('ignores other keys', () => {
    expect(key(closed, 'Tab').handled).toBe(false);
    expect(key(closed, 'Escape').handled).toBe(false);
  });
});

describe('keyboard when open', () => {
  it('moves with arrows, skipping disabled options and stopping at the ends', () => {
    let state = open;
    state = key(state, 'ArrowDown').state;
    expect(state.activeIndex).toBe(1);
    state = key(state, 'ArrowDown').state;
    state = key(state, 'ArrowDown').state;
    expect(state.activeIndex).toBe(4);
    expect(key(state, 'ArrowDown').state.activeIndex).toBe(4);
    state = key(state, 'ArrowUp').state;
    expect(state.activeIndex).toBe(2);
    expect(key(open, 'ArrowUp').state.activeIndex).toBe(0);
  });

  it('Home, End, PageUp and PageDown jump', () => {
    expect(key(open, 'End').state.activeIndex).toBe(4);
    expect(key(key(open, 'End').state, 'Home').state.activeIndex).toBe(0);
    expect(key(open, 'PageDown').state.activeIndex).toBe(4);
    expect(key(key(open, 'End').state, 'PageUp').state.activeIndex).toBe(0);
  });

  it('Enter and Space commit the active option and close', () => {
    const moved = key(open, 'ArrowDown').state;
    for (const name of ['Enter', ' ']) {
      const result = key(moved, name, 10_000);
      expect(result.commit).toBe(1);
      expect(result.state).toMatchObject({ open: false, selectedIndex: 1 });
      expect(result.handled).toBe(true);
    }
  });

  it('Escape closes without committing and keeps the selection', () => {
    const moved = key(open, 'ArrowDown').state;
    const result = key(moved, 'Escape');
    expect(result.commit).toBeNull();
    expect(result.state).toMatchObject({ open: false, selectedIndex: 0 });
    expect(result.handled).toBe(true);
  });

  it('Tab commits but lets the browser move focus', () => {
    const moved = key(open, 'ArrowDown').state;
    const result = key(moved, 'Tab');
    expect(result.commit).toBe(1);
    expect(result.handled).toBe(false);
    expect(result.state.open).toBe(false);
  });

  it('Alt+ArrowUp commits, Alt+ArrowDown does nothing', () => {
    const moved = key(open, 'ArrowDown').state;
    expect(key(moved, 'ArrowUp', 0, { altKey: true }).commit).toBe(1);
    expect(key(moved, 'ArrowDown', 0, { altKey: true }).state.activeIndex).toBe(1);
  });
});

describe('pointer', () => {
  it('hover moves the active option, ignoring disabled ones', () => {
    expect(reduceListbox(open, { type: 'hover', index: 2 }, options).state.activeIndex).toBe(2);
    expect(reduceListbox(open, { type: 'hover', index: 3 }, options).state.activeIndex).toBe(0);
  });

  it('select commits and closes; disabled options are ignored', () => {
    const result = reduceListbox(open, { type: 'select', index: 4 }, options);
    expect(result.commit).toBe(4);
    expect(result.state).toMatchObject({ open: false, selectedIndex: 4 });
    expect(reduceListbox(open, { type: 'select', index: 3 }, options).commit).toBeNull();
  });
});

describe('type-ahead', () => {
  it('jumps to the option that starts with the typed text, ignoring accents', () => {
    const result = key(open, 'm', 1000);
    expect(result.state.activeIndex).toBe(4);
    expect(result.handled).toBe(true);
    expect(findTypeahead(options, 'bogo', 0)).toBe(1);
  });

  it('builds the buffer within the timeout and resets after it', () => {
    let state = key(open, 'c', 1000).state;
    expect(state.activeIndex).toBe(2);
    state = key(state, 'a', 1200).state;
    expect(state).toMatchObject({ query: 'ca', activeIndex: 2 });
    state = key(state, 'r', 1300).state;
    expect(state.query).toBe('car');
    expect(state.activeIndex).toBe(2); // Cartagena is disabled, so nothing matches and the position stays
    const reset = key(state, 'b', 1300 + typeaheadTimeoutMs + 1).state;
    expect(reset).toMatchObject({ query: 'b', activeIndex: 1 });
  });

  it('cycles through options sharing the first letter when the same key repeats', () => {
    const list: ListboxOption[] = [
      { value: 'a', label: 'Cali' },
      { value: 'b', label: 'Cartago' },
      { value: 'c', label: 'Cúcuta' },
    ];
    expect(findTypeahead(list, 'c', 0)).toBe(1);
    expect(findTypeahead(list, 'c', 1)).toBe(2);
    expect(findTypeahead(list, 'c', 2)).toBe(0);
    expect(findTypeahead(list, 'cc', 0)).toBe(1);
  });

  it('typing while closed opens and moves', () => {
    const result = key(closed, 'm', 5);
    expect(result.state).toMatchObject({ open: true, activeIndex: 4 });
  });

  it('Space is a type-ahead character while a search is in progress', () => {
    const typed = key(open, 'c', 1000).state;
    const space = key(typed, ' ', 1100);
    expect(space.commit).toBeNull();
    expect(space.state.query).toBe('c ');
  });

  it('does not treat Ctrl or Meta combinations as typing', () => {
    expect(key(open, 'a', 0, { ctrlKey: true }).handled).toBe(false);
    expect(key(open, 'a', 0, { metaKey: true }).handled).toBe(false);
  });
});

describe('moveActive', () => {
  it('starts from the ends when there is no active option', () => {
    expect(moveActive(options, -1, 1)).toBe(0);
    expect(moveActive(options, -1, -1)).toBe(4);
  });
});

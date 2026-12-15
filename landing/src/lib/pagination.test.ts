import { describe, expect, it } from 'vitest';
import { getPageItems, totalPages } from './pagination';

describe('totalPages', () => {
  it('rounds up and never goes below one', () => {
    expect(totalPages(0, 12)).toBe(1);
    expect(totalPages(12, 12)).toBe(1);
    expect(totalPages(13, 12)).toBe(2);
    expect(totalPages(50, 0)).toBe(1);
  });
});

describe('getPageItems', () => {
  it('lists every page when there are few', () => {
    expect(getPageItems(1, 1)).toEqual([1]);
    expect(getPageItems(2, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('collapses with gaps and keeps a constant width', () => {
    expect(getPageItems(1, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20]);
    expect(getPageItems(3, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20]);
    expect(getPageItems(10, 20)).toEqual([1, 'gap', 9, 10, 11, 'gap', 20]);
    expect(getPageItems(20, 20)).toEqual([1, 'gap', 16, 17, 18, 19, 20]);
    expect(getPageItems(18, 20)).toEqual([1, 'gap', 16, 17, 18, 19, 20]);
  });

  it('clamps an out-of-range current page', () => {
    expect(getPageItems(99, 3)).toEqual([1, 2, 3]);
    expect(getPageItems(-4, 3)).toEqual([1, 2, 3]);
  });
});

export function totalPages(total: number, pageSize: number): number {
  return pageSize > 0 ? Math.max(1, Math.ceil(total / pageSize)) : 1;
}

export type PageItem = number | 'gap';

/**
 * Compact page list: first, last, current and its siblings, with "gap" markers.
 * Always the same number of slots once there are enough pages, so the bar keeps its width.
 */
export function getPageItems(current: number, pages: number, siblings = 1): PageItem[] {
  if (pages <= 1) {
    return [1];
  }
  const page = Math.min(Math.max(1, current), pages);
  const slots = siblings * 2 + 5;
  if (pages <= slots) {
    return Array.from({ length: pages }, (_, index) => index + 1);
  }
  const left = Math.max(page - siblings, 1);
  const right = Math.min(page + siblings, pages);
  const showLeftGap = left > 3;
  const showRightGap = right < pages - 2;

  if (!showLeftGap && showRightGap) {
    const count = 3 + siblings * 2;
    return [...Array.from({ length: count }, (_, index) => index + 1), 'gap', pages];
  }
  if (showLeftGap && !showRightGap) {
    const count = 3 + siblings * 2;
    return [1, 'gap', ...Array.from({ length: count }, (_, index) => pages - count + 1 + index)];
  }
  return [1, 'gap', ...Array.from({ length: right - left + 1 }, (_, index) => left + index), 'gap', pages];
}

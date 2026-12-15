import { directoryHref, filtersToSearch, parseFilters, type DirectoryFilters } from '@/lib/filters';
import { registerListboxes, setListboxValue } from './listbox-dom';

/**
 * Progressive enhancement of /centros: the page works as a plain GET form; with JavaScript, filter changes
 * swap the results through /centros/lista (same markup as the server island) without reloading the page.
 */
registerListboxes();

const form = document.querySelector<HTMLFormElement>('[data-directory-form]');
const islandArea = document.querySelector<HTMLElement>('[data-island-area]');
const liveArea = document.querySelector<HTMLElement>('[data-live-area]');
const input = form?.querySelector<HTMLInputElement>('[data-search-input]') ?? null;
const clearButton = form?.querySelector<HTMLButtonElement>('[data-search-clear]') ?? null;

if (form && islandArea && liveArea && input) {
  let current: DirectoryFilters = parseFilters(location.search);
  let controller: AbortController | null = null;
  let sequence = 0;
  let typing: ReturnType<typeof setTimeout> | undefined;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const template = (id: string) => document.getElementById(id) as HTMLTemplateElement | null;

  function show(html: string): void {
    islandArea!.hidden = true;
    liveArea!.hidden = false;
    liveArea!.innerHTML = html;
  }

  function showTemplate(id: string): void {
    show(template(id)?.innerHTML ?? '');
  }

  async function load(): Promise<void> {
    controller?.abort();
    controller = new AbortController();
    const mine = ++sequence;
    liveArea!.setAttribute('aria-busy', 'true');
    showTemplate('results-skeleton');
    try {
      const response = await fetch(`/centros/lista${filtersToSearch(current)}`, {
        signal: controller.signal,
        headers: { Accept: 'text/html' },
      });
      if (!response.ok) throw new Error(String(response.status));
      const html = await response.text();
      if (mine !== sequence) return;
      show(html);
    } catch (error) {
      if (mine !== sequence || (error instanceof DOMException && error.name === 'AbortError')) return;
      showTemplate('results-error');
    } finally {
      if (mine === sequence) liveArea!.removeAttribute('aria-busy');
    }
  }

  function syncControls(filters: DirectoryFilters): void {
    input!.value = filters.q;
    if (clearButton) clearButton.hidden = !filters.q;
    for (const name of ['city', 'sport'] as const) {
      const root = form!.querySelector<HTMLElement>(`[data-lb][data-name="${name}"]`);
      if (root) setListboxValue(root, filters[name]);
      const hidden = form!.querySelector<HTMLInputElement>(`input[type="hidden"][name="${name}"]`);
      if (hidden && !root) hidden.value = filters[name];
    }
  }

  function go(next: DirectoryFilters, mode: 'push' | 'replace' = 'push'): void {
    current = next;
    const href = directoryHref(next);
    if (href !== location.pathname + location.search) {
      history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', href);
    }
    void load();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(typing);
    go({ ...current, q: parseFilters(new URLSearchParams({ q: input.value })).q, page: 1 });
  });

  input.addEventListener('input', () => {
    if (clearButton) clearButton.hidden = !input.value;
    clearTimeout(typing);
    typing = setTimeout(() => {
      go({ ...current, q: parseFilters(new URLSearchParams({ q: input.value })).q, page: 1 }, 'replace');
    }, 350);
  });

  clearButton?.addEventListener('click', () => {
    clearTimeout(typing);
    input.value = '';
    clearButton.hidden = true;
    input.focus();
    go({ ...current, q: '', page: 1 });
  });

  form.addEventListener('lb:change', (event) => {
    const { name, value } = (event as CustomEvent<{ name: string; value: string }>).detail;
    if (name === 'city' || name === 'sport') {
      go({ ...current, [name]: value, page: 1 });
    }
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('[data-retry]')) {
      void load();
      return;
    }
    const link = event.target.closest<HTMLAnchorElement>('a[data-dir-link]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) {
      return;
    }
    event.preventDefault();
    const next = parseFilters(new URL(link.href).searchParams);
    syncControls(next);
    go(next);
    const top = document.querySelector<HTMLElement>('[data-directory-form]');
    top?.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  });

  window.addEventListener('popstate', () => {
    current = parseFilters(location.search);
    syncControls(current);
    void load();
  });
}

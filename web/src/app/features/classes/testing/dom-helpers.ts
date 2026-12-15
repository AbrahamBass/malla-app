export type Settle = () => Promise<void>;

export function stubScrolling(): void {
  Object.defineProperty(Element.prototype, 'scrollTo', {
    value: () => undefined,
    configurable: true,
    writable: true,
  });
}

export function buttonWithText(root: ParentNode, label: string): HTMLButtonElement | null {
  return (
    Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.trim() === label,
    ) ?? null
  );
}

export function buttonLabelled(root: ParentNode, label: string): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
}

export function overlayText(): string {
  return document.body.querySelector('.ant-modal')?.textContent?.replace(/\s+/g, ' ') ?? '';
}

export async function typeInto(id: string, value: string, settle: Settle): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`);
  if (input) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }
  await settle();
}

export async function chooseOption(id: string, label: string, settle: Settle): Promise<void> {
  const select = document.body.querySelector(`#${id}`)?.closest<HTMLElement>('nz-select');
  select?.click();
  await settle();
  Array.from(document.body.querySelectorAll<HTMLElement>('.ant-select-item-option'))
    .find((option) => option.textContent?.includes(label))
    ?.click();
  await settle();
}

export function selectedLabel(id: string): string {
  const select = document.body.querySelector(`#${id}`)?.closest('nz-select');
  return select?.querySelector('.ant-select-selection-item')?.textContent?.trim() ?? '';
}

export async function optionLabels(id: string, settle: Settle): Promise<string[]> {
  const select = document.body.querySelector(`#${id}`)?.closest<HTMLElement>('nz-select');
  select?.click();
  await settle();
  return Array.from(document.body.querySelectorAll('.ant-select-item-option')).map(
    (option) => option.textContent?.trim() ?? '',
  );
}

export async function pickDate(id: string, isoDate: string, settle: Settle): Promise<void> {
  const [year, month, day] = isoDate.split('-');
  const picker = document.body.querySelector(`#${id}`)?.closest<HTMLElement>('nz-date-picker');
  picker?.click();
  await settle();
  document.body.querySelector<HTMLElement>(`td[title="${day}/${month}/${year}"]`)?.click();
  await settle();
}

export async function chooseOptionOf(
  select: HTMLElement | null,
  label: string,
  settle: Settle,
): Promise<void> {
  select?.click();
  await settle();
  Array.from(document.body.querySelectorAll<HTMLElement>('.ant-select-item-option'))
    .find((option) => option.textContent?.trim() === label)
    ?.click();
  await settle();
}

export function selectLabelled(label: string): HTMLElement | null {
  return document.body.querySelector<HTMLElement>(`nz-select[aria-label="${label}"]`);
}

export function selectedLabelOf(select: HTMLElement | null): string {
  return select?.querySelector('.ant-select-selection-item')?.textContent?.trim() ?? '';
}

export async function chooseFile(file: File, settle: Settle): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>('input[type="file"]');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input?.dispatchEvent(new Event('change'));
  await settle();
}

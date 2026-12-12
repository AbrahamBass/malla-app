import { TestBed } from '@angular/core/testing';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { ConfirmDialog } from './confirm-dialog';
import { confirmDialogCancelButton, confirmDialogConfirmButton } from './confirm-dialog-buttons';
import { provideConfirmDialogTesting } from './provide-confirm-dialog-testing';

const ESCAPE_KEY_CODE = 27;

describe('ConfirmDialog', () => {
  let dialog: ConfirmDialog;

  const modal = (): HTMLElement | null => document.body.querySelector('.ant-modal');
  const text = (selector: string): string =>
    modal()?.querySelector(selector)?.textContent?.trim() ?? '';
  const buttons = (): HTMLButtonElement[] =>
    Array.from(document.body.querySelectorAll<HTMLButtonElement>('.ant-modal-footer button'));
  const confirmButton = confirmDialogConfirmButton;
  const cancelButton = confirmDialogCancelButton;

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
  }

  async function open(options = {}): Promise<{ answer: Promise<boolean> }> {
    const answer = dialog.confirm({
      title: '¿Eliminar la tarifa del Viernes 18:00 – 22:00?',
      message: 'Esta acción no se puede deshacer.',
      ...options,
    });
    await settle();
    return { answer };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideNzIconsTesting(), provideConfirmDialogTesting()],
    });
    dialog = TestBed.inject(ConfirmDialog);
  });

  it('shows the title and the message', async () => {
    const { answer } = await open();

    expect(text('.confirm__title')).toBe('¿Eliminar la tarifa del Viernes 18:00 – 22:00?');
    expect(text('.confirm__message')).toBe('Esta acción no se puede deshacer.');
  });

  it('uses the booking dialog header with a title and a close icon', async () => {
    await open();

    expect(document.body.querySelector('.confirm-dialog.booking-modal')).not.toBeNull();
    expect(text('.ant-modal-title')).toBe('Confirmar acción');
    expect(document.body.querySelector('.ant-modal-close')).not.toBeNull();
  });

  it('offers Cancelar and the confirm label', async () => {
    const { answer } = await open({ confirmLabel: 'Eliminar' });

    expect(buttons().map((button) => button.textContent?.trim())).toEqual(['Cancelar', 'Eliminar']);
  });

  it('labels the confirm button Confirmar by default', async () => {
    const { answer } = await open();

    expect(confirmButton().textContent?.trim()).toBe('Confirmar');
  });

  it('shows the delete icon for the danger tone', async () => {
    await open();

    expect(modal()?.querySelector('.confirm__badge--danger .anticon-delete')).not.toBeNull();
  });

  it('shows the warning icon for the warning tone', async () => {
    await open({ tone: 'warning' });

    expect(
      modal()?.querySelector('.confirm__badge--warning .anticon-exclamation-circle'),
    ).not.toBeNull();
  });

  it('resolves true when confirmed', async () => {
    const { answer } = await open();

    confirmButton().click();

    expect(await answer).toBe(true);
  });

  it('resolves false when cancelled', async () => {
    const { answer } = await open();

    cancelButton().click();

    expect(await answer).toBe(false);
  });

  it('resolves false when the close icon is clicked', async () => {
    const { answer } = await open();

    document.body.querySelector<HTMLElement>('.ant-modal-close')!.click();

    expect(await answer).toBe(false);
  });

  it('resolves false when Escape is pressed', async () => {
    const { answer } = await open();

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', keyCode: ESCAPE_KEY_CODE, bubbles: true }),
    );

    expect(await answer).toBe(false);
  });

  it('resolves false when the mask is clicked', async () => {
    const { answer } = await open();

    document.body.querySelector<HTMLElement>('.ant-modal-wrap')!.click();

    expect(await answer).toBe(false);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CashReportState } from '../../application/cash-report-state';
import { MOVEMENTS, waterBags } from '../../testing/fixtures';
import { provideCashReportTesting } from '../../testing/provide-cash-report-testing';
import { VoidMovementDialog } from './void-movement-dialog';

describe('VoidMovementDialog', () => {
  let fixture: ComponentFixture<VoidMovementDialog>;
  let state: CashReportState;

  const body = (): string =>
    document.body.querySelector('.ant-modal-body')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const okButton = (): HTMLButtonElement =>
    document.body.querySelector<HTMLButtonElement>('.ant-modal-footer button.ant-btn-primary')!;
  const cancelButton = (): HTMLButtonElement =>
    document.body.querySelector<HTMLButtonElement>(
      '.ant-modal-footer button:not(.ant-btn-primary)',
    )!;
  const reasonInput = (): HTMLTextAreaElement =>
    document.body.querySelector<HTMLTextAreaElement>('#void-reason')!;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function typeReason(text: string): Promise<void> {
    reasonInput().value = text;
    reasonInput().dispatchEvent(new Event('input'));
    await settle();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [VoidMovementDialog],
      providers: [provideCashReportTesting(MOVEMENTS)],
    });
    state = TestBed.inject(CashReportState);
    fixture = TestBed.createComponent(VoidMovementDialog);
    await settle();
  });

  it('is closed while no movement is being voided', () => {
    expect(body()).toBe('');
  });

  it('shows the movement that is going to be voided', async () => {
    state.startVoiding(waterBags);
    await settle();

    expect(document.body.querySelector('.ant-modal-title')?.textContent?.trim()).toBe(
      'Anular movimiento',
    );
    expect(body()).toContain('Bolsas de agua · − $ 25.000');
  });

  it('needs a reason before it can be confirmed', async () => {
    state.startVoiding(waterBags);
    await settle();
    expect(okButton().disabled).toBe(true);

    await typeReason('   ');
    expect(okButton().disabled).toBe(true);

    await typeReason('Se registró dos veces');
    expect(okButton().disabled).toBe(false);
  });

  it('voids the movement with the reason and closes', async () => {
    state.startVoiding(waterBags);
    await settle();
    await typeReason('Se registró dos veces');

    okButton().click();
    await settle();

    expect(state.movements().find((movement) => movement.id === waterBags.id)).toMatchObject({
      status: 'voided',
      voidReason: 'Se registró dos veces',
    });
    expect(state.voiding()).toBeNull();
  });

  it('closes without changes when cancelled', async () => {
    state.startVoiding(waterBags);
    await settle();
    await typeReason('Se registró dos veces');

    cancelButton().click();
    await settle();

    expect(state.voiding()).toBeNull();
    expect(state.movements().find((movement) => movement.id === waterBags.id)?.status).toBe(
      'active',
    );
  });

  it('starts with an empty reason every time it opens', async () => {
    state.startVoiding(waterBags);
    await settle();
    await typeReason('Primer motivo');
    state.cancelVoiding();
    await settle();

    state.startVoiding(waterBags);
    await settle();

    expect(reasonInput().value).toBe('');
    expect(okButton().disabled).toBe(true);
  });
});

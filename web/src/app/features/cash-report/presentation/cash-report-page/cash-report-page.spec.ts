import { TestBed } from '@angular/core/testing';
import { provideCashReportTesting } from '../../testing/provide-cash-report-testing';
import { CashReportPage } from './cash-report-page';

describe('CashReportPage', () => {
  it('renders the summary, the registration form and the movements', async () => {
    TestBed.configureTestingModule({
      imports: [CashReportPage],
      providers: [provideCashReportTesting()],
    });
    const fixture = TestBed.createComponent(CashReportPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const titles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.ant-card-head-title'),
    ).map((title) => title.textContent?.trim());

    expect(titles).toEqual(['Resumen del periodo', 'Registrar movimiento', 'Movimientos']);
  });
});

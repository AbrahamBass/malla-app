import { TestBed } from '@angular/core/testing';
import { provideDynamicRatesTesting } from '../../testing/provide-dynamic-rates-testing';
import { DynamicRatesPage } from './dynamic-rates-page';

describe('DynamicRatesPage', () => {
  it('renders the form, one card per weekday from Monday to Sunday and the specific dates', async () => {
    await TestBed.configureTestingModule({
      imports: [DynamicRatesPage],
      providers: [provideDynamicRatesTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(DynamicRatesPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const titles = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.ant-card-head-title'),
    ).map((title) => title.textContent?.trim());

    expect(titles).toEqual([
      'Nueva tarifa',
      'Lunes',
      'Martes',
      'Miércoles',
      'Jueves',
      'Viernes',
      'Sábado',
      'Domingo',
      'Fechas específicas',
    ]);
  });
});

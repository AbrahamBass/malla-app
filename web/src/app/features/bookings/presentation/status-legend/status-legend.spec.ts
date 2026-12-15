import { TestBed } from '@angular/core/testing';
import { StatusLegend } from './status-legend';

describe('StatusLegend', () => {
  it('explains every booking status with its own marker', async () => {
    await TestBed.configureTestingModule({ imports: [StatusLegend] }).compileComponents();
    const fixture = TestBed.createComponent(StatusLegend);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    const items = Array.from(element.querySelectorAll('.legend__item'));
    const swatches = Array.from(element.querySelectorAll('.swatch')).map((swatch) =>
      Array.from(swatch.classList).find((name) => name.startsWith('swatch--')),
    );

    expect(items.map((item) => item.textContent?.trim())).toEqual([
      'Pendiente',
      'Confirmada',
      'Completada',
      'Cancelada',
      'No asistió',
      'Clase',
    ]);
    expect(swatches).toEqual([
      'swatch--pending',
      'swatch--confirmed',
      'swatch--completed',
      'swatch--cancelled',
      'swatch--no_show',
      'swatch--class',
    ]);
  });
});

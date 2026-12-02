import { TestBed } from '@angular/core/testing';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [provideNzIconsTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('renders the four cards in order', () => {
    const titles = Array.from(element.querySelectorAll('.ant-card-head-title')).map((title) =>
      title.textContent?.trim(),
    );

    expect(titles).toEqual(['Perfil', 'Políticas de pago', 'Canchas', 'Empleados']);
  });
});

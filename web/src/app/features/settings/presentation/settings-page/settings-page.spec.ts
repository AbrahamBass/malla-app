import { TestBed } from '@angular/core/testing';
import { provideSettingsTesting } from '../../testing/provide-settings-testing';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: provideSettingsTesting(),
    }).compileComponents();
    const fixture = TestBed.createComponent(SettingsPage);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('renders the cards in order', () => {
    const titles = Array.from(element.querySelectorAll('.ant-card-head-title')).map((title) =>
      title.textContent?.trim(),
    );

    expect(titles).toEqual([
      'Perfil',
      'Políticas de pago',
      'Canchas',
      'Empleados',
      'Token del agente',
      'Notificaciones del agente (n8n)',
      'Factus Pay',
      'Mi centro en la web',
    ]);
  });
});

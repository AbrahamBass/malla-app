import { TestBed } from '@angular/core/testing';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { GetAgentTokenPrefix } from '../../application/get-agent-token-prefix';
import { RegenerateAgentToken } from '../../application/regenerate-agent-token';
import { AgentTokenRepository } from '../../domain/agent-token-repository';
import { FakeAgentTokenRepository } from '../../testing/fake-agent-token-repository';
import { SettingsPage } from './settings-page';

describe('SettingsPage', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsPage],
      providers: [
        provideNzIconsTesting(),
        GetAgentTokenPrefix,
        RegenerateAgentToken,
        { provide: AgentTokenRepository, useClass: FakeAgentTokenRepository },
      ],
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
    ]);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import { provideConfirmDialogTesting } from '../../../../shared/ui/confirm-dialog/provide-confirm-dialog-testing';
import { GetAgentTokenPrefix } from '../../application/get-agent-token-prefix';
import { RegenerateAgentToken } from '../../application/regenerate-agent-token';
import { AgentTokenRepository } from '../../domain/agent-token-repository';
import { FakeAgentTokenRepository } from '../../testing/fake-agent-token-repository';
import { AgentTokenCard } from './agent-token-card';

describe('AgentTokenCard', () => {
  let repository: FakeAgentTokenRepository;
  let fixture: ComponentFixture<AgentTokenCard>;
  let element: HTMLElement;

  const value = (id: string) => element.querySelector<HTMLInputElement>(`#${id}`)?.value;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(AgentTokenCard);
    element = fixture.nativeElement;
    await settle();
  }

  async function clickRegenerate(): Promise<void> {
    element.querySelector('button')?.click();
    await settle();
  }

  async function regenerate(): Promise<void> {
    await clickRegenerate();
    confirmDialogConfirmButton().click();
    await settle();
  }

  beforeEach(() => {
    repository = new FakeAgentTokenRepository();
    TestBed.configureTestingModule({
      imports: [AgentTokenCard],
      providers: [
        provideNzIconsTesting(),
        ...provideConfirmDialogTesting(),
        GetAgentTokenPrefix,
        RegenerateAgentToken,
        { provide: AgentTokenRepository, useValue: repository },
      ],
    });
  });

  it('shows only the start of the current token', async () => {
    await render();

    expect(value('agent-token-current')).toBe('spk_current…');
  });

  it('shows the new token once it is confirmed', async () => {
    await render();

    await regenerate();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(value('agent-token-new')).toBe('spk_replacement-token');
    });
  });

  it('asks for confirmation before generating a new token', async () => {
    await render();

    await clickRegenerate();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      'El token anterior dejará de funcionar',
    );
    expect(value('agent-token-new')).toBeUndefined();
  });

  it('keeps the current token when the confirmation is cancelled', async () => {
    await render();

    await clickRegenerate();
    confirmDialogCancelButton().click();
    await settle();

    expect(value('agent-token-new')).toBeUndefined();
    expect(value('agent-token-current')).toBe('spk_current…');
  });

  it('reports when the token cannot be read', async () => {
    repository.isDown = true;

    await render();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('No fue posible');
  });
});

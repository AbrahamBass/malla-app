import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import {
  createSettingsFakes,
  provideSettingsTesting,
} from '../../testing/provide-settings-testing';
import { FakeAgentWebhookRepository } from '../../testing/fake-agent-webhook-repository';
import { AgentWebhookCard } from './agent-webhook-card';

describe('AgentWebhookCard', () => {
  let repository: FakeAgentWebhookRepository;
  let fixture: ComponentFixture<AgentWebhookCard>;
  let element: HTMLElement;
  let writeText: ReturnType<typeof vi.fn>;

  const input = () => element.querySelector<HTMLInputElement>('#agent-webhook-url');
  const text = () => element.textContent ?? '';
  const secret = () => element.querySelector('#agent-webhook-secret');
  const buttonNamed = (label: string) =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    );

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  function create(initialUrl: string | null): void {
    repository = new FakeAgentWebhookRepository(initialUrl);
    TestBed.configureTestingModule({
      imports: [AgentWebhookCard],
      providers: provideSettingsTesting({ ...createSettingsFakes(), agentWebhook: repository }),
    });
    fixture = TestBed.createComponent(AgentWebhookCard);
    element = fixture.nativeElement;
  }

  async function render(initialUrl: string | null): Promise<void> {
    create(initialUrl);
    await settle();
  }

  async function type(value: string): Promise<void> {
    const field = input() as HTMLInputElement;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await settle();
  }

  async function submit(): Promise<void> {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await settle();
  }

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  it('shows a skeleton while the status loads', async () => {
    create(null);

    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();
    await settle();
    expect(element.querySelector('nz-skeleton')).toBeNull();
  });

  it('shows that nothing is configured and hides the remove button', async () => {
    await render(null);

    expect(text()).toContain('Sin configurar');
    expect(input()?.value).toBe('');
    expect(buttonNamed('Quitar')).toBeUndefined();
  });

  it('shows the configured url and the remove button', async () => {
    await render('https://n8n.test/hook');

    expect(element.querySelector('#agent-webhook-status')?.textContent).toContain(
      'https://n8n.test/hook',
    );
    expect(input()?.value).toBe('https://n8n.test/hook');
    expect(buttonNamed('Quitar')).toBeDefined();
  });

  it('explains which header carries the secret', async () => {
    await render(null);

    expect(text()).toContain('X-Webhook-Secret');
  });

  it('disables saving while the url is empty', async () => {
    await render(null);

    expect(buttonNamed('Guardar')?.disabled).toBe(true);
  });

  it('shows the secret once the webhook is saved', async () => {
    await render(null);
    await type('https://n8n.test/hook');

    await submit();

    expect(secret()?.textContent).toBe('whsec_test-secret');
    expect(text()).toContain('Cópiala ahora: no se vuelve a mostrar');
  });

  it('copies the secret to the clipboard', async () => {
    await render(null);
    await type('https://n8n.test/hook');
    await submit();

    buttonNamed('Copiar')?.click();
    await settle();

    expect(writeText).toHaveBeenCalledWith('whsec_test-secret');
    expect(buttonNamed('Copiado')).toBeDefined();
  });

  it('reports when the secret cannot be copied', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    await render(null);
    await type('https://n8n.test/hook');
    await submit();

    buttonNamed('Copiar')?.click();
    await settle();

    expect(buttonNamed('No se pudo copiar')).toBeDefined();
  });

  it('explains why the url was refused', async () => {
    await render(null);
    repository.rejection = 'INVALID_WEBHOOK_URL';
    await type('nope');

    await submit();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'La dirección debe ser una URL completa',
    );
    expect(secret()).toBeNull();
  });

  it('asks for confirmation before removing the webhook', async () => {
    await render('https://n8n.test/hook');

    buttonNamed('Quitar')?.click();
    await settle();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
      'Se dejarán de enviar notificaciones',
    );
    expect(text()).not.toContain('Sin configurar');
  });

  it('keeps the webhook when the confirmation is cancelled', async () => {
    await render('https://n8n.test/hook');

    buttonNamed('Quitar')?.click();
    await settle();
    confirmDialogCancelButton().click();
    await settle();

    expect(text()).not.toContain('Sin configurar');
    expect(buttonNamed('Quitar')).toBeDefined();
  });

  it('removes the webhook once confirmed', async () => {
    await render('https://n8n.test/hook');

    buttonNamed('Quitar')?.click();
    await settle();
    confirmDialogConfirmButton().click();
    await settle();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(text()).toContain('Sin configurar');
    });
    expect(input()?.value).toBe('');
    expect(buttonNamed('Quitar')).toBeUndefined();
  });
});

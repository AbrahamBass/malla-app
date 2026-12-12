import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RejectedChangeError } from '../../../core/http/rejected-change-error';
import { AgentWebhookHttpRepository } from './agent-webhook-http-repository';

const ENDPOINT = '/api/agent-webhook';

describe('AgentWebhookHttpRepository', () => {
  let repository: AgentWebhookHttpRepository;
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AgentWebhookHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repository = TestBed.inject(AgentWebhookHttpRepository);
    server = TestBed.inject(HttpTestingController);
  });

  it('reads the configured webhook', async () => {
    const status = repository.status();

    server
      .expectOne({ method: 'GET', url: ENDPOINT })
      .flush({ url: 'https://n8n.test/hook', isConfigured: true });

    expect(await status).toEqual({ url: 'https://n8n.test/hook', isConfigured: true });
  });

  it('sends the url and returns the secret', async () => {
    const setup = repository.save('https://n8n.test/hook');

    const request = server.expectOne({ method: 'PUT', url: ENDPOINT });
    request.flush({ url: 'https://n8n.test/hook', secret: 'whsec_abc' });

    expect(request.request.body).toEqual({ url: 'https://n8n.test/hook' });
    expect((await setup).secret).toBe('whsec_abc');
  });

  it('rejects an invalid url with the API code', async () => {
    const setup = repository.save('nope');

    server
      .expectOne({ method: 'PUT', url: ENDPOINT })
      .flush({ code: 'INVALID_WEBHOOK_URL' }, { status: 400, statusText: 'Bad Request' });

    await expect(setup).rejects.toMatchObject({ code: 'INVALID_WEBHOOK_URL' });
    await expect(setup).rejects.toBeInstanceOf(RejectedChangeError);
  });

  it('deletes the webhook', async () => {
    const removal = repository.remove();

    server.expectOne({ method: 'DELETE', url: ENDPOINT }).flush(null, {
      status: 204,
      statusText: 'No Content',
    });

    await expect(removal).resolves.toBeUndefined();
  });
});

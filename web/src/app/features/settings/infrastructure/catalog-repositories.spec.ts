import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CatalogHttp } from './catalog-http';
import { EmployeeHttpRepository } from './employee-http-repository';
import { PaymentPolicyHttpRepository } from './payment-policy-http-repository';

describe('settings HTTP repositories', () => {
  const draft = { name: 'Anticipo', percentage: 50 };
  let server: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CatalogHttp,
        EmployeeHttpRepository,
        PaymentPolicyHttpRepository,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });

  it('repeats the idempotency key when retrying the same draft', async () => {
    const repository = TestBed.inject(PaymentPolicyHttpRepository);
    const first = repository.create(draft);
    const failed = server.expectOne('/api/payment-policies');
    failed.flush(null, { status: 500, statusText: 'Error' });
    await expect(first).rejects.toMatchObject({ code: 'UNKNOWN' });

    repository.create(draft);

    const retried = server.expectOne('/api/payment-policies').request;
    expect(retried.headers.get('Idempotency-Key')).toBe(
      failed.request.headers.get('Idempotency-Key'),
    );
  });

  it('exposes the reason the API gave for a rejection', async () => {
    const removal = TestBed.inject(PaymentPolicyHttpRepository).remove('1');

    server
      .expectOne('/api/payment-policies/1')
      .flush({ code: 'POLICY_IN_USE' }, { status: 409, statusText: 'Conflict' });

    await expect(removal).rejects.toMatchObject({ code: 'POLICY_IN_USE' });
  });

  it('translates employee roles', async () => {
    const employees = TestBed.inject(EmployeeHttpRepository).list();

    server
      .expectOne('/api/employees')
      .flush([{ id: '1', fullName: 'Ana', username: 'ana', role: 'Receptionist' }]);

    expect((await employees)[0].role).toBe('receptionist');
  });
});

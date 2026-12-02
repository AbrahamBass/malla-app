import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PaymentGatewayHttpRepository } from './payment-gateway-http-repository';

describe('PaymentGatewayHttpRepository', () => {
  it('replaces the saved credentials', () => {
    TestBed.configureTestingModule({
      providers: [PaymentGatewayHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    const credentials = { email: 'club@example.com', password: 'secret' };

    TestBed.inject(PaymentGatewayHttpRepository).save(credentials);

    const { request } = TestBed.inject(HttpTestingController).expectOne('/api/payment-gateway');
    expect(request.method).toBe('PUT');
    expect(request.body).toEqual(credentials);
  });
});

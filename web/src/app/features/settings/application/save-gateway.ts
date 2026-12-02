import { inject, Injectable } from '@angular/core';
import { GatewayCredentials, GatewayWebhook } from '../domain/payment-gateway';
import { PaymentGatewayRepository } from '../domain/payment-gateway-repository';

@Injectable()
export class SaveGateway {
  private readonly repository = inject(PaymentGatewayRepository);

  execute(credentials: GatewayCredentials): Promise<GatewayWebhook> {
    return this.repository.save(credentials);
  }
}

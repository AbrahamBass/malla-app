import { inject, Injectable } from '@angular/core';
import { GatewayStatus } from '../domain/payment-gateway';
import { PaymentGatewayRepository } from '../domain/payment-gateway-repository';

@Injectable()
export class GetGatewayStatus {
  private readonly repository = inject(PaymentGatewayRepository);

  execute(): Promise<GatewayStatus> {
    return this.repository.status();
  }
}

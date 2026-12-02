import { GatewayStatus, GatewayWebhook } from '../domain/payment-gateway';
import { PaymentGatewayRepository } from '../domain/payment-gateway-repository';

export class FakePaymentGatewayRepository extends PaymentGatewayRepository {
  async status(): Promise<GatewayStatus> {
    return { isConfigured: true, email: 'club@example.com' };
  }

  async save(): Promise<GatewayWebhook> {
    return { webhookUrl: 'https://api.test/hook', webhookKey: 'hook-key' };
  }
}

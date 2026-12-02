import { GatewayCredentials, GatewayStatus, GatewayWebhook } from './payment-gateway';

export abstract class PaymentGatewayRepository {
  abstract status(): Promise<GatewayStatus>;
  abstract save(credentials: GatewayCredentials): Promise<GatewayWebhook>;
}

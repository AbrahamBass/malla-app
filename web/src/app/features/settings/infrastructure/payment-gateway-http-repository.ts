import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { GatewayCredentials, GatewayStatus, GatewayWebhook } from '../domain/payment-gateway';
import { PaymentGatewayRepository } from '../domain/payment-gateway-repository';

const URL = '/api/payment-gateway';

@Injectable()
export class PaymentGatewayHttpRepository extends PaymentGatewayRepository {
  private readonly http = inject(HttpClient);

  status(): Promise<GatewayStatus> {
    return rejectingChanges(firstValueFrom(this.http.get<GatewayStatus>(URL)));
  }

  save(credentials: GatewayCredentials): Promise<GatewayWebhook> {
    return rejectingChanges(firstValueFrom(this.http.put<GatewayWebhook>(URL, credentials)));
  }
}

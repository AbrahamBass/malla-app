import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { Charge } from '../domain/charge';
import { Invoice } from '../domain/invoice';
import { Subscription } from '../domain/subscription';
import { SubscriptionRepository } from '../domain/subscription-repository';
import { ChargeDto, InvoiceDto, SubscriptionDto } from './subscription-dto';
import { toCharge, toInvoice, toSubscription } from './subscription-mapper';

const URL = '/api/subscription';

@Injectable()
export class SubscriptionHttpRepository extends SubscriptionRepository {
  private readonly http = inject(HttpClient);

  async status(): Promise<Subscription> {
    const dto = await rejectingChanges(firstValueFrom(this.http.get<SubscriptionDto>(URL)));
    return toSubscription(dto);
  }

  async charge(): Promise<Charge> {
    const dto = await rejectingChanges(
      firstValueFrom(this.http.post<ChargeDto>(`${URL}/charge`, null)),
    );
    return toCharge(dto);
  }

  async verify(): Promise<Subscription> {
    const dto = await rejectingChanges(
      firstValueFrom(this.http.post<SubscriptionDto>(`${URL}/verify`, null)),
    );
    return toSubscription(dto);
  }

  async invoices(): Promise<readonly Invoice[]> {
    const dtos = await rejectingChanges(
      firstValueFrom(this.http.get<readonly InvoiceDto[]>(`${URL}/invoices`)),
    );
    return dtos.map(toInvoice);
  }
}

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { IDEMPOTENCY_HEADER, IdempotencyKeys } from '../../../core/http/idempotency-keys';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { Business } from '../domain/business';
import { BusinessDetail } from '../domain/business-detail';
import { BusinessCredentials, ManualPayment, NewBusiness } from '../domain/new-business';
import { PlatformRepository } from '../domain/platform-repository';
import { BusinessDetailDto, BusinessDto } from './platform-dto';
import { toBusiness, toBusinessDetail } from './platform-mapper';

const URL = '/api/platform/businesses';

@Injectable()
export class PlatformHttpRepository extends PlatformRepository {
  private readonly http = inject(HttpClient);
  private readonly keys = new IdempotencyKeys();

  async list(): Promise<readonly Business[]> {
    const dtos = await this.send(this.http.get<readonly BusinessDto[]>(URL));
    return dtos.map(toBusiness);
  }

  async detail(id: string): Promise<BusinessDetail> {
    return toBusinessDetail(await this.send(this.http.get<BusinessDetailDto>(`${URL}/${id}`)));
  }

  create(business: NewBusiness): Promise<BusinessCredentials> {
    return this.send(this.http.post<BusinessCredentials>(URL, business));
  }

  extendTrial(id: string, days: number): Promise<BusinessDetail> {
    return this.change(id, 'extend-trial', { days });
  }

  suspend(id: string): Promise<BusinessDetail> {
    return this.change(id, 'suspend', null);
  }

  reactivate(id: string): Promise<BusinessDetail> {
    return this.change(id, 'reactivate', null);
  }

  hideListing(id: string): Promise<BusinessDetail> {
    return this.change(id, 'hide-listing', null);
  }

  showListing(id: string): Promise<BusinessDetail> {
    return this.change(id, 'show-listing', null);
  }

  async registerPayment(id: string, payment: ManualPayment): Promise<BusinessDetail> {
    const signature = { id, ...payment };
    const headers = { [IDEMPOTENCY_HEADER]: this.keys.keyFor(signature) };
    const request = this.http.post<BusinessDetailDto>(`${URL}/${id}/payments`, payment, {
      headers,
    });
    const detail = toBusinessDetail(await this.send(request));
    this.keys.settle(signature);
    return detail;
  }

  private async change(id: string, action: string, body: object | null): Promise<BusinessDetail> {
    const request = this.http.post<BusinessDetailDto>(`${URL}/${id}/${action}`, body);
    return toBusinessDetail(await this.send(request));
  }

  private send<T>(response: Observable<T>): Promise<T> {
    return rejectingChanges(firstValueFrom(response));
  }
}

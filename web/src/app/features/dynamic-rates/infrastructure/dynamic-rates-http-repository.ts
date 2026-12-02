import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { IDEMPOTENCY_HEADER, IdempotencyKeys } from '../../../core/http/idempotency-keys';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { DynamicRate } from '../domain/dynamic-rate';
import { DynamicRatesRepository, NewRateRequest } from '../domain/dynamic-rates-repository';
import { RateDto } from './rate-dto';
import { toNewRatesDto, toRangeDto, toRates, toTargetDto } from './rate-mapper';

const URL = '/api/rates';

@Injectable()
export class DynamicRatesHttpRepository extends DynamicRatesRepository {
  private readonly http = inject(HttpClient);
  private readonly keys = new IdempotencyKeys();

  list(): Promise<readonly DynamicRate[]> {
    return this.read(this.http.get<RateDto[]>(URL));
  }

  async add(request: NewRateRequest): Promise<readonly DynamicRate[]> {
    const body = toNewRatesDto(request);
    const headers = { [IDEMPOTENCY_HEADER]: this.keys.keyFor(body) };
    const rates = await this.read(this.http.post<RateDto[]>(URL, body, { headers }));
    this.keys.settle(body);
    return rates;
  }

  remove({ target, span }: DynamicRate): Promise<readonly DynamicRate[]> {
    const params = { ...toTargetDto(target), ...toRangeDto(span) };
    return this.read(this.http.delete<RateDto[]>(URL, { params }));
  }

  private async read(response: Observable<RateDto[]>): Promise<readonly DynamicRate[]> {
    return toRates(await rejectingChanges(firstValueFrom(response)));
  }
}

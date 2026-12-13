import { inject, Injectable } from '@angular/core';
import { BusinessDetail } from '../domain/business-detail';
import { PlatformRepository } from '../domain/platform-repository';

@Injectable()
export class ExtendTrial {
  private readonly repository = inject(PlatformRepository);

  execute(id: string, days: number): Promise<BusinessDetail> {
    return this.repository.extendTrial(id, days);
  }
}

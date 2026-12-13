import { inject, Injectable } from '@angular/core';
import { BusinessDetail } from '../domain/business-detail';
import { PlatformRepository } from '../domain/platform-repository';

@Injectable()
export class ReactivateBusiness {
  private readonly repository = inject(PlatformRepository);

  execute(id: string): Promise<BusinessDetail> {
    return this.repository.reactivate(id);
  }
}

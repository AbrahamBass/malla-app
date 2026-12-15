import { inject, Injectable } from '@angular/core';
import { BusinessDetail } from '../domain/business-detail';
import { PlatformRepository } from '../domain/platform-repository';

@Injectable()
export class HideListing {
  private readonly repository = inject(PlatformRepository);

  execute(id: string): Promise<BusinessDetail> {
    return this.repository.hideListing(id);
  }
}

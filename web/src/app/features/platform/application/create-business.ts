import { inject, Injectable } from '@angular/core';
import { BusinessCredentials, NewBusiness } from '../domain/new-business';
import { PlatformRepository } from '../domain/platform-repository';

@Injectable()
export class CreateBusiness {
  private readonly repository = inject(PlatformRepository);

  execute(business: NewBusiness): Promise<BusinessCredentials> {
    return this.repository.create(business);
  }
}

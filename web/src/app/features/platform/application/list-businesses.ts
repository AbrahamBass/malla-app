import { inject, Injectable } from '@angular/core';
import { Business } from '../domain/business';
import { PlatformRepository } from '../domain/platform-repository';

@Injectable()
export class ListBusinesses {
  private readonly repository = inject(PlatformRepository);

  execute(): Promise<readonly Business[]> {
    return this.repository.list();
  }
}

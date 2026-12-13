import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { rejectingChanges } from '../../../core/http/to-rejected-change';
import { SessionUser } from '../../../core/session/user-session';
import { EmployeeProfile } from '../domain/employee';
import { ProfileRepository } from '../domain/profile-repository';
import { EmployeeDto } from './employee-dto';
import { toRole } from './employee-mapper';

type ProfileDto = Omit<EmployeeDto, 'id'> & { readonly businessName: string };

@Injectable()
export class ProfileHttpRepository extends ProfileRepository {
  private readonly http = inject(HttpClient);

  async update(profile: EmployeeProfile): Promise<SessionUser> {
    const dto = await rejectingChanges(
      firstValueFrom(this.http.put<ProfileDto>('/api/auth/me', profile)),
    );
    return { ...dto, role: toRole(dto.role), mustChangePassword: false };
  }
}

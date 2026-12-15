import { EnvironmentProviders, Provider } from '@angular/core';
import { provideConfirmDialogTesting } from '../../../shared/ui/confirm-dialog/provide-confirm-dialog-testing';
import { provideUiTesting } from '../../../shared/testing/provide-ui-testing';
import { BusinessDetailState } from '../application/business-detail-state';
import { BusinessesState } from '../application/businesses-state';
import { CreateBusiness } from '../application/create-business';
import { ExtendTrial } from '../application/extend-trial';
import { GetBusiness } from '../application/get-business';
import { HideListing } from '../application/hide-listing';
import { ListBusinesses } from '../application/list-businesses';
import { ReactivateBusiness } from '../application/reactivate-business';
import { RegisterManualPayment } from '../application/register-manual-payment';
import { ShowListing } from '../application/show-listing';
import { SuspendBusiness } from '../application/suspend-business';
import { PlatformRepository } from '../domain/platform-repository';
import { FakePlatformRepository } from './fake-platform-repository';

export function providePlatformTesting(
  repository = new FakePlatformRepository(),
): (Provider | EnvironmentProviders)[] {
  return [
    ...provideUiTesting(),
    ...provideConfirmDialogTesting(),
    { provide: PlatformRepository, useValue: repository },
    ListBusinesses,
    GetBusiness,
    CreateBusiness,
    ExtendTrial,
    SuspendBusiness,
    ReactivateBusiness,
    RegisterManualPayment,
    HideListing,
    ShowListing,
    BusinessesState,
    BusinessDetailState,
  ];
}

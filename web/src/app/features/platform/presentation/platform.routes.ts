import { Routes } from '@angular/router';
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
import { PlatformHttpRepository } from '../infrastructure/platform-http-repository';
import { BusinessDetailPage } from './business-detail-page/business-detail-page';
import { BusinessListPage } from './business-list-page/business-list-page';

export const platformRoutes: Routes = [
  {
    path: '',
    providers: [
      { provide: PlatformRepository, useClass: PlatformHttpRepository },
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
    ],
    children: [
      { path: '', component: BusinessListPage },
      { path: ':id', component: BusinessDetailPage },
    ],
  },
];

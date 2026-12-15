import { AvailabilityRepository } from './features/availability/domain/availability-repository';
import { AvailabilityHttpRepository } from './features/availability/infrastructure/availability-http-repository';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/session/auth-interceptor';
import { registerLocaleData } from '@angular/common';
import es from '@angular/common/locales/es';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import {
  CloudFill,
  CopyOutline,
  DeleteOutline,
  ExclamationCircleOutline,
  LeftOutline,
  LockOutline,
  LogoutOutline,
  MenuFoldOutline,
  MenuUnfoldOutline,
  PlusOutline,
  RightOutline,
  SearchOutline,
  UploadOutline,
  UserAddOutline,
  UserOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzNativeDateAdapter } from 'ng-zorro-antd/core/time';
import { es_ES, provideNzI18n } from 'ng-zorro-antd/i18n';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { routes } from './app.routes';
import { OpeningHours } from './core/opening-hours';
import { SubscriptionNotice } from './core/subscription-notice';
import { WeeklyScheduleState } from './features/availability/application/weekly-schedule-state';
import { SubscriptionState } from './features/subscription/application/subscription-state';
import { SubscriptionRepository } from './features/subscription/domain/subscription-repository';
import { SubscriptionHttpRepository } from './features/subscription/infrastructure/subscription-http-repository';
import { BOOKING_ICONS } from './features/bookings/presentation/booking-icons';
import { NAV_ICONS } from './layout/sidebar/nav-icons';

registerLocaleData(es);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'es' },
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    { provide: OpeningHours, useExisting: WeeklyScheduleState },
    { provide: AvailabilityRepository, useClass: AvailabilityHttpRepository },
    { provide: SubscriptionRepository, useClass: SubscriptionHttpRepository },
    { provide: SubscriptionNotice, useExisting: SubscriptionState },
    provideNzI18n(es_ES),
    provideNzNativeDateAdapter({ locale: 'es', firstDayOfWeek: 1 }),
    provideNzIcons([
      CloudFill,
      CopyOutline,
      DeleteOutline,
      ExclamationCircleOutline,
      LeftOutline,
      LockOutline,
      LogoutOutline,
      MenuFoldOutline,
      MenuUnfoldOutline,
      PlusOutline,
      RightOutline,
      SearchOutline,
      UploadOutline,
      UserAddOutline,
      UserOutline,
      ...NAV_ICONS,
      ...BOOKING_ICONS,
    ]),
  ],
};

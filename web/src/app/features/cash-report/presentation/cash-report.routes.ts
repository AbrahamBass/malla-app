import { Routes } from '@angular/router';
import { CashReportState } from '../application/cash-report-state';
import { MovementRepository } from '../domain/movement-repository';
import { MovementHttpRepository } from '../infrastructure/movement-http-repository';
import { CashReportPage } from './cash-report-page/cash-report-page';

export const cashReportRoutes: Routes = [
  {
    path: '',
    component: CashReportPage,
    providers: [CashReportState, { provide: MovementRepository, useClass: MovementHttpRepository }],
  },
];

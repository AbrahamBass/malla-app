import { Routes } from '@angular/router';
import { CashReportState } from '../application/cash-report-state';
import { CashReportPage } from './cash-report-page/cash-report-page';

export const cashReportRoutes: Routes = [
  { path: '', component: CashReportPage, providers: [CashReportState] },
];

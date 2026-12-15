import { InjectionToken } from '@angular/core';
import { IsoDate, toIsoDate } from '../../../shared/domain/iso-date';

export const INITIAL_CLASS_DATE = new InjectionToken<IsoDate>('INITIAL_CLASS_DATE', {
  factory: () => toIsoDate(new Date()),
});

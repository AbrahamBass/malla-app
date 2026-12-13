import { SubscriptionNoticeData } from '../../core/subscription-notice';
import { formatDay, formatDays } from '../../shared/ui/format-date';

export interface NoticeMessage {
  readonly text: string;
  readonly type: 'info' | 'warning';
  readonly hasPayAction: boolean;
}

const TELL_ADMINISTRATOR = 'Avísale al administrador para que realice el pago.';

export function describeNotice(notice: SubscriptionNoticeData, isAdmin: boolean): NoticeMessage {
  const text =
    isAdmin || !notice.canPay ? headline(notice) : `${headline(notice)}. ${TELL_ADMINISTRATOR}`;
  return {
    text,
    type: notice.kind === 'grace' ? 'warning' : 'info',
    hasPayAction: isAdmin && notice.canPay,
  };
}

function headline(notice: SubscriptionNoticeData): string {
  switch (notice.kind) {
    case 'trial_ending':
      return `Tu prueba termina ${when(notice.daysLeft)}`;
    case 'renewal_due':
      return `Tu mensualidad vence ${when(notice.daysLeft)}`;
    case 'grace':
      return graceHeadline(notice.deadline);
  }
}

function when(daysLeft: number): string {
  return daysLeft <= 0 ? 'hoy' : `en ${formatDays(daysLeft)}`;
}

function graceHeadline(deadline: string | null): string {
  return deadline
    ? `Tu mensualidad venció. Paga antes del ${formatDay(deadline)} para no perder el acceso`
    : 'Tu mensualidad venció. Paga pronto para no perder el acceso';
}

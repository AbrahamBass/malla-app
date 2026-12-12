const MONEY_LOCALE = 'es';
const NOT_A_DIGIT = /\D/g;

export function formatMoneyInput(value: number): string {
  return new Intl.NumberFormat(MONEY_LOCALE).format(value);
}

export function parseMoneyInput(text: string): number {
  return Number(text.replace(NOT_A_DIGIT, ''));
}

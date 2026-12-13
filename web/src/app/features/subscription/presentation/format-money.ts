const MONEY_LOCALE = 'es-CO';

export function formatMoney(amount: number): string {
  return `$${new Intl.NumberFormat(MONEY_LOCALE, { maximumFractionDigits: 0 }).format(amount)}`;
}

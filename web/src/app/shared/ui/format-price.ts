const PRICE_LOCALE = 'es';

export function formatPrice(amount: number): string {
  return `$ ${new Intl.NumberFormat(PRICE_LOCALE).format(amount)}`;
}

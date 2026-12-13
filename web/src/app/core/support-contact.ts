export const SUPPORT_WHATSAPP_NUMBER = '';

const WHATSAPP_URL = 'https://wa.me/';
const NON_DIGITS = /\D/g;

export function toWhatsappUrl(number: string): string | null {
  const digits = number.replace(NON_DIGITS, '');
  return digits === '' ? null : `${WHATSAPP_URL}${digits}`;
}

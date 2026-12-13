import { SUPPORT_WHATSAPP_NUMBER, toWhatsappUrl } from './support-contact';

describe('support contact', () => {
  it('has no WhatsApp number configured yet', () => {
    expect(SUPPORT_WHATSAPP_NUMBER).toBe('');
  });

  it('builds no link without a number', () => {
    expect(toWhatsappUrl('')).toBeNull();
  });

  it('builds a wa.me link from the number', () => {
    expect(toWhatsappUrl('573001234567')).toBe('https://wa.me/573001234567');
  });

  it('keeps only the digits of a formatted number', () => {
    expect(toWhatsappUrl('+57 300 123 4567')).toBe('https://wa.me/573001234567');
  });

  it('builds no link from a number without digits', () => {
    expect(toWhatsappUrl('+ -')).toBeNull();
  });
});

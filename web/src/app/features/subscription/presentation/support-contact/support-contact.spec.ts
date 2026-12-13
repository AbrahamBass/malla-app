import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SupportContact } from './support-contact';

describe('SupportContact', () => {
  let fixture: ComponentFixture<SupportContact>;
  let element: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(SupportContact);
    element = fixture.nativeElement;
  });

  it('shows only the invitation to get in touch while no number is configured', () => {
    fixture.detectChanges();

    expect(element.textContent?.trim()).toBe('Contáctanos');
    expect(element.querySelector('a')).toBeNull();
  });

  it('links to WhatsApp when a number is configured', () => {
    fixture.componentRef.setInput('whatsappNumber', '573001234567');
    fixture.detectChanges();

    const link = element.querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://wa.me/573001234567');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link?.textContent?.trim()).toBe('Contáctanos por WhatsApp');
  });

  it('shows only the text when the number has no digits', () => {
    fixture.componentRef.setInput('whatsappNumber', '---');
    fixture.detectChanges();

    expect(element.querySelector('a')).toBeNull();
  });
});

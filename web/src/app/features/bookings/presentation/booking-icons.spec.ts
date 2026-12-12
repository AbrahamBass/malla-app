import { BOOKING_ICONS } from './booking-icons';

function parse(icon: string): Element {
  return new DOMParser().parseFromString(icon, 'image/svg+xml').documentElement;
}

describe('BOOKING_ICONS', () => {
  it('has unique names prefixed with booking-', () => {
    const names = BOOKING_ICONS.map((icon) => icon.name);

    expect(new Set(names).size).toBe(names.length);
    expect(names.every((name) => name.startsWith('booking-'))).toBe(true);
  });

  it.each(BOOKING_ICONS.map((icon) => [icon.name, icon.icon]))(
    '%s is valid SVG on a 24 grid',
    (_, icon) => {
      const svg = parse(icon);

      expect(svg.nodeName).toBe('svg');
      expect(svg.querySelector('parsererror')).toBeNull();
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    },
  );

  it.each(BOOKING_ICONS.map((icon) => [icon.name, icon.icon]))(
    '%s paints only with currentColor',
    (_, icon) => {
      const fills = Array.from(parse(icon).querySelectorAll('[fill]')).map((shape) =>
        shape.getAttribute('fill'),
      );

      expect(fills.length).toBeGreaterThan(0);
      expect(fills.every((fill) => fill === 'currentColor')).toBe(true);
      expect(parse(icon).querySelector('[stroke]')).toBeNull();
    },
  );

  it.each(BOOKING_ICONS.map((icon) => [icon.name, icon.icon]))('%s is two-tone', (_, icon) => {
    const shapes = Array.from(parse(icon).querySelectorAll('[fill]'));
    const tinted = shapes.filter((shape) => shape.hasAttribute('fill-opacity'));
    const solid = shapes.filter((shape) => !shape.hasAttribute('fill-opacity'));

    expect(tinted.length).toBeGreaterThan(0);
    expect(solid.length).toBeGreaterThan(0);
  });
});

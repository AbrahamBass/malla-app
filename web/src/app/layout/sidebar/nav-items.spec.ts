import { NAV_ICONS } from './nav-icons';
import { NAV_ITEMS } from './nav-items';

describe('NAV_ITEMS', () => {
  it('lists the pages in order', () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      'Calendario',
      'Disponibilidad',
      'Tarifas dinámicas',
      'Reporte de caja',
      'Configuración',
      'Suscripción',
    ]);
  });

  it('shows the subscription only to administrators', () => {
    const subscription = NAV_ITEMS.find((item) => item.path === '/subscription');

    expect(subscription).toMatchObject({ icon: 'nav-subscription', adminOnly: true });
  });

  it('uses absolute and unique paths', () => {
    const paths = NAV_ITEMS.map((item) => item.path);

    expect(paths.every((path) => path.startsWith('/'))).toBe(true);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('gives every item its own icon registered in NAV_ICONS', () => {
    const registeredNames = NAV_ICONS.map((icon) => icon.name);
    const itemIcons = NAV_ITEMS.map((item) => item.icon);

    expect(new Set(itemIcons).size).toBe(itemIcons.length);
    expect(itemIcons.every((name) => registeredNames.includes(name))).toBe(true);
  });
});

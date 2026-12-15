import { NAV_ICONS } from './nav-icons';
import { NAV_ITEMS } from './nav-items';

describe('NAV_ITEMS', () => {
  it('lists the pages in order', () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual([
      'Calendario',
      'Clases',
      'Disponibilidad',
      'Tarifas dinámicas',
      'Reporte de caja',
      'Configuración',
      'Suscripción',
      'Negocios',
    ]);
  });

  it('shows the classes page to administrators and receptionists', () => {
    const classes = NAV_ITEMS.find((item) => item.path === '/classes');

    expect(classes).toEqual({ label: 'Clases', path: '/classes', icon: 'nav-classes' });
  });

  it('shows the subscription only to administrators', () => {
    const subscription = NAV_ITEMS.find((item) => item.path === '/subscription');

    expect(subscription).toMatchObject({ icon: 'nav-subscription', adminOnly: true });
  });

  it('shows the businesses section only to the platform owner', () => {
    const businesses = NAV_ITEMS.filter((item) => item.platformOnly);

    expect(businesses).toEqual([
      { label: 'Negocios', path: '/platform', icon: 'nav-businesses', platformOnly: true },
    ]);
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

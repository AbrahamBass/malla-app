export interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
  readonly adminOnly?: boolean;
  readonly platformOnly?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Calendario', path: '/calendar', icon: 'nav-calendar' },
  { label: 'Clases', path: '/classes', icon: 'nav-classes' },
  { label: 'Disponibilidad', path: '/availability', icon: 'nav-availability', adminOnly: true },
  {
    label: 'Tarifas dinámicas',
    path: '/dynamic-rates',
    icon: 'nav-dynamic-rates',
    adminOnly: true,
  },
  { label: 'Reporte de caja', path: '/cash-report', icon: 'nav-cash-report' },
  { label: 'Configuración', path: '/settings', icon: 'nav-settings', adminOnly: true },
  { label: 'Suscripción', path: '/subscription', icon: 'nav-subscription', adminOnly: true },
  { label: 'Negocios', path: '/platform', icon: 'nav-businesses', platformOnly: true },
];

export interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Calendario', path: '/calendar', icon: 'nav-calendar' },
  { label: 'Disponibilidad', path: '/availability', icon: 'nav-availability' },
  { label: 'Tarifas dinámicas', path: '/dynamic-rates', icon: 'nav-dynamic-rates' },
  { label: 'Reporte de caja', path: '/cash-report', icon: 'nav-cash-report' },
  { label: 'Configuración', path: '/settings', icon: 'nav-settings' },
];

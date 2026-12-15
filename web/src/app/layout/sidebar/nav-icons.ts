import { IconDefinition } from '@ant-design/icons-angular';

const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">';
const SVG_CLOSE = '</svg>';
const SOLID = 'fill="currentColor"';
const TINT = 'fill="currentColor" fill-opacity="0.3"';

const GEAR_TOOTH_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

const gearTeeth = GEAR_TOOTH_ANGLES.map(
  (angle) =>
    `<rect ${SOLID} x="10.2" y="1.2" width="3.6" height="5.4" rx="1.1" transform="rotate(${angle} 12 12)"/>`,
).join('');

const availabilityIcon = [
  SVG_OPEN,
  `<path ${TINT} d="M5 5h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z"/>`,
  `<path ${SOLID} d="M5 5h14a3 3 0 0 1 3 3v2.4H2V8a3 3 0 0 1 3-3z"/>`,
  `<rect ${SOLID} x="6.4" y="2" width="2.6" height="5.2" rx="1.3"/>`,
  `<rect ${SOLID} x="15" y="2" width="2.6" height="5.2" rx="1.3"/>`,
  `<path ${SOLID} fill-rule="evenodd" d="M16.8 12.2a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2zm-.75 2.3v3.5l2.5 1.5.75-1.25-1.75-1.05V14.5z"/>`,
  SVG_CLOSE,
].join('');

const settingsIcon = [
  SVG_OPEN,
  gearTeeth,
  `<path ${SOLID} fill-rule="evenodd" d="M12 3.9a8.1 8.1 0 1 1 0 16.2 8.1 8.1 0 0 1 0-16.2zm0 3.7a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8z"/>`,
  `<circle ${TINT} cx="12" cy="12" r="4.4"/>`,
  `<circle ${SOLID} cx="12" cy="12" r="1.9"/>`,
  SVG_CLOSE,
].join('');

const dynamicRatesIcon = [
  SVG_OPEN,
  `<path ${SOLID} fill-rule="evenodd" d="M3 4.5A1.5 1.5 0 0 1 4.5 3h6.2a2 2 0 0 1 1.4.6l8.3 8.3a2 2 0 0 1 0 2.8l-5.4 5.4a2 2 0 0 1-2.8 0L3.6 11.8A2 2 0 0 1 3 10.4zM4.8 4.8h5.95l8.5 8.5-5.75 5.75-8.7-8.75z"/>`,
  `<path ${TINT} d="M4.8 4.8h5.95l8.5 8.5-5.75 5.75-8.7-8.75z"/>`,
  `<circle ${SOLID} cx="7.9" cy="7.9" r="1.3"/>`,
  `<path ${SOLID} d="M14 8.8 10.6 13.2h2.1l-.8 3.6 3.5-4.6h-2z"/>`,
  SVG_CLOSE,
].join('');

const calendarIcon = [
  SVG_OPEN,
  `<path ${SOLID} fill-rule="evenodd" d="M5 3h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm1.5 2A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 17.5 5z"/>`,
  `<rect ${TINT} x="6.4" y="6.8" width="3.4" height="5.6" rx="1"/>`,
  `<rect ${SOLID} x="6.4" y="13.4" width="3.4" height="3.8" rx="1"/>`,
  `<rect ${SOLID} x="10.3" y="8.6" width="3.4" height="4.8" rx="1"/>`,
  `<rect ${TINT} x="10.3" y="14.4" width="3.4" height="2.8" rx="1"/>`,
  `<rect ${TINT} x="14.2" y="6.8" width="3.4" height="3.8" rx="1"/>`,
  `<rect ${SOLID} x="14.2" y="11.6" width="3.4" height="5.6" rx="1"/>`,
  SVG_CLOSE,
].join('');

const cashReportIcon = [
  SVG_OPEN,
  `<path ${SOLID} fill-rule="evenodd" d="M5 5h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zm1 2A1.5 1.5 0 0 0 4.5 8.5v7A1.5 1.5 0 0 0 6 17h12a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 18 7z"/>`,
  `<rect ${TINT} x="4.5" y="7" width="15" height="10" rx="1.5"/>`,
  `<circle ${SOLID} cx="12" cy="12" r="3"/>`,
  `<circle ${SOLID} cx="7.4" cy="12" r="1"/>`,
  `<circle ${SOLID} cx="16.6" cy="12" r="1"/>`,
  SVG_CLOSE,
].join('');

const subscriptionIcon = [
  SVG_OPEN,
  `<path ${TINT} d="M5 2.5h14A1.5 1.5 0 0 1 20.5 4v17.5l-2.43-1.6-2.43 1.6-2.43-1.6-2.43 1.6-2.43-1.6-2.43 1.6-2.43-1.6V4A1.5 1.5 0 0 1 5 2.5z"/>`,
  `<rect ${SOLID} x="7" y="6.5" width="10" height="1.8" rx="0.9"/>`,
  `<rect ${SOLID} x="7" y="10.2" width="5" height="1.8" rx="0.9"/>`,
  `<rect ${SOLID} x="7" y="13.9" width="4" height="1.8" rx="0.9"/>`,
  `<path ${SOLID} fill-rule="evenodd" d="M16 11.3a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM14.2 14.6l.8-.8 1 1 2-2.1.8.8-2.8 2.9z"/>`,
  SVG_CLOSE,
].join('');

const classesIcon = [
  SVG_OPEN,
  '<g transform="rotate(35 10 12)">',
  `<path ${SOLID} fill-rule="evenodd" d="M10 2.5a6.5 7 0 1 1 0 14a6.5 7 0 1 1 0-14zm0 2a4.5 5 0 1 0 0 10a4.5 5 0 1 0 0-10z"/>`,
  `<ellipse ${TINT} cx="10" cy="9.5" rx="4.5" ry="5"/>`,
  `<rect ${SOLID} x="8.8" y="16.2" width="2.4" height="5.8" rx="1.1"/>`,
  '</g>',
  `<circle ${SOLID} cx="19" cy="18" r="3"/>`,
  SVG_CLOSE,
].join('');

const businessesIcon = [
  SVG_OPEN,
  `<rect ${TINT} x="4" y="9" width="16" height="12" rx="1.5"/>`,
  `<path ${SOLID} d="M4.2 3h15.6a1 1 0 0 1 .96.72L22 8.5a2.5 2.5 0 0 1-4.3 1.7 2.5 2.5 0 0 1-3.7 0 2.5 2.5 0 0 1-3.7 0 2.5 2.5 0 0 1-3.7 0A2.5 2.5 0 0 1 2 8.5l1.24-4.78A1 1 0 0 1 4.2 3z"/>`,
  `<rect ${SOLID} x="10" y="14" width="4" height="7" rx="0.8"/>`,
  `<rect ${SOLID} x="6.2" y="13.2" width="2.8" height="3" rx="0.6"/>`,
  `<rect ${SOLID} x="15" y="13.2" width="2.8" height="3" rx="0.6"/>`,
  SVG_CLOSE,
].join('');

export const NAV_ICONS: IconDefinition[] = [
  { name: 'nav-calendar', theme: 'fill', icon: calendarIcon },
  { name: 'nav-classes', theme: 'fill', icon: classesIcon },
  { name: 'nav-cash-report', theme: 'fill', icon: cashReportIcon },
  { name: 'nav-availability', theme: 'fill', icon: availabilityIcon },
  { name: 'nav-dynamic-rates', theme: 'fill', icon: dynamicRatesIcon },
  { name: 'nav-settings', theme: 'fill', icon: settingsIcon },
  { name: 'nav-subscription', theme: 'fill', icon: subscriptionIcon },
  { name: 'nav-businesses', theme: 'fill', icon: businessesIcon },
];

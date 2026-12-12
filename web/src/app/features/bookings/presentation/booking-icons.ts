import { IconDefinition } from '@ant-design/icons-angular';

const SVG_OPEN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">';
const SVG_CLOSE = '</svg>';
const SOLID = 'fill="currentColor"';
const TINT = 'fill="currentColor" fill-opacity="0.3"';
const EVEN_ODD = 'fill-rule="evenodd"';

const CENTER = 12;
const DISC_RADIUS = 9.5;
const RING_WIDTH = 1.7;

function disc(cx: number, cy: number, radius: number): string {
  return `M${cx} ${cy - radius}a${radius} ${radius} 0 1 1 0 ${radius * 2}a${radius} ${radius} 0 1 1 0 ${-radius * 2}z`;
}

function ringPath(cx: number, cy: number, radius: number, width: number): string {
  return disc(cx, cy, radius) + disc(cx, cy, radius - width);
}

function crossPath(cx: number, cy: number, reach: number, thickness: number): string {
  const near = reach - thickness;
  const offsets = [
    [-reach, -near],
    [-near, -reach],
    [0, -thickness],
    [near, -reach],
    [reach, -near],
    [thickness, 0],
    [reach, near],
    [near, reach],
    [0, thickness],
    [-near, reach],
    [-reach, near],
    [-thickness, 0],
  ];
  return `M${offsets.map(([x, y]) => `${cx + x} ${cy + y}`).join('L')}z`;
}

const statusDisc = `<circle ${TINT} cx="${CENTER}" cy="${CENTER}" r="${DISC_RADIUS}"/>`;
const statusRing = `<path ${SOLID} ${EVEN_ODD} d="${ringPath(CENTER, CENTER, DISC_RADIUS, RING_WIDTH)}"/>`;

const cashIcon = [
  SVG_OPEN,
  `<rect ${TINT} x="5" y="3.5" width="17" height="10" rx="2.2"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="M4.5 8h13a2.5 2.5 0 0 1 2.5 2.5V18a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 2 18v-7.5A2.5 2.5 0 0 1 4.5 8zm0 1.8a.7.7 0 0 0-.7.7V18c0 .39.31.7.7.7h13a.7.7 0 0 0 .7-.7v-7.5a.7.7 0 0 0-.7-.7z"/>`,
  `<rect ${TINT} x="3.8" y="9.8" width="16.4" height="8.9" rx="0.7"/>`,
  `<circle ${SOLID} cx="11" cy="14.25" r="2.4"/>`,
  `<circle ${SOLID} cx="6.6" cy="14.25" r="0.9"/>`,
  `<circle ${SOLID} cx="15.4" cy="14.25" r="0.9"/>`,
  SVG_CLOSE,
].join('');

const cardIcon = [
  SVG_OPEN,
  `<rect ${TINT} x="2" y="5" width="20" height="14" rx="3"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="M5 5h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zm0 1.7A1.3 1.3 0 0 0 3.7 8v8A1.3 1.3 0 0 0 5 17.3h14a1.3 1.3 0 0 0 1.3-1.3V8A1.3 1.3 0 0 0 19 6.7z"/>`,
  `<rect ${SOLID} x="3" y="9.2" width="18" height="2.8"/>`,
  `<rect ${SOLID} x="5.4" y="14.2" width="5.2" height="1.8" rx="0.9"/>`,
  SVG_CLOSE,
].join('');

const transferIcon = [
  SVG_OPEN,
  `<path ${SOLID} ${EVEN_ODD} d="M3 3h7v7H3zM4.8 4.8v3.4h3.4V4.8z"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="M14 3h7v7h-7zM15.8 4.8v3.4h3.4V4.8z"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="M3 14h7v7H3zM4.8 15.8v3.4h3.4v-3.4z"/>`,
  `<rect ${TINT} x="4.8" y="4.8" width="3.4" height="3.4"/>`,
  `<rect ${TINT} x="15.8" y="4.8" width="3.4" height="3.4"/>`,
  `<rect ${TINT} x="4.8" y="15.8" width="3.4" height="3.4"/>`,
  `<rect ${SOLID} x="5.6" y="5.6" width="1.8" height="1.8"/>`,
  `<rect ${SOLID} x="16.6" y="5.6" width="1.8" height="1.8"/>`,
  `<rect ${SOLID} x="5.6" y="16.6" width="1.8" height="1.8"/>`,
  `<rect ${SOLID} x="14" y="14" width="3.2" height="3.2" rx="0.6"/>`,
  `<rect ${TINT} x="17.8" y="14" width="3.2" height="3.2" rx="0.6"/>`,
  `<rect ${TINT} x="14" y="17.8" width="3.2" height="3.2" rx="0.6"/>`,
  `<rect ${SOLID} x="17.8" y="17.8" width="3.2" height="3.2" rx="0.6"/>`,
  SVG_CLOSE,
].join('');

const pendingIcon = [
  SVG_OPEN,
  `<path ${TINT} d="M7.2 4.9H16.8C16.8 7.8 15.3 9.7 13.4 10.9L12.8 11.4Q12.5 12 12.8 12.6L13.4 13.1C15.3 14.3 16.8 16.2 16.8 19.1H7.2C7.2 16.2 8.7 14.3 10.6 13.1L11.2 12.6Q11.5 12 11.2 11.4L10.6 10.9C8.7 9.7 7.2 7.8 7.2 4.9Z"/>`,
  `<rect ${SOLID} x="5.4" y="2.7" width="13.2" height="2.2" rx="1.1"/>`,
  `<rect ${SOLID} x="5.4" y="19.1" width="13.2" height="2.2" rx="1.1"/>`,
  `<path ${SOLID} d="M9.4 6.6h5.2c-.3 1.2-1.1 2-2.6 2.9-1.5-.9-2.3-1.7-2.6-2.9z"/>`,
  `<path ${SOLID} d="M8.6 19.1c.4-1.4 1.8-2.2 3.4-2.2s3 .8 3.4 2.2z"/>`,
  SVG_CLOSE,
].join('');

const confirmedIcon = [
  SVG_OPEN,
  `<rect ${TINT} x="2.5" y="4.5" width="19" height="16.5" rx="3"/>`,
  `<path ${SOLID} d="M5.5 4.5h13a3 3 0 0 1 3 3v2.4h-19V7.5a3 3 0 0 1 3-3z"/>`,
  `<rect ${SOLID} x="6.6" y="2" width="2.4" height="4.6" rx="1.2"/>`,
  `<rect ${SOLID} x="15" y="2" width="2.4" height="4.6" rx="1.2"/>`,
  `<path ${SOLID} d="M7.6 15.1l1.4-1.4 2 2 4.1-4.2 1.4 1.4-5.5 5.6z"/>`,
  SVG_CLOSE,
].join('');

const completedIcon = [
  SVG_OPEN,
  `<circle ${TINT} cx="${CENTER}" cy="${CENTER}" r="11"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="${disc(CENTER, CENTER, 8)}M8.2 12.3l1.4-1.4 1.7 1.7 3.2-3.3 1.4 1.4-4.6 4.7z"/>`,
  SVG_CLOSE,
].join('');

const cancelledIcon = [
  SVG_OPEN,
  statusDisc,
  statusRing,
  `<path ${SOLID} d="${crossPath(CENTER, CENTER, 4.5, 1.1)}"/>`,
  SVG_CLOSE,
].join('');

const noShowIcon = [
  SVG_OPEN,
  `<circle ${SOLID} cx="10" cy="7.6" r="3.8"/>`,
  `<path ${TINT} d="M2.5 20.5c0-4.2 3.4-6.9 7.5-6.9 1 0 2 .2 2.9.5A5.5 5.5 0 0 0 12.5 20.5z"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="${disc(18, 17, 4.8)}${crossPath(18, 17, 2.4, 0.65)}"/>`,
  SVG_CLOSE,
].join('');

const customerIcon = [
  SVG_OPEN,
  `<circle ${SOLID} cx="12" cy="7.6" r="4.1"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="M3.5 21c0-4.7 3.8-7.7 8.5-7.7s8.5 3 8.5 7.7zm2.1-1.9h12.8c-.4-2.6-2.9-4.1-6.4-4.1s-6 1.5-6.4 4.1z"/>`,
  `<path ${TINT} d="M5.6 19.1c.4-2.6 2.9-4.1 6.4-4.1s6 1.5 6.4 4.1z"/>`,
  SVG_CLOSE,
].join('');

const phoneIcon = [
  SVG_OPEN,
  `<path ${SOLID} ${EVEN_ODD} d="M9 2h6a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm0 1.8A1.2 1.2 0 0 0 7.8 5v11.6h8.4V5A1.2 1.2 0 0 0 15 3.8z"/>`,
  `<path ${TINT} d="M9 3.8A1.2 1.2 0 0 0 7.8 5v11.6h8.4V5A1.2 1.2 0 0 0 15 3.8z"/>`,
  `<circle ${SOLID} cx="12" cy="19.2" r="1"/>`,
  SVG_CLOSE,
].join('');

const courtIcon = [
  SVG_OPEN,
  `<path ${SOLID} ${EVEN_ODD} d="M2 4h20v16H2zM3.8 5.8v12.4h16.4V5.8z"/>`,
  `<rect ${TINT} x="3.8" y="5.8" width="16.4" height="12.4"/>`,
  `<rect ${SOLID} x="11.2" y="5.8" width="1.6" height="12.4"/>`,
  `<path ${SOLID} ${EVEN_ODD} d="${ringPath(CENTER, CENTER, 3.2, 1.5)}"/>`,
  SVG_CLOSE,
].join('');

const clockIcon = [
  SVG_OPEN,
  statusDisc,
  statusRing,
  `<path ${SOLID} d="M11.1 7h1.8v4.7l3.2 1.9-.9 1.5-4.1-2.4z"/>`,
  SVG_CLOSE,
].join('');

export const BOOKING_ICONS: IconDefinition[] = [
  { name: 'booking-cash', theme: 'fill', icon: cashIcon },
  { name: 'booking-card', theme: 'fill', icon: cardIcon },
  { name: 'booking-transfer', theme: 'fill', icon: transferIcon },
  { name: 'booking-pending', theme: 'fill', icon: pendingIcon },
  { name: 'booking-confirmed', theme: 'fill', icon: confirmedIcon },
  { name: 'booking-completed', theme: 'fill', icon: completedIcon },
  { name: 'booking-cancelled', theme: 'fill', icon: cancelledIcon },
  { name: 'booking-no-show', theme: 'fill', icon: noShowIcon },
  { name: 'booking-customer', theme: 'fill', icon: customerIcon },
  { name: 'booking-phone', theme: 'fill', icon: phoneIcon },
  { name: 'booking-court', theme: 'fill', icon: courtIcon },
  { name: 'booking-clock', theme: 'fill', icon: clockIcon },
];

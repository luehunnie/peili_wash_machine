const body = `<rect x="3.5" y="1.75" width="17" height="20.5" rx="3"/>
  <path d="M7 5.5h3m4 0h.2m2.7 0h.2"/>
  <circle cx="12" cy="14" r="5.1" class="drum"/>`;

const paths = {
  洗衣机: `${body}<path d="M7 14q2.4-2.3 5 0t5 0"/>`,
  烘干机: `${body}<path d="M10.6 16q-1.1-.9 0-2t0-2m3 4q-1.1-.9 0-2t0-2"/>`,
  洗鞋机: `<path class="drum" d="M2 15V8.5a1 1 0 0 1 1.7-.8C6 9.4 8.4 8 9.3 6.3L15 11c2 1.5 6.8.4 7 5v1.5H4a2 2 0 0 1-2-2Z"/>
    <path d="M2 14.6h20M9.4 10.5l1.9-2.3m1.1 4.2 1.7-2.1"/> `,
  open: '<path d="M5 19 18 6M6 6h12v12"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  building: `<path d="M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 9h4a1 1 0 0 1 1 1v11M2 21h20" fill="currentColor" fill-opacity=".1"/>
    <path d="M8 7h.1m3 0h.1M8 11h.1m3 0h.1M8 21v-5h3v5"/>`,
  search: '<circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/>',
  pin: `<path d="M20 10c0 5.8-8 12-8 12S4 15.8 4 10a8 8 0 1 1 16 0Z"/>
    <circle cx="12" cy="10" r="2.8"/>`,
  moon: '<path d="M21 13.3A9.2 9.2 0 0 1 10.7 3 9.2 9.2 0 1 0 21 13.3Z"/>',
  sun: `<circle cx="12" cy="12" r="4.2"/>
    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>`,
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  idle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.8 2.8L16 9.5"/>',
  busy: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  fault: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12h7"/>',
};

export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

export const logo = `<svg class="logo" aria-hidden="true" viewBox="0 0 32 34" fill="currentColor">
  <rect x="1" y="1" width="30" height="32" rx="8"/>
  <g fill="var(--dial)">
    <rect x="6" y="6" width="7.5" height="2.5" rx="1.25"/>
    <circle cx="21" cy="7.25" r="1.3"/><circle cx="25" cy="7.25" r="1.3"/>
    <circle cx="16" cy="20" r="9.6"/>
  </g>
  <circle cx="16" cy="20" r="7"/>
  <path d="M9 20q3.5-3.4 7-.5t7-.5a7 7 0 1 1-14 1" fill="var(--dial)"/>
</svg>`;

const shapes = {
  park: 'M3 20h18 M5 20V7l8-4v17 M13 9h6v11 M9 8v1m0 3v1m0 3v1 M16 12h.2m-.2 3h.2',
  layers: 'm2 7 10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
  camera: 'M4 6h12v12H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z M16 10l6-3v10l-6-3 M6 10h3',
  shield: 'M12 2 3 6v5c0 6 5 9 9 11 4-2 9-5 9-11V6z M8 12l3 3 5-6',
  leaf: 'M20 3C16 6 3 3 4 14a7 7 0 0 0 8 6c9-1 9-11 8-17Z M3 22l11-11',
  car: 'M5 18H3v-6l3-7h12l3 7v6H5Zm0 0v2m14-2v2M4 11h16M6 14h2m8 0h2M2 9h2m16 0h2',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon: 'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  weather:
    'M8 8a5 5 0 1 1 9 3M8 3l1 1m5-3v2m6 1-1 1m2 4h2 M6 20h11a4 4 0 1 0-2-7 6 6 0 0 0-11 2 2.6 2.6 0 0 0 2 5Z',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6M3 15v6h6',
  shrink: 'M3 9h6V3m6 0v6h6m0 6h-6v6M3 15h6v6',
  orbit: 'M8 5a7.6 7.6 0 1 1-3 4 M3 4h6v6M9 18c-11-1-5-7 5-9 4-1 7-1 8 1',
  reset: 'M3 8V3m0 5h5M4 7a9 9 0 1 1-1 8 M12 8v5l3 2',
  hide: 'M3 3l18 18M9 5c5-2 10 2 13 7l-3 4 M5 7l-3 5c3 5 9 9 15 6M10 10a3 3 0 0 0 4 4',
  eye: 'M2 12c6-10 14-10 20 0-6 10-14 10-20 0 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  prev: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  bolt: 'm14 2-11 12h8l-1 8 11-13h-8z',
  people: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21c0-9 14-9 14 0M16 5a4 4 0 0 1 0 7m2 3q4 1 4 6',
  chip: 'M5 5h14v14H5z M9 9h6v6H9z M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  chart: 'M3 3v18h18 M7 16v-4m5 4V6m5 10V9',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  wifi: 'M2 9q10-9 20 0 M5 13q7-7 14 0M9 16q3-3 6 0M12 20h.1',
  rain: 'M12 2q-7 9-7 13a7 7 0 0 0 14 0q0-4-7-13ZM9 15q0 2 2 3',
  lamp: 'M9 18h6m-5 3h4M9 15c0-2-4-3-4-7a7 6 0 0 1 14 0c0 4-4 5-4 7Z',
  up: 'm5 15 7-7 7 7',
  down: 'm5 9 7 7 7-7',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M5 5l14 14M19 5 5 19',
  temp: 'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0zM12 11v7',
  wind: 'M3 9h11c6 0 3-8 0-5 M3 13h16c4 0 4-5 2-6M5 17h9c4 0 4 6 0 4',
};
export function icon(id) {
  return (
    '<svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    shapes[id] +
    '"/></svg>'
  );
}
export const logo = `<svg class="mark" width="46" height="42" viewBox="0 0 46 42" fill="none" aria-hidden="true">
 <defs><linearGradient id="lg" x2="0.88" y2="1"><stop stop-color="#c1feff"/><stop offset=".52" stop-color="#47f6eb"/><stop offset="1" stop-color="#358cff"/></linearGradient></defs>
 <path fill="url(#lg)" d="M21 1 3 11v24l7 4V15l11-6zm3 0v8l11 6v24l7-4V11zM21 14l-7 4v23l7-4zm3 0v23l7 4V18z"/></svg>`;
export function skyline() {
  return `<svg class="mini-city" viewBox="0 0 144 102" fill="none" stroke-width=".83" aria-hidden="true">
 <defs>
  <linearGradient id="wall" x2="0" y2="1"><stop stop-color="#41d6fa"/><stop offset="1" stop-color="#193761" stop-opacity=".4"/></linearGradient>
  <linearGradient id="shadow" x2=".5" y2="1"><stop stop-color="#278bb5"/><stop offset="1" stop-color="#061731"/></linearGradient>
 </defs>
 <path d="M3 65 74 37l68 28-71 34z M17 66l57-23 56 22-59 28z" fill="#1b91cb25" stroke="#54d4f6" stroke-opacity=".44"/>
 ${[
   [68, 9, 66],
   [99, 35, 39],
   [39, 34, 43],
   [72, 48, 40],
 ]
   .map(
     ([x, y, h]) => `<g transform="translate(${x} ${y})" stroke="#70deff">
 <path d="m-17 8 17-8 17 8-17 8Z" fill="#9eeaff"/>
 <path d="M-17 8L0 16v${h - 16}l-17-8Z" fill="url(#wall)"/>
 <path d="M17 8L0 16v${h - 16}l17-8Z" fill="url(#shadow)"/>
 ${Array.from({ length: Math.floor((h - 19) / 4) }, (_, i) => '<path stroke="#6bdaf8" stroke-width=".67" opacity=".76" d="M-15 ' + (13 + i * 4) + 'l14 6m2 0 14-6"/>').join('')}
 </g>`,
   )
   .join('')}</svg>`;
}

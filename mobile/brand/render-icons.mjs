// Renders every app icon PNG from the Shuttle Stats mark.
//   npm run icons            (writes into mobile/assets)
//   node brand/render-icons.mjs <outDir> [--sheet]
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, writeFileSync } from 'node:fs';

const NIGHT = '#141210'; // icon tile
const PAPER = '#F6F3EE';
const IVORY = '#F2EEE6';
const INK = '#16130F';
const RED = '#D23A2C';

const outDir = process.argv[2] ?? 'assets';
mkdirSync(outDir, { recursive: true });

/**
 * The mark, on a 1024 grid centred on (512, 512).
 * A shuttlecock seen side-on: a red cork and three feather vanes whose tips
 * rise in even steps, so the skirt also reads as a rising bar chart.
 */
export function mark({ ink = IVORY, cork = RED, scale = 1 } = {}) {
  const t = `translate(512 512) scale(${scale}) translate(-512 -512)`;
  return `<g transform="${t}">
    <g fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round">
      <path stroke-width="60" d="M466 640 L326 330 M512 630 L512 268 M554 638 L702 206"/>
      <path stroke-width="40" d="M326 330 L512 268 L702 206"/>
      <path stroke-width="44" d="M470 616 L554 616"/>
    </g>
    <circle cx="512" cy="736" r="96" fill="${cork}"/>
  </g>`;
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${body}</svg>`;

const files = {
  'icon.png': svg(`<rect width="1024" height="1024" fill="${NIGHT}"/>${mark({ scale: 0.92 })}`),
  'android-icon-background.png': svg(`<rect width="1024" height="1024" fill="${NIGHT}"/>`),
  'android-icon-foreground.png': svg(mark({ scale: 0.72 })),
  'android-icon-monochrome.png': svg(mark({ ink: '#FFFFFF', cork: '#FFFFFF', scale: 0.72 })),
  'splash-icon.png': svg(mark({ ink: INK })),
  'splash-icon-dark.png': svg(mark({ ink: IVORY })),
};

function render(name, markup, width = 1024) {
  const png = new Resvg(markup, { fitTo: { mode: 'width', value: width } }).render().asPng();
  writeFileSync(`${outDir}/${name}`, png);
  console.log(name, png.length, 'bytes');
}

for (const [name, markup] of Object.entries(files)) render(name, markup);
render('favicon.png', svg(`<rect width="1024" height="1024" rx="230" fill="${NIGHT}"/>${mark({ scale: 0.92 })}`), 48);

// Contact sheet for a visual check (not shipped): launcher squircle, Android circle mask,
// light splash, dark splash, and small sizes.
if (process.argv.includes('--sheet')) {
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1640" height="600" viewBox="0 0 1640 600">
    <rect width="1640" height="600" fill="#8A847B"/>
    <g transform="translate(30 30) scale(0.375)"><rect width="1024" height="1024" rx="230" fill="${NIGHT}"/>${mark({ scale: 0.92 })}</g>
    <g transform="translate(450 30) scale(0.375)">
      <defs><clipPath id="c"><circle cx="512" cy="512" r="512"/></clipPath></defs>
      <g clip-path="url(#c)"><rect width="1024" height="1024" fill="${NIGHT}"/>${mark({ scale: 0.72 })}</g></g>
    <g transform="translate(870 30) scale(0.375)"><rect width="1024" height="1024" fill="${PAPER}"/>${mark({ ink: INK, scale: 0.4 })}</g>
    <g transform="translate(1250 30) scale(0.375)"><rect width="1024" height="1024" fill="#0F0E0D"/>${mark({ scale: 0.4 })}</g>
    <g transform="translate(30 470) scale(0.09375)"><rect width="1024" height="1024" rx="230" fill="${NIGHT}"/>${mark({ scale: 0.92 })}</g>
    <g transform="translate(150 494) scale(0.046875)"><rect width="1024" height="1024" rx="230" fill="${NIGHT}"/>${mark({ scale: 0.92 })}</g>
    <g transform="translate(220 470) scale(0.09375)"><circle cx="512" cy="512" r="512" fill="#3A3F3B"/>${mark({ ink: '#FFFFFF', cork: '#FFFFFF', scale: 0.72 })}</g>
  </svg>`;
  render('_sheet.png', sheet, 1640);
}

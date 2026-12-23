// Generates the facets of the design "Glas" in src/ui/styles/patterns (US-GB-01 AK-6, design I6-C).
// Run with `npm run patterns` after a change; the files are committed. Two versions: one for the
// background of the app, faint, fine and gone after the upper third (D4), and a stronger one for
// the small tile of the choice. The lines are black with transparency: they only ever darken the
// background, so the light text on it never loses contrast.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(import.meta.dirname, '..', 'src', 'ui', 'styles', 'patterns');

// Opacity and width of the lines, and the share of the height at which they are gone.
const VERSIONS = [
  { suffix: '', opacity: 0.24, width: 1, end: 0.32 },
  { suffix: '-tile', opacity: 0.42, width: 1.4, end: 0.85 },
];

/** Width and height of the repeating tile. */
const WIDTH = 260;

/** One decimal is finer than a pixel and keeps the files small. */
const round = (value) => Math.round(value * 10) / 10;

/** A net of triangles, some of them in the shade; the tile repeats without a seam. */
function facets() {
  const count = 4;
  const size = WIDTH / count;
  const wrap = (i) => (i + count) % count;
  const corner = (i, j) => {
    const u = wrap(i);
    const v = wrap(j);
    return [
      round(i * size + 20 * Math.sin(u * 5.1 + v * 2.7)),
      round(j * size + 20 * Math.cos(u * 3.3 + v * 4.9)),
    ];
  };
  let lines = '';
  let areas = '';
  for (let i = -1; i <= count; i += 1) {
    for (let j = -1; j <= count; j += 1) {
      const [a, b, c, e] = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
      const seed = wrap(i) * 3 + wrap(j) * 5;
      const halves =
        seed % 2 === 1
          ? [
              [a, b, c],
              [a, c, e],
            ]
          : [
              [a, b, e],
              [b, c, e],
            ];
      halves.forEach((triangle, k) => {
        const d = `M${triangle.map((point) => point.join(' ')).join('L')}Z`;
        lines += d;
        areas += (seed + k * 2) % 3 === 0 ? d : '';
      });
    }
  }
  return { lines, areas };
}

function drawing({ opacity, width, end }) {
  const { lines, areas } = facets();
  const area = `<path d="${areas}" fill="black" fill-opacity="${round(opacity * 5) / 10}"/>`;
  const line = `<path d="${lines}" fill="none" stroke="black" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const fade = `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="white"/><stop offset="${end}" stop-color="white" stop-opacity="0"/></linearGradient><mask id="m"><rect width="100%" height="100%" fill="url(#g)"/></mask>`;
  const tile = `<pattern id="p" width="${WIDTH}" height="${WIDTH}" patternUnits="userSpaceOnUse">${area}${line}</pattern>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs>${fade}${tile}</defs><rect width="100%" height="100%" fill="url(#p)" mask="url(#m)"/></svg>\n`;
}

mkdirSync(OUT_DIR, { recursive: true });
for (const version of VERSIONS) {
  const file = `glass${version.suffix}.svg`;
  const svg = drawing(version);
  writeFileSync(path.join(OUT_DIR, file), svg);
  process.stdout.write(`${file} ${String(Math.round(svg.length / 1024))} KB\n`);
}

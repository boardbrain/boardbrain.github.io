// Generates the patterns of the designs in src/ui/styles/patterns (US-GB-01 AK-5, design I6-C):
// annual rings for "Holz", swell for "Tiefsee", bark for "Wald" and facets for "Glas". Run with
// `npm run patterns` after a change; the files are committed. Two versions each: one for the
// background of the app, faint, fine and gone after the upper third (D4), and a stronger one for
// the small tiles of the choice. The lines are black with transparency: they only ever darken the
// background, so the light text on it never loses contrast.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(import.meta.dirname, '..', 'src', 'ui', 'styles', 'patterns');

// Opacity and width of the lines, and the share of the height at which they are gone.
const VERSIONS = [
  { suffix: '', opacity: 0.24, width: 1, end: 0.32 },
  { suffix: '-tile', opacity: 0.42, width: 1.4, end: 0.85 },
];

/** One decimal is finer than a pixel and keeps the files small. */
const round = (value) => Math.round(value * 10) / 10;

/** Annual rings, a little out of round, around the point 0 0. */
function rings(count) {
  let d = '';
  let radius = 14;
  for (let i = 0; i < count; i += 1) {
    radius += 11 + 7 * Math.abs(Math.sin(i * 1.7)) + (i % 5 === 4 ? 9 : 0);
    const points = Array.from({ length: 48 }, (_, k) => {
      const a = (k * Math.PI) / 24;
      const r =
        radius *
        (1 +
          0.05 * Math.sin(2 * a + 0.5) +
          0.03 * Math.sin(3 * a + i * 0.12) +
          0.012 * Math.sin(7 * a + i * 0.3));
      return `${round(r * Math.cos(a))} ${round(r * 0.82 * Math.sin(a))}`;
    });
    d += `M${points.join('L')}Z`;
  }
  return d;
}

/** Twelve long waves above each other; the tile of 360 × 240 repeats without a seam. */
function swell() {
  const width = 360;
  return Array.from({ length: 12 }, (_, row) => {
    const phase = 0.9 * Math.sin((row * Math.PI) / 6);
    return Array.from({ length: width / 10 + 1 }, (__, i) => {
      const a = (2 * Math.PI * i * 10) / width;
      const y = row * 20 + 13 * Math.sin(a + phase) + 13 * 0.35 * Math.sin(2 * a + phase * 2.3);
      return `${i === 0 ? 'M' : 'L'}${i * 10} ${round(y)}`;
    }).join('');
  }).join('');
}

/** Furrows of bark with long knots; the tile of 180 × 240 repeats without a seam. */
function bark() {
  const furrows = Array.from({ length: 9 }, (_, i) => {
    const x = i * 20;
    const a = 5 * Math.sin(i * 2.1);
    const b = 5 * Math.cos(i * 1.3);
    return `M${x} 0C${round(x + 7 + a)} 40 ${round(x - 7 + b)} 80 ${x} 120S${round(x + 7 - b)} 200 ${x} 240`;
  });
  const knots = [
    [10, 20, 46],
    [50, 110, 60],
    [90, 40, 38],
    [130, 150, 56],
    [170, 70, 50],
    [30, 180, 34],
    [110, 190, 40],
  ].map(([x, y, h]) => `M${x} ${y}q5 ${h / 2} 0 ${h}q-5 ${-h / 2} 0 ${-h}`);
  return [...furrows, ...knots].join('');
}

/** A net of triangles, some of them in the shade; the tile of 260 × 260 repeats without a seam. */
function facets() {
  const count = 4;
  const size = 260 / count;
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

/** The rings lie around one point at the upper right; the others are tiles over the whole width. */
const PATTERNS = {
  wood: { lines: rings(34) },
  ocean: { width: 360, height: 240, lines: swell() },
  forest: { width: 180, height: 240, lines: bark() },
  glass: { width: 260, height: 260, ...facets() },
};

function drawing({ width, height, lines, areas = '' }, { opacity, width: stroke, end }) {
  const line = `fill="none" stroke="black" stroke-opacity="${opacity}" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round"`;
  const area =
    areas === ''
      ? ''
      : `<path d="${areas}" fill="black" fill-opacity="${round(opacity * 5) / 10}"/>`;
  const fade = `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="white"/><stop offset="${end}" stop-color="white" stop-opacity="0"/></linearGradient><mask id="m"><rect width="100%" height="100%" fill="url(#g)"/></mask>`;
  const path = `<path d="${lines}" ${line}/>`;
  const [tile, body] =
    width === undefined
      ? ['', `<g mask="url(#m)"><svg x="84%" y="4" overflow="visible">${path}</svg></g>`]
      : [
          `<pattern id="p" width="${width}" height="${height}" patternUnits="userSpaceOnUse">${area}${path}</pattern>`,
          '<rect width="100%" height="100%" fill="url(#p)" mask="url(#m)"/>',
        ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><defs>${fade}${tile}</defs>${body}</svg>\n`;
}

mkdirSync(OUT_DIR, { recursive: true });
for (const [name, pattern] of Object.entries(PATTERNS)) {
  for (const version of VERSIONS) {
    const file = `${name}${version.suffix}.svg`;
    const svg = drawing(pattern, version);
    writeFileSync(path.join(OUT_DIR, file), svg);
    process.stdout.write(`${file} ${String(Math.round(svg.length / 1024))} KB\n`);
  }
}

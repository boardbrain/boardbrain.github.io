import { describe, expect, it } from 'vitest';
import { ACCENT_COLORS, accentsOf, defaultAccent, THEMES, type Theme } from '@/core/settings';
import tokens from './tokens.css?raw';

/** Colour with its share of opacity; the channels go from 0 to 255. */
type Rgba = readonly [red: number, green: number, blue: number, alpha: number];

const CSS = tokens.replaceAll(/\/\*[\s\S]*?\*\//gu, '');

/** All custom properties of the rules whose selectors include `selector`. */
function propertiesOf(selector: string): ReadonlyMap<string, string> {
  const found = new Map<string, string>();
  for (const [, selectors = '', body = ''] of CSS.matchAll(/([^{}]+)\{([^{}]*)\}/gu)) {
    if (selectors.split(',').some((one) => one.trim() === selector)) {
      for (const [, name = '', value = ''] of body.matchAll(/(--[\w-]+):\s*([^;]+);/gu)) {
        found.set(name, value.replaceAll(/\s+/gu, ' ').trim());
      }
    }
  }
  return found;
}

const ROOT = propertiesOf(':root');

function designOf(theme: Theme): ReadonlyMap<string, string> {
  return new Map([...ROOT, ...propertiesOf(`[data-theme='${theme}']`)]);
}

/** Splits at the commas outside of brackets. */
function parts(text: string): readonly string[] {
  const result: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    depth += char === '(' ? 1 : char === ')' ? -1 : 0;
    if (char === ',' && depth === 0) {
      result.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  return [...result, text.slice(start).trim()];
}

/** The colour a value means in a design: hex, `var()` and `color-mix()` in sRGB. */
function colorOf(value: string, design: ReadonlyMap<string, string>): Rgba {
  const variable = /^var\((--[\w-]+)\)$/u.exec(value)?.[1];
  if (variable !== undefined) {
    const next = design.get(variable);
    if (next === undefined) {
      throw new Error(`${variable} is missing`);
    }
    return colorOf(next, design);
  }
  if (value === 'transparent') {
    return [0, 0, 0, 0];
  }
  const mix = /^color-mix\((.+)\)$/u.exec(value)?.[1];
  if (mix !== undefined) {
    const [, first = '', second = ''] = parts(mix);
    const [, color = '', percent = ''] = /^(.+) ([\d.]+)%$/u.exec(first) ?? [];
    const share = Number(percent) / 100;
    const a = colorOf(color, design);
    const b = colorOf(second, design);
    const alpha = a[3] * share + b[3] * (1 - share);
    const channel = (one: number, two: number): number =>
      alpha === 0 ? 0 : (one * a[3] * share + two * b[3] * (1 - share)) / alpha;
    return [channel(a[0], b[0]), channel(a[1], b[1]), channel(a[2], b[2]), alpha];
  }
  const hex = /^#([\da-f]+)$/u.exec(value)?.[1];
  if (hex === undefined) {
    throw new Error(`Unknown colour ${value}`);
  }
  const long = hex.length <= 4 ? hex.replaceAll(/./gu, '$&$&') : hex;
  const at = (index: number): number => Number.parseInt(long.slice(index, index + 2), 16);
  return [at(0), at(2), at(4), long.length === 8 ? at(6) / 255 : 1];
}

function over(top: Rgba, below: Rgba): Rgba {
  const channel = (one: number, two: number): number => one * top[3] + two * (1 - top[3]);
  return [channel(top[0], below[0]), channel(top[1], below[1]), channel(top[2], below[2]), 1];
}

function luminance([red, green, blue]: Rgba): number {
  const linear = (channel: number): number => {
    const share = channel / 255;
    return share <= 0.040_45 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

function contrast(one: Rgba, two: Rgba): number {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

/**
 * Everything text can stand on in a design: the background, also at the bright middle of each glow,
 * and the boxes on it. The pattern is left out: its lines only darken the background.
 */
function groundsOf(theme: Theme): readonly (readonly [name: string, color: Rgba])[] {
  const design = designOf(theme);
  const surface = colorOf('var(--color-surface)', design);
  const glows = parts(design.get('--background-image') ?? '').map((gradient) => {
    const peak = / (#[\da-f]+) 0%/u.exec(gradient)?.[1];
    return over(colorOf(peak ?? '', design), surface);
  });
  const pages: readonly (readonly [string, Rgba])[] = [
    ['surface', surface],
    ...glows.map((glow, index) => [`glow ${String(index + 1)}`, glow] as const),
  ];
  const boxes = ['raised', 'overlay'].flatMap((box) => [
    ...pages.map(
      ([name, page]) =>
        [
          `${box} on ${name}`,
          over(colorOf(`var(--color-surface-${box}-box)`, design), page),
        ] as const,
    ),
    [`${box} closed`, colorOf(`var(--color-surface-${box}-solid)`, design)] as const,
  ]);
  return [...pages, ...boxes];
}

/** The pairs below the limit, so a failure names them. */
function below(
  limit: number,
  theme: Theme,
  colors: readonly string[],
  grounds = groundsOf(theme),
): readonly string[] {
  const design = designOf(theme);
  return colors.flatMap((color) =>
    grounds.flatMap(([name, ground]) => {
      const value = contrast(over(colorOf(`var(${color})`, design), ground), ground);
      return value < limit ? [`${color} on ${name}: ${value.toFixed(2)}`] : [];
    }),
  );
}

describe('US-GB-01 designs and accents of the settings', () => {
  it('has a block in the design tokens for every design and accent (NFA-GB-03)', () => {
    for (const theme of THEMES) {
      expect(propertiesOf(`[data-theme='${theme}']`).has('--color-surface')).toBe(true);
    }
    const accents = [...CSS.matchAll(/data-accent='([a-z-]+)'/gu)].map((match) => match[1]);
    expect([...accents].sort()).toEqual([...ACCENT_COLORS].sort());
  });

  it('AK-2: every design brings the default accent the choice marks', () => {
    for (const theme of THEMES) {
      expect(designOf(theme).get('--color-accent')).toBe(
        `var(--color-accent-${defaultAccent(theme)})`,
      );
    }
  });

  it('AK-5: only "Glas" has facets, in the app and in its tile', () => {
    for (const theme of THEMES) {
      const isGlass = theme === 'glass';
      const design = designOf(theme);
      expect(design.get('--pattern')).toBe(isGlass ? "url('./patterns/glass.svg')" : 'none');
      expect(design.get('--pattern-tile')).toBe(
        isGlass ? "url('./patterns/glass-tile.svg')" : 'none',
      );
    }
  });
});

describe('NFA-GB-02 contrast in every design', () => {
  it.each(THEMES)('%s: text, accents and gold reach 4.5:1 on everything they stand on', (theme) => {
    const accents = accentsOf(theme).map((accent) => `--color-accent-${accent}-text`);
    expect(
      below(4.5, theme, ['--color-text', '--color-text-muted', '--color-gold', ...accents]),
    ).toEqual([]);
  });

  it.each(THEMES)('%s: the red of deleting reaches 4.5:1 below the glow and in boxes', (theme) => {
    // It never stands at the very top of a page, where a glow is brightest.
    const grounds = groundsOf(theme).filter(([name]) => !name.startsWith('glow'));
    expect(below(4.5, theme, ['--color-danger-text'], grounds)).toEqual([]);
  });

  it.each(THEMES)('%s: Catan and group colours reach 3:1 on the background', (theme) => {
    const colors = [...ROOT.keys()].filter((name) =>
      /^--color-(?:catan|group)-[a-z]+$/u.test(name),
    );
    expect(colors.length).toBe(16);
    const surface = groundsOf(theme).filter(([name]) => name === 'surface');
    expect(below(3, theme, colors, surface)).toEqual([]);
  });

  it.each(THEMES)('%s: the score pad is readable (4.5:1)', (theme) => {
    const design = designOf(theme);
    const paper = colorOf('var(--color-pad-paper)', design);
    const field = colorOf('var(--color-pad-field)', design);
    expect(
      below(
        4.5,
        theme,
        ['--color-pad-ink', '--color-pad-ink-muted'],
        [
          ['paper', paper],
          ['field', field],
        ],
      ),
    ).toEqual([]);
  });

  it('white text on every accent reaches 4.5:1', () => {
    const grounds = ACCENT_COLORS.map(
      (accent) => [accent, colorOf(`var(--color-accent-${accent})`, ROOT)] as const,
    );
    expect(below(4.5, 'wood', ['--color-on-accent'], grounds)).toEqual([]);
  });
});

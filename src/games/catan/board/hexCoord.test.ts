import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { addHex, hexesWithin, hexKey, type HexCoord } from './hexCoord';

const FC_SEED = 20261027;

// Steps from the centre, as the reference for the hexes within a radius.
function stepsFromCentre(hex: HexCoord): number {
  return Math.max(Math.abs(hex.q), Math.abs(hex.r), Math.abs(hex.q + hex.r));
}

describe('Architecture 5.2 axial hex coordinates', () => {
  it('builds a key from q and r', () => {
    expect(hexKey({ q: 1, r: -2 })).toBe('1,-2');
    expect(hexKey({ q: -0, r: 0 })).toBe('0,0');
  });

  it('adds two coordinates', () => {
    expect(addHex({ q: 1, r: -2 }, { q: -1, r: 1 })).toEqual({ q: 0, r: -1 });
  });

  it('FA-PL-07: lists the hexes within a radius row by row, left to right', () => {
    expect(hexesWithin(0)).toEqual([{ q: 0, r: 0 }]);
    expect(hexesWithin(1)).toEqual([
      { q: 0, r: -1 },
      { q: 1, r: -1 },
      { q: -1, r: 0 },
      { q: 0, r: 0 },
      { q: 1, r: 0 },
      { q: -1, r: 1 },
      { q: 0, r: 1 },
    ]);
  });

  it('contains exactly the hexes within the radius (property)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 6 }), (radius) => {
        const hexes = hexesWithin(radius);
        return (
          hexes.length === 3 * radius * radius + 3 * radius + 1 &&
          new Set(hexes.map(hexKey)).size === hexes.length &&
          hexes.every((hex) => stepsFromCentre(hex) <= radius)
        );
      }),
      { seed: FC_SEED },
    );
  });
});

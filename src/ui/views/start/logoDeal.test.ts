import { describe, expect, it } from 'vitest';
import { dealtCard, dealtPose, isCovered, TAPS_TO_FIND } from './logoDeal';

describe('US-GB-01 AK-6 Dealing cards onto the logo (design I6-C)', () => {
  it('deals the four suits, then the crystal, and goes on without an end', () => {
    const suits = Array.from({ length: 11 }, (_, index) => dealtCard(index + 1).suit);
    expect(suits).toEqual([
      ...['spade', 'heart', 'diamond', 'club', 'crystal'],
      ...['spade', 'heart', 'diamond', 'club', 'crystal'],
      'spade',
    ]);
    expect(suits.indexOf('crystal') + 1).toBe(TAPS_TO_FIND);
  });

  it('turns neighbouring cards differently, also from one round to the next', () => {
    for (let tap = 1; tap <= TAPS_TO_FIND; tap += 1) {
      expect(dealtCard(tap).angle).not.toBe(dealtCard(tap + 1).angle);
    }
  });

  it('starts a card unseen above the pile and lays it down at its angle', () => {
    const start = dealtPose(0, 8);
    expect(start.opacity).toBe(0);
    expect(start.y).toBeLessThan(0);
    expect(start.scale).toBeGreaterThan(1);
    expect(dealtPose(1, 8)).toEqual({ x: 0, y: 0, angle: 8, scale: 1, opacity: 1 });
  });

  it('comes down steadily, without a step back', () => {
    const heights = Array.from({ length: 21 }, (_, step) => dealtPose(step / 20, 5).y);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });

  it('covers a card only below four newer ones that lie', () => {
    const lying = { hasLanded: true, isLeaving: false };
    const flying = { hasLanded: false, isLeaving: false };
    const leaving = { hasLanded: true, isLeaving: true };
    expect(isCovered([lying, lying, lying, lying], 0)).toBe(false);
    expect(isCovered([lying, lying, lying, lying, flying], 0)).toBe(false);
    expect(isCovered([lying, lying, lying, lying, leaving], 0)).toBe(false);
    expect(isCovered([lying, lying, lying, lying, lying], 0)).toBe(true);
    expect(isCovered([lying, lying, lying, lying, lying], 1)).toBe(false);
    expect(isCovered([leaving, lying, lying, lying, lying], 0)).toBe(false);
    expect(isCovered([], 0)).toBe(false);
  });
});

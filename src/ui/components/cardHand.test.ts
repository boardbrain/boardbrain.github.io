import { describe, expect, it } from 'vitest';
import {
  arcDrop,
  CARD_HEIGHT,
  contentLift,
  CARD_PIVOT,
  cardPose,
  cardPoseAt,
  ICON_SIZE,
  iconPoseAt,
  cardRotation,
  FANNED_ICON_TOP,
  foldedIconTop,
  NAME_TOP,
  handState,
  isCompactHand,
  isHandFolded,
} from './cardHand';

describe('Design D-3 card hand', () => {
  it('fans two cards symmetrically by 9° per card', () => {
    expect([0, 1].map((index) => cardRotation(index, 2))).toEqual([-4.5, 4.5]);
  });

  it('keeps the middle card upright with an odd count', () => {
    expect([0, 1, 2, 3, 4].map((index) => cardRotation(index, 5))).toEqual([-18, -9, 0, 9, 18]);
  });

  it('gets narrower cards from six cards, but keeps the form of the fan (I6-B)', () => {
    expect(isCompactHand(5)).toBe(false);
    expect(isCompactHand(6)).toBe(true);
    expect([0, 5].map((index) => cardRotation(index, 6))).toEqual([-22.5, 22.5]);
  });

  it('I4-B, I6-B: has narrower cards on a screen below 360 px, the fan as usual', () => {
    expect(isCompactHand(4, true)).toBe(true);
    expect(isCompactHand(4, false)).toBe(false);
  });

  it('I6-B: lays the fanned cards on an arc, the outer ones deepest, symbol and name moved up', () => {
    const drops = [0, 1, 2, 3, 4].map((index) => arcDrop(index, 5));
    expect(drops[2]).toBe(0);
    expect(drops[0]).toBeCloseTo(drops[4] ?? 0);
    expect(drops[1]).toBeGreaterThan(3);
    expect(drops[0]).toBeGreaterThan(3 * (drops[1] ?? 0));
    expect(drops[0]).toBeLessThan(FANNED_ICON_TOP);
    expect(contentLift(0, 5)).toBeCloseTo(drops[0] ?? 0);
    expect(iconPoseAt(0, 5, 0, 0).top).toBeCloseTo(FANNED_ICON_TOP - (drops[0] ?? 0));
    expect(contentLift(0, 7)).toBe(FANNED_ICON_TOP - 4);
  });

  it('I6-B: does not pull the active card out of the fanned hand', () => {
    expect(cardPose(2, 5, true, 'fanned')).toEqual(cardPose(2, 5, false, 'fanned'));
    expect(cardPose(2, 5, true, 'open')).toEqual({ rotate: 0, y: 16 });
  });
});

describe('Design K-3 folded card hand', () => {
  it('is fanned out on a phone only on the start view', () => {
    expect(isHandFolded('/', true)).toBe(false);
    expect(
      ['/verwaltung', '/verwaltung/personen/abc', '/partie', '/diagnose'].map((path) =>
        isHandFolded(path, true),
      ),
    ).toEqual([true, true, true, true]);
  });

  it('stays fanned out on tablets and PCs', () => {
    expect(
      ['/', '/verwaltung', '/verwaltung/personen/abc'].map((path) => isHandFolded(path, false)),
    ).toEqual([false, false, false]);
  });

  it('opens by a long press only where it is folded', () => {
    expect(handState('/', true, true)).toBe('fanned');
    expect(handState('/verwaltung', false, true)).toBe('fanned');
    expect(handState('/verwaltung', true, false)).toBe('folded');
    expect(handState('/verwaltung', true, true)).toBe('open');
  });

  it('keeps the poses of design D-3 when fanned or opened', () => {
    expect(cardPose(0, 2, false, 'fanned')).toEqual({ rotate: -4.5, y: 16 + arcDrop(0, 2) });
    expect(cardPose(1, 2, true, 'open')).toEqual({ rotate: 4.5, y: 16 + arcDrop(1, 2) });
  });

  it('folds into a flat arc of 3° per card; the active card shows 30 px, the others 25 px', () => {
    const poses = [0, 1, 2, 3, 4].map((index) => cardPose(index, 5, index === 1, 'folded'));

    expect(poses.map(({ rotate }) => rotate)).toEqual([-6, -3, 0, 3, 6]);
    expect(poses.map(({ y }) => CARD_HEIGHT - y)).toEqual([25, 30, 25, 25, 25]);
  });

  it('centres the small symbol in the visible part, a little higher on turned cards', () => {
    expect(foldedIconTop(1, 3, true, 16)).toBe(7);
    expect(foldedIconTop(1, 3, false, 16)).toBe(4.5);
    expect(foldedIconTop(0, 5, false, 16)).toBeLessThan(4.5);
    expect(foldedIconTop(0, 5, false, 16)).toBeGreaterThanOrEqual(1);
  });

  it('never moves the small symbol above the card', () => {
    expect(foldedIconTop(0, 2, false, 40)).toBe(1);
  });
});

describe('Design K-20 gliding symbol', () => {
  it('centres symbol and name on a fanned or opened card', () => {
    expect(iconPoseAt(1, 3, 0, 1)).toEqual({ top: FANNED_ICON_TOP, scale: 1 });
    expect(iconPoseAt(1, 3, 0, 0)).toEqual({ top: FANNED_ICON_TOP, scale: 1 });
    // symbol 22 + gap 2 + name 17 = 41 px in the middle of 104 px
    expect(FANNED_ICON_TOP).toBe(31.5);
    expect(NAME_TOP).toBe(55.5);
  });

  it('moves the same symbol to the top of a folded card and shrinks it to 16 px', () => {
    const pose = iconPoseAt(1, 3, 1, 1);
    expect(pose.top).toBeCloseTo(foldedIconTop(1, 3, true, 16));
    expect(pose.scale).toBeCloseTo(16 / 22);
  });
});

describe('K-22 symbol and card move as one', () => {
  const steps = Array.from({ length: 11 }, (_, step) => step / 10);

  it('meets the poses of fanned and folded cards at both ends', () => {
    for (const index of [0, 1, 2]) {
      for (const isActive of [false, true]) {
        const active = isActive ? 1 : 0;
        expect(cardPoseAt(index, 3, 0, active)).toEqual(cardPose(index, 3, isActive, 'fanned'));
        expect(cardPoseAt(index, 3, 1, active)).toEqual(cardPose(index, 3, isActive, 'folded'));
        expect(iconPoseAt(index, 3, 1, active).top).toBeCloseTo(
          foldedIconTop(index, 3, isActive, 16),
        );
      }
    }
  });

  it('keeps the symbol inside the visible part of its card at every step of the way', () => {
    for (const count of [3, 5, 6]) {
      for (let index = 0; index < count; index += 1) {
        for (const fold of steps) {
          for (const active of steps) {
            const { rotate, y } = cardPoseAt(index, count, fold, active);
            const visible =
              CARD_HEIGHT - CARD_PIVOT + (CARD_PIVOT - y) * Math.cos((rotate * Math.PI) / 180);
            const { top, scale } = iconPoseAt(index, count, fold, active);
            expect(top).toBeGreaterThanOrEqual(1);
            expect(top + ICON_SIZE * scale).toBeLessThanOrEqual(visible);
          }
        }
      }
    }
  });
});

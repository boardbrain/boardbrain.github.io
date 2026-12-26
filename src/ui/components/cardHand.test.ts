import { describe, expect, it } from 'vitest';
import {
  CARD_HEIGHT,
  cardHeight,
  cardPivot,
  COMPACT_CARD_HEIGHT,
  contentScale,
  cardPose,
  cardPoseAt,
  ICON_SIZE,
  iconPoseAt,
  cardRotation,
  fanForm,
  fannedIconTop,
  foldedIconTop,
  nameTop,
  handState,
  isCompactHand,
  isHandFolded,
} from './cardHand';

describe('Design D-3 card hand', () => {
  it('I6-B: fans two cards symmetrically by 6° per card', () => {
    expect([0, 1].map((index) => cardRotation(index, 2))).toEqual([-3, 3]);
  });

  it('keeps the middle card upright with an odd count', () => {
    expect([0, 1, 2, 3, 4].map((index) => cardRotation(index, 5))).toEqual([-12, -6, 0, 6, 12]);
  });

  it('gets narrower cards from six cards, but keeps the form of the fan (I6-B)', () => {
    expect(isCompactHand(5)).toBe(false);
    expect(isCompactHand(6)).toBe(true);
    expect([0, 5].map((index) => cardRotation(index, 6))).toEqual([-15, 15]);
  });

  it('I4-B, I6-B: has narrower cards on a screen below 360 px, the fan as usual', () => {
    expect(isCompactHand(4, true)).toBe(true);
    expect(isCompactHand(4, false)).toBe(false);
  });

  it('I6-B: scales a smaller card down instead of stretching it (PO 19.12.2026)', () => {
    expect(cardHeight(false)).toBe(CARD_HEIGHT);
    expect(cardHeight(true)).toBe(COMPACT_CARD_HEIGHT);
    // 70 x 85 px has the proportions of 86 x 104 px
    expect(COMPACT_CARD_HEIGHT / 70).toBeCloseTo(CARD_HEIGHT / 86, 1);
    expect(contentScale(COMPACT_CARD_HEIGHT)).toBeCloseTo(70 / 86, 2);
  });

  it('I6-B: keeps the folded hand of smaller cards as it is, 25 and 30 px visible', () => {
    expect(cardPose(0, 5, false, 'folded', COMPACT_CARD_HEIGHT).y).toBe(COMPACT_CARD_HEIGHT - 25);
    expect(cardPose(0, 5, true, 'folded', COMPACT_CARD_HEIGHT).y).toBe(COMPACT_CARD_HEIGHT - 30);
    expect(cardPose(0, 5, true, 'folded', COMPACT_CARD_HEIGHT).rotate).toBe(-6);
  });

  it('I6-B: does not pull the active card out of the fanned hand of a phone', () => {
    expect(cardPose(2, 5, true, 'fanned')).toEqual(cardPose(2, 5, false, 'fanned'));
    expect(cardPose(2, 5, true, 'open')).toEqual({ rotate: 0, y: 16 });
  });

  it('K-55: lifts the active card by 6 px on tablets and PCs', () => {
    for (const index of [0, 1, 2, 3, 4]) {
      const active = cardPose(index, 5, true, 'fanned', CARD_HEIGHT, 'arc');
      const rest = cardPose(index, 5, false, 'fanned', CARD_HEIGHT, 'arc');
      expect(active.rotate).toBe(rest.rotate);
      expect(rest.y - active.y).toBeCloseTo(6);
      // The card keeps its place inside the hand, so it never covers the view above.
      expect(active.y).toBeGreaterThan(0);
    }
  });

  it('K-55: lifts a smaller active card less, in proportion to its height', () => {
    const active = cardPose(2, 5, true, 'fanned', COMPACT_CARD_HEIGHT, 'arc');
    const rest = cardPose(2, 5, false, 'fanned', COMPACT_CARD_HEIGHT, 'arc');
    expect(rest.y - active.y).toBeCloseTo(6 * contentScale(COMPACT_CARD_HEIGHT));
  });
});

describe('K-55 gentle arc of the fanned hand on tablets and PCs', () => {
  const places = [0, 1, 2, 3, 4];

  // Highest point of a card with its rounded corners (10 px), above the bottom of the hand.
  function highestPoint(index: number, form: 'level' | 'arc'): number {
    const { rotate, y } = cardPose(index, 5, false, 'fanned', CARD_HEIGHT, form);
    const angle = (Math.abs(rotate) * Math.PI) / 180;
    const pivot = cardPivot(CARD_HEIGHT);
    const corner = (86 / 2 - 10) * Math.sin(angle) + (pivot - y - 10) * Math.cos(angle) + 10;
    return corner - (pivot - CARD_HEIGHT);
  }

  it('uses the arc on tablets and PCs, phones keep the level cards (H0)', () => {
    expect(fanForm(false)).toBe('arc');
    expect(fanForm(true)).toBe('level');
    expect(places.map((index) => cardPose(index, 5, false, 'fanned').y)).toEqual([
      16, 16, 16, 16, 16,
    ]);
  });

  it('sinks the cards by 450 px * (1 - cos) with the middle 6 px higher, turned as before', () => {
    const poses = places.map((index) => cardPose(index, 5, false, 'fanned', CARD_HEIGHT, 'arc'));

    expect(poses.map(({ rotate }) => rotate)).toEqual([-12, -6, 0, 6, 12]);
    expect(poses.map(({ y }) => Number(y.toFixed(2)))).toEqual([19.83, 12.47, 10, 12.47, 19.83]);
  });

  it('lets no outer card stand out above the middle card', () => {
    const above = places.map((index) => highestPoint(index, 'arc') - highestPoint(2, 'arc'));

    expect(above.map((px) => Math.round(px * 10) / 10)).toEqual([-5.5, 0.3, 0, 0.3, -5.5]);
    // before, as still on phones
    expect(highestPoint(0, 'level') - highestPoint(2, 'level')).toBeCloseTo(4.2, 1);
  });

  it('keeps the form of the arc with smaller cards and does not touch the folded hand', () => {
    const scale = contentScale(COMPACT_CARD_HEIGHT);
    for (const index of [0, 2, 5]) {
      const small = cardPose(index, 6, false, 'fanned', COMPACT_CARD_HEIGHT, 'arc');
      const normal = cardPose(index, 6, false, 'fanned', CARD_HEIGHT, 'arc');
      expect(small.y).toBeCloseTo(normal.y * scale);
      expect(cardPose(index, 6, true, 'folded', CARD_HEIGHT, 'arc')).toEqual(
        cardPose(index, 6, true, 'folded', CARD_HEIGHT, 'level'),
      );
    }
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
    expect(cardPose(0, 2, false, 'fanned')).toEqual({ rotate: -3, y: 16 });
    expect(cardPose(1, 2, true, 'open')).toEqual({ rotate: 3, y: 16 });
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
    expect(iconPoseAt(0, 2, 0, 1)).toEqual({ top: fannedIconTop(), scale: 1 });
    expect(iconPoseAt(1, 2, 0, 0)).toEqual({ top: fannedIconTop(), scale: 1 });
    // symbol 22 + gap 2 + name 17 = 41 px in the middle of 104 px
    expect(fannedIconTop()).toBe(31.5);
    expect(nameTop()).toBe(55.5);
  });

  it('I6-B: centres the scaled down symbol and name on a smaller card, on every card', () => {
    const scale = contentScale(COMPACT_CARD_HEIGHT);
    for (const index of [0, 2, 4]) {
      expect(iconPoseAt(index, 5, 0, 0, COMPACT_CARD_HEIGHT)).toEqual({
        top: fannedIconTop(COMPACT_CARD_HEIGHT),
        scale,
      });
    }
    const top = fannedIconTop(COMPACT_CARD_HEIGHT);
    const bottom = nameTop(COMPACT_CARD_HEIGHT) + 17 * scale;
    expect((top + bottom) / 2).toBeCloseTo(COMPACT_CARD_HEIGHT / 2);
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
    for (const height of [CARD_HEIGHT, COMPACT_CARD_HEIGHT]) {
      const pivot = cardPivot(height);
      for (const count of [3, 6]) {
        for (let index = 0; index < count; index += 1) {
          for (const fold of steps) {
            for (const active of steps) {
              const { rotate, y } = cardPoseAt(index, count, fold, active, height);
              const visible = height - pivot + (pivot - y) * Math.cos((rotate * Math.PI) / 180);
              const { top, scale } = iconPoseAt(index, count, fold, active, height);
              expect(top).toBeGreaterThanOrEqual(1);
              expect(top + ICON_SIZE * scale).toBeLessThanOrEqual(visible);
            }
          }
        }
      }
    }
  });
});

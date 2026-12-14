import { aCustomGame, aGroup, aPerson, TEST_NOW } from '@tests/support/masterDataFakes';
import { describe, expect, it } from 'vitest';
import { withArchived } from './archive';

const LATER = '2026-12-14T20:00:00.000Z';

describe('FA-VW-05 archive and revive', () => {
  it('US-VW-01 AK-4: archives a person and keeps everything else', () => {
    const person = aPerson();

    expect(withArchived(person, true, LATER)).toEqual({
      ...person,
      archived: true,
      updatedAt: LATER,
    });
  });

  it('US-VW-03 AK-1: archives a table with its members, colours and binding', () => {
    const group = aGroup({ binding: { kind: 'global', excludesCatan: true } });

    expect(withArchived(group, true, LATER)).toEqual({
      ...group,
      archived: true,
      updatedAt: LATER,
    });
  });

  it('US-VW-03 AK-2, US-VW-04 AK-4: revives a table and a game', () => {
    const group = aGroup({ archived: true });
    const game = aCustomGame({ archived: true, scoring: 'lowest-wins' });

    expect(withArchived(group, false, LATER)).toEqual({
      ...group,
      archived: false,
      updatedAt: LATER,
    });
    expect(withArchived(game, false, LATER)).toEqual({
      ...game,
      archived: false,
      updatedAt: LATER,
    });
  });

  it('keeps the moment of creation', () => {
    expect(withArchived(aPerson(), true, LATER).createdAt).toBe(TEST_NOW);
  });
});

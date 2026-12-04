import { describe, expect, it } from 'vitest';
import type { RestorePreview } from '@/app/services/backupService';
import type { KindChanges, SnapshotKey, SnapshotReason } from '@/core/backup';
import {
  parseLocalDate,
  toGroupId,
  toMatchId,
  toPersonId,
  type LocalDate,
  type Match,
} from '@/core/model';
import { aCustomGame, aGroup, aPerson } from '@tests/support/masterDataFakes';
import { aMatch } from '@tests/support/resultFakes';
import {
  REASON_TEXT,
  consequenceParts,
  snapshotMoment,
  snapshotSections,
  snapshotWhen,
  storageSize,
} from './snapshotsModel';
import { t } from '@/i18n/t';

// Friday, 4 December 2026, 22:40 at the place of the device.
const NOW = new Date(2026, 11, 4, 22, 40);

function at(day: number, hours: number, minutes = 0, month = 11): string {
  return new Date(2026, month, day, hours, minutes).toISOString();
}

function key(createdAt: string, reason: SnapshotReason = 'daily'): SnapshotKey {
  return { id: createdAt, createdAt, reason };
}

function date(value: string): LocalDate {
  const parsed = parseLocalDate(value);
  if (!parsed.ok) {
    throw new Error('a calendar day');
  }
  return parsed.value;
}

describe('US-DS-02 AK-1 the list of snapshots (design I4-C L2)', () => {
  it('names each occasion as Specification 3.10 does', () => {
    expect(Object.values(REASON_TEXT).map((text) => t(text))).toEqual([
      'Vor Import',
      'Vor Wiederherstellung',
      'Vor Löschen',
      'Vor Bearbeiten',
      'Vor Update',
      'Täglich',
      'Manuell',
    ]);
  });

  it('says "gerade eben" within a minute, today the time, otherwise day and time', () => {
    expect(snapshotWhen(at(4, 22, 40), NOW, true)).toBe('gerade eben');
    // Taken after the last tick of the clock of the view.
    expect(snapshotWhen(new Date(NOW.getTime() + 10_000).toISOString(), NOW, true)).toBe(
      'gerade eben',
    );
    expect(snapshotWhen(at(4, 22, 41), NOW, true)).toBe('22:41');
    expect(snapshotWhen(at(4, 9, 5), NOW, true)).toBe('09:05');
    expect(snapshotWhen(at(4, 9, 5), NOW)).toBe('heute, 09:05');
    expect(snapshotWhen(at(3, 21, 40), NOW)).toBe('gestern, 21:40');
    expect(snapshotWhen(at(28, 10, 15, 10), NOW)).toBe('Sa, 28.11., 10:15');
  });

  it('names the moment in the sheet always with day and time', () => {
    expect(snapshotMoment(at(4, 22, 40), NOW)).toBe('heute, 22:40');
    expect(snapshotMoment(at(28, 10, 15, 10), NOW)).toBe('Sa, 28.11., 10:15');
  });

  it('groups newest first into today, the last 2 weeks and older', () => {
    const sections = snapshotSections(
      [
        key(at(4, 22, 40), 'manual'),
        key(at(4, 8)),
        key(at(3, 21, 40), 'before-delete'),
        key(at(21, 9, 0, 10)),
        key(at(20, 9, 0, 10)),
        key(at(9, 9, 0, 10), 'before-import'),
      ],
      NOW,
    );

    expect(sections.map(({ section, rows }) => [section, rows.map((row) => row.when)])).toEqual([
      ['heute', ['gerade eben', '08:00']],
      ['zweiWochen', ['gestern, 21:40', 'Sa, 21.11., 09:00']],
      ['aelter', ['Fr, 20.11., 09:00', 'Mo, 09.11., 09:00']],
    ]);
    expect(snapshotSections([], NOW)).toEqual([]);
  });

  it('counts a snapshot of a clock set back as today', () => {
    const [section] = snapshotSections([key(at(5, 10))], NOW);

    expect(section?.section).toBe('heute');
  });
});

function changes<T>(fields: Partial<KindChanges<T>> = {}): KindChanges<T> {
  return { lost: [], back: [], reset: [], ...fields };
}

function preview(fields: Partial<RestorePreview['changes']>): RestorePreview {
  return {
    snapshot: key(at(3, 21, 40)),
    changes: {
      persons: changes(),
      groups: changes(),
      games: changes(),
      matches: changes(),
      ...fields,
    },
    groups: [aGroup({ name: 'Spieleabend' })],
    games: [aCustomGame({ name: 'Uno' })],
  };
}

function matchOn(day: string, index: number): Match {
  return aMatch({
    id: toMatchId(`00000000-0000-4000-8000-0000000000${String(index).padStart(2, '0')}`),
    date: date(day),
  });
}

describe('US-DS-02 AK-2, FA-DS-08 the consequences of restoring (design I4-C T1)', () => {
  it('lists lost, back and reset in this order, with the records by name', () => {
    const parts = consequenceParts(
      preview({
        matches: changes({ reset: [matchOn('2026-12-03', 1)], lost: [matchOn('2026-12-04', 2)] }),
        persons: changes({ back: [aPerson({ name: 'Person A' })] }),
        groups: changes({
          lost: [aGroup({ id: toGroupId('00000000-0000-4000-8000-0000000000c9'), name: 'Neu' })],
        }),
      }),
      NOW,
    );

    expect(
      parts.map(({ part, summary, items }) => [part, summary, items.map((item) => item.text)]),
    ).toEqual([
      ['lost', '1 Partie · 1 Tisch', ['Uno · heute · Spieleabend', 'Tisch: Neu']],
      ['back', '1 Person', ['Person: Person A']],
      ['reset', '1 Partie', ['Uno · gestern · Spieleabend']],
    ]);
  });

  it('names at most 3 of a kind, more only as a number', () => {
    const persons = [1, 2, 3, 4].map((index) =>
      aPerson({
        id: toPersonId(`00000000-0000-4000-8000-0000000000${String(index)}0`),
        name: `Person ${String(index)}`,
      }),
    );
    const games = [aCustomGame({ name: 'Skyjo' })];

    const [part] = consequenceParts(
      preview({ persons: changes({ lost: persons }), games: changes({ lost: games }) }),
      NOW,
    );

    expect(part).toEqual({
      part: 'lost',
      summary: '4 Personen · 1 Spiel',
      items: [{ id: games[0]?.id, text: 'Spiel: Skyjo' }],
    });
  });

  it('a match whose table is unknown is named by game and day', () => {
    const [part] = consequenceParts(
      { ...preview({ matches: changes({ lost: [matchOn('2026-11-28', 3)] }) }), groups: [] },
      NOW,
    );

    expect(part?.items.map((item) => item.text)).toEqual(['Uno · Sa, 28.11.']);
  });

  it('AK-5: nothing if the state is the same as now', () => {
    expect(consequenceParts(preview({}), NOW)).toEqual([]);
  });
});

describe('US-IS-03 the used storage', () => {
  it('in KB below one MB, at least 1, otherwise MB with one decimal below 10', () => {
    expect(storageSize(0)).toBe('1 KB');
    expect(storageSize(840_400)).toBe('840 KB');
    expect(storageSize(1_240_000)).toBe('1,2 MB');
    expect(storageSize(12_600_000)).toBe('13 MB');
  });
});

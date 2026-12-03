import { describe, expect, it } from 'vitest';
import { readExportFile } from '@/core/exchange';
import { SUPPORTED_GAME_IDS } from '@/games/registry';

// NFA-DH-04, Architecture 8.2: one example file per format version stays in
// `tests/fixtures/exports` for good and is never changed. Every later app must read all of them;
// a change of the format adds a step to the migration chain and a new file.

const FILES = Object.entries(
  import.meta.glob<unknown>('../fixtures/exports/*.json', { eager: true, import: 'default' }),
);

describe('NFA-DH-04 export files of every format version', () => {
  it('has the file of format version 1', () => {
    expect(FILES.map(([name]) => name)).toContain('../fixtures/exports/format-1.json');
  });

  it.each(FILES)('reads %s completely', (_, raw) => {
    const file = readExportFile(raw, { builtInGameIds: SUPPORTED_GAME_IDS });

    expect(file.ok).toBe(true);
  });

  it('format version 1 holds every kind of record with all optional fields', () => {
    const [, raw] = FILES.find(([name]) => name.endsWith('format-1.json')) ?? [];
    const file = readExportFile(raw, { builtInGameIds: SUPPORTED_GAME_IDS });

    expect(file.ok && file.value.scope).toEqual({ type: 'full' });
    expect(
      file.ok && {
        persons: file.value.data.persons.length,
        groups: file.value.data.groups.length,
        games: file.value.data.games.length,
        matches: file.value.data.matches.length,
      },
    ).toEqual({ persons: 4, groups: 3, games: 3, matches: 4 });
  });
});

import { describe, expect, it } from 'vitest';
import { parseLocalDate, parseLocalTime, type LocalDateTime } from '@/core/model';
import { assert } from '@/core/shared';
import { exportFileName, fileNamePart } from './fileName';

function moment(date: string, time: string): LocalDateTime {
  const day = parseLocalDate(date);
  const clock = parseLocalTime(time);
  assert(day.ok && clock.ok, 'a valid moment');
  return { date: day.value, time: clock.value };
}

const EVENING = moment('2026-12-03', '18:30');

describe('US-EI-01 AK-4 name of an export file (Architecture 8.1)', () => {
  it('AK-4: names date, time and scope of a backup', () => {
    expect(exportFileName({ type: 'full' }, EVENING)).toBe(
      'boardbrain_2026-12-03_1830_backup.json.txt',
    );
  });

  it('AK-4: names the time with leading zeros', () => {
    expect(exportFileName({ type: 'full' }, moment('2027-01-05', '07:05'))).toBe(
      'boardbrain_2027-01-05_0705_backup.json.txt',
    );
  });

  it('AK-4: names one table, one game or the table of chosen matches', () => {
    expect(exportFileName({ type: 'groups', names: ['WG Hauptstraße'] }, EVENING)).toBe(
      'boardbrain_2026-12-03_1830_table-wg-hauptstrasse.json.txt',
    );
    expect(exportFileName({ type: 'games', names: ['Skyjo'] }, EVENING)).toBe(
      'boardbrain_2026-12-03_1830_game-skyjo.json.txt',
    );
    expect(exportFileName({ type: 'matches', groupName: 'Spieleabend' }, EVENING)).toBe(
      'boardbrain_2026-12-03_1830_matches-spieleabend.json.txt',
    );
  });

  it('AK-4: counts several tables or games', () => {
    expect(exportFileName({ type: 'groups', names: ['A', 'B', 'C'] }, EVENING)).toBe(
      'boardbrain_2026-12-03_1830_3-tables.json.txt',
    );
    expect(exportFileName({ type: 'games', names: ['Uno', 'Skyjo'] }, EVENING)).toBe(
      'boardbrain_2026-12-03_1830_2-games.json.txt',
    );
  });

  it('AK-4: keeps only the word when nothing of the name is left', () => {
    expect(exportFileName({ type: 'groups', names: ['🎲🎲'] }, EVENING)).toBe(
      'boardbrain_2026-12-03_1830_table.json.txt',
    );
  });
});

describe('a name as part of a file name', () => {
  it('spells out umlauts and drops other accents', () => {
    expect(fileNamePart('Über Öl, Äpfel & Grüße')).toBe('ueber-oel-aepfel-gruesse');
    expect(fileNamePart('Crêpe Café')).toBe('crepe-cafe');
  });

  it('cuts long names to 40 signs without a hyphen at the end', () => {
    const part = fileNamePart('Die Legenden von Andor – Die ewige Kälte und noch viel mehr');

    expect(part).toBe('die-legenden-von-andor-die-ewige-kaelte');
    expect(part.length).toBeLessThanOrEqual(40);
  });

  it('is empty without letters or digits', () => {
    expect(fileNamePart(' – ')).toBe('');
  });
});

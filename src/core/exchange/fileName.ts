import type { LocalDateTime } from '@/core/model';

/**
 * What the name of an export file names besides date and time (Architecture 8.1): a backup, or
 * the tables, games or the table of the chosen matches of a partial export.
 */
export type FileNameScope =
  | { readonly type: 'full' }
  | { readonly type: 'groups'; readonly names: readonly string[] }
  | { readonly type: 'games'; readonly names: readonly string[] }
  | { readonly type: 'matches'; readonly groupName: string };

// Long names are cut, so the file name stays readable in a file list.
const MAX_NAME_LENGTH = 40;

const SPELLED_OUT: Readonly<Record<string, string>> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

/**
 * A name as part of a file name: lower case, umlauts spelled out, other accents dropped, every
 * other sign a hyphen, e.g. "WG Hauptstraße" → "wg-hauptstrasse". Empty if nothing is left.
 */
export function fileNamePart(name: string): string {
  const spelled = name
    .toLocaleLowerCase('de-DE')
    .replace(/[äöüß]/g, (letter) => SPELLED_OUT[letter] ?? '');
  const plain = spelled.normalize('NFKD').replace(/[̀-ͯ]/g, '');
  return plain
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_NAME_LENGTH)
    .replace(/^-+|-+$/g, '');
}

function named(word: string, name: string): string {
  const part = fileNamePart(name);
  return part === '' ? word : `${word}-${part}`;
}

function scopePart(scope: FileNameScope): string {
  switch (scope.type) {
    case 'full':
      return 'backup';
    case 'groups':
      return scope.names.length === 1 && scope.names[0] !== undefined
        ? named('table', scope.names[0])
        : `${String(scope.names.length)}-tables`;
    case 'games':
      return scope.names.length === 1 && scope.names[0] !== undefined
        ? named('game', scope.names[0])
        : `${String(scope.names.length)}-games`;
    case 'matches':
      return named('matches', scope.groupName);
  }
}

/**
 * The ending of every export file (ADR-033): the content is JSON, but Chromium shares only files
 * with certain endings such as `.txt`, never `.json`. The import also takes plain `.json`.
 */
const EXPORT_FILE_ENDING = '.json.txt';

/**
 * The name of an export file (US-EI-01 AK-4, Architecture 8.1): generic and English like the
 * format, with the date and time of the export at the place of the device and the scope, e.g.
 * `boardbrain_2026-12-03_1830_backup.json.txt` or
 * `boardbrain_2026-12-03_1830_table-spieleabend.json.txt`.
 */
export function exportFileName(scope: FileNameScope, at: LocalDateTime): string {
  return `boardbrain_${at.date}_${at.time.replace(':', '')}_${scopePart(scope)}${EXPORT_FILE_ENDING}`;
}

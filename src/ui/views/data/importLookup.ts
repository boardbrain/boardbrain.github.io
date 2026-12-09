import type { PreparedImport } from '@/app/services/importService';
import { selectImportData, type ImportSelection, type UserData } from '@/core/exchange';
import type { CustomGame, GameId, Group, GroupColorKey, LocalDate } from '@/core/model';
import { t } from '@/i18n/t';
import { gameNameOf } from '@/ui/views/management/GroupResults';
import { dayHeading } from '@/ui/views/management/resultList';

/**
 * Names, colours and counts the pages of an import show, from the file and the data here.
 */
export type ImportLookup = {
  /** The chosen part of the file (F6 of I4-E). */
  readonly chosen: UserData;
  readonly local: UserData;
  /** The custom games here and of the file, e.g. for the game a table is bound to. */
  readonly games: readonly CustomGame[];
  /** A person by id, here or in the file. */
  readonly personName: (id: string) => string;
  /** A game by id: supported, here or in the file. */
  readonly gameName: (id: GameId) => string;
  /** A table by id, here or in the file. */
  readonly tableName: (id: string) => string;
  /** The colour of a person of the file at its first table in the file. */
  readonly fileColor: (personId: string) => GroupColorKey | undefined;
  /** The colour of a person here at its first table here. */
  readonly localColor: (personId: string) => GroupColorKey | undefined;
  /** The tables of the file a person of the file sits at. */
  readonly fileTables: (personId: string) => readonly Group[];
  /** My tables a person here sits at. */
  readonly localTables: (personId: string) => readonly Group[];
  /** The day of a match: "Heute", "Gestern" or the date. */
  readonly day: (date: LocalDate) => string;
};

function colorIn(groups: readonly Group[], personId: string): GroupColorKey | undefined {
  for (const group of groups) {
    const member = group.members.find((each) => each.personId === personId);
    if (member !== undefined) {
      return member.groupColor;
    }
  }
  return undefined;
}

/**
 * The lookup of an import with the chosen part of the file.
 */
export function importLookup(
  prepared: PreparedImport,
  selection: ImportSelection,
  today: LocalDate,
): ImportLookup {
  const chosen = selectImportData(prepared.file.data, selection);
  const { local } = prepared;
  const file = prepared.file.data;
  const byId = (
    lists: readonly (readonly { readonly id: string; readonly name: string }[])[],
    id: string,
  ): string => {
    for (const list of lists) {
      const found = list.find((record) => record.id === id);
      if (found !== undefined) {
        return found.name;
      }
    }
    return '';
  };
  return {
    chosen,
    local,
    games: [...local.games, ...file.games],
    personName: (id) => byId([local.persons, file.persons], id),
    gameName: (id) => {
      const name = gameNameOf(id, [...local.games, ...file.games]);
      return name === '' ? t('daten.importieren.unbekanntesSpiel') : name;
    },
    tableName: (id) => byId([local.groups, file.groups], id),
    fileColor: (personId) => colorIn(file.groups, personId),
    localColor: (personId) => colorIn(local.groups, personId),
    fileTables: (personId) =>
      file.groups.filter((group) => group.members.some((member) => member.personId === personId)),
    localTables: (personId) =>
      local.groups.filter((group) => group.members.some((member) => member.personId === personId)),
    day: (date) => dayHeading(date, today),
  };
}

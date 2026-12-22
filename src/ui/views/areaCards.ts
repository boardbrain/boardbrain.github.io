import { isGameHidden, SUPPORTED_GAMES } from '@/games/registry';
import { useCustomGames, useGroups, usePersons, useSettings } from '@/infra/db/readHooks';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { DiceIcon, PeopleIcon, TableIcon } from '@/ui/components/Icons';

/**
 * One area of the management as a playing card on the start and management views (design D-3).
 */
export type AreaCard = {
  readonly key: 'personen' | 'gruppen' | 'spiele';
  readonly to: string;
  readonly title: string;
  readonly count: number;
  /** Symbol of the area; decorative. */
  readonly icon: (props: { readonly size?: number | undefined }) => React.JSX.Element;
  /** The first names of the area, for the management view. */
  readonly names: readonly string[];
};

/**
 * Persons, tables and games with their counts; `undefined` while the data is loading. Counts and
 * names only of active ones: the archived wait at the end of each list (design I5-B).
 */
export function useAreaCards(): readonly AreaCard[] | undefined {
  const { db } = useAppDependencies();
  const persons = usePersons(db);
  const groups = useGroups(db);
  const customGames = useCustomGames(db);
  const settings = useSettings(db);
  if (
    persons === undefined ||
    groups === undefined ||
    customGames === undefined ||
    settings === undefined
  ) {
    return undefined;
  }
  const activePersons = persons.filter((person) => !person.archived);
  const activeGroups = groups.filter((group) => !group.archived);
  const games = [
    // US-SP-05 AK-3: with "Ich hasse Catan!" the card counts no Catan.
    ...SUPPORTED_GAMES.filter((game) => !isGameHidden(game.id, settings)).map((game) =>
      t(game.nameKey),
    ),
    ...customGames.filter((game) => !game.archived).map((game) => game.name),
  ];
  return [
    {
      key: 'personen',
      to: '/verwaltung/personen',
      title: t('verwaltung.personen'),
      count: activePersons.length,
      icon: PeopleIcon,
      names: activePersons.slice(0, 3).map((person) => person.name),
    },
    {
      key: 'gruppen',
      to: '/verwaltung/gruppen',
      title: t('verwaltung.gruppen'),
      count: activeGroups.length,
      icon: TableIcon,
      names: activeGroups.slice(0, 2).map((group) => group.name),
    },
    {
      key: 'spiele',
      to: '/verwaltung/spiele',
      title: t('verwaltung.spiele'),
      count: games.length,
      icon: DiceIcon,
      names: games.slice(0, 3),
    },
  ];
}

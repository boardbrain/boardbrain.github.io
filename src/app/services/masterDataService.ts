import {
  changeCustomGameScoring,
  containsName,
  createCustomGame,
  createGroup,
  createPerson,
  editGroup,
  GROUP_SIZE,
  isSameBinding,
  renameCustomGame,
  renamePerson,
  tablesOfGame,
  tablesOfPerson,
  toGameId,
  toGroupId,
  toPersonId,
  type BoundGame,
  type CustomGame,
  type GameId,
  type Group,
  type GroupBinding,
  type GroupEditError,
  type GroupError,
  type GroupId,
  type MemberColors,
  type NameEmptyError,
  type Person,
  type PersonId,
  type ScoringDirection,
  withArchived,
} from '@/core/model';
import type { SnapshotKey } from '@/core/backup';
import { withWinnersFromScores } from '@/core/results';
import { assert, err, ok, type Result } from '@/core/shared';
import type { MasterDataRepositories, MasterDataStore } from '@/app/ports';
import { isBindingAllowedWhileCatanHidden } from '@/games/catan';
import { findSupportedGame, gameCapabilities } from '@/games/registry';
import type { CatanHiddenError } from './sessionService';
import { takeSnapshot, type SnapshotDependencies } from './snapshots';

/**
 * Error code when a record with the same name already exists: persons, groups and games have
 * names that are unique in the whole app (FA-PG-09, E-31, US-PG-01 AK-3, US-PG-02 AK-8,
 * US-SP-02 AK-2).
 */
export type NameDuplicateError = 'name-duplicate';

/**
 * Error code when the binding of a group is changed while the group takes part in a match in
 * generation or running (US-VW-02 AK-5, Specification 3.5, FA-AB-09).
 */
export type GroupInSessionError = 'group-in-session';

/**
 * Error code when the person, table or game no longer exists, e.g. after a second tap on
 * "Löschen" or a deletion in another window (I5-A). The view then shows that it is gone.
 */
export type NotFoundError = 'not-found';

/**
 * Error code when a person who sits at a table, an archived one included, is to be deleted
 * (US-VW-01 AK-2). The view names the tables (`tablesOfPerson`).
 */
export type PersonInGroupsError = 'person-in-groups';

/**
 * Error code when a custom game is to be archived or deleted while a score pad of it runs
 * (US-VW-04 AK-7, E-94, Specification 3.5).
 */
export type GameInScorePadError = 'game-in-score-pad';

/**
 * Error code when a custom game with results is to be deleted; it can be archived instead
 * (US-VW-04 AK-3).
 */
export type GameHasResultsError = 'game-has-results';

/**
 * Error code when a custom game is to be deleted while a table is bound to it, an archived one
 * included (US-VW-04 AK-6, E-93). The view names the tables (`tablesOfGame`).
 */
export type GameBoundError = 'game-bound';

/**
 * Error code when a new table gets an archived person, or a table a new binding to an archived
 * game (US-VW-01 AK-4, US-VW-04 AK-4): archived records are offered for nothing new.
 */
export type ArchivedChoiceError = 'person-archived' | 'game-archived';

/**
 * Error code when points of a custom game are switched off although results of the game have
 * points (US-VW-07 AK-4, FA-SP-07).
 */
export type ScoringInUseError = 'scoring-in-use';

/**
 * A changed way of counting points and the snapshot "Vor Bearbeiten" taken before it, `null` if no
 * winner changed; the message after saving offers to restore it (I5-C).
 */
export type ScoringChange = {
  readonly game: CustomGame;
  readonly snapshot: SnapshotKey | null;
};

/**
 * What a deletion leaves behind: the snapshot "Vor Löschen" taken before it, which the message
 * after deleting offers to restore (design I5-B), and how many matches went with a table (0 for a
 * person or a game).
 */
export type Deletion = {
  readonly snapshot: SnapshotKey;
  readonly deletedMatches: number;
};

/**
 * Input for creating a person.
 */
export type CreatePersonInput = {
  readonly name: string;
};

/**
 * Input for renaming a person.
 */
export type RenamePersonInput = {
  readonly personId: PersonId;
  readonly name: string;
};

/**
 * Input for changing a group. `colors` has one entry per member, in the order of the members.
 */
export type EditGroupInput = {
  readonly groupId: GroupId;
  readonly name: string;
  readonly binding: GroupBinding;
  readonly colors: readonly MemberColors[];
};

/**
 * Input for renaming a custom game.
 */
export type RenameCustomGameInput = {
  readonly gameId: GameId;
  readonly name: string;
};

/**
 * Input for changing whether a custom game counts points: the direction, or `null` for none.
 */
export type ChangeCustomGameScoringInput = {
  readonly gameId: GameId;
  readonly scoring: ScoringDirection | null;
};

/**
 * Input for creating a group. `colors` has one entry per person, in the same order.
 */
export type CreateGroupInput = {
  readonly name: string;
  readonly binding: GroupBinding;
  readonly personIds: readonly PersonId[];
  readonly colors: readonly MemberColors[];
};

/**
 * Creating, editing, archiving, reviving and deleting persons, groups and custom games
 * (Architecture 4.4).
 */
export type MasterDataService = {
  /**
   * Creates a person (US-PG-01). A name that another person has, archived ones included, is
   * rejected with `name-duplicate` (AK-3).
   */
  createPerson(
    input: CreatePersonInput,
  ): Promise<Result<Person, NameEmptyError | NameDuplicateError>>;
  /**
   * Creates a group (US-PG-02, US-PG-03). The members are checked against the stored persons,
   * and the binding against the games; a person or game that does not exist is a programming
   * error and throws. A name that another group has is rejected with `name-duplicate` (AK-8). An
   * archived person or an archived bound game is rejected with `person-archived` or
   * `game-archived` (US-VW-01 AK-4, US-VW-04 AK-4). With "Ich hasse Catan!" a binding that lets
   * Catan in is rejected with `catan-hidden`: a new table excludes Catan (US-SP-05 AK-4).
   */
  createGroup(
    input: CreateGroupInput,
  ): Promise<
    Result<Group, GroupError | NameDuplicateError | ArchivedChoiceError | CatanHiddenError>
  >;
  /**
   * Creates a custom game (US-SP-02), counting points in the given direction or, without one,
   * none (AK-4, FA-SP-07). Same-named games, including supported ones such as Catan, are
   * rejected with `name-duplicate`.
   */
  createCustomGame(
    name: string,
    scoring?: ScoringDirection,
  ): Promise<Result<CustomGame, NameEmptyError | NameDuplicateError>>;
  /**
   * Renames a person (US-VW-06). A name that another person has, archived ones included, is
   * rejected with `name-duplicate` (AK-2). A person that does not exist throws.
   */
  renamePerson(
    input: RenamePersonInput,
  ): Promise<Result<Person, NameEmptyError | NameDuplicateError>>;
  /**
   * Changes name, colours and binding of a group; the members stay the same (US-VW-02). A name
   * that another group has is rejected with `name-duplicate` (AK-1). While the group takes part
   * in a match in generation or running, a changed binding is rejected with `group-in-session`
   * (AK-5). A new binding to an archived game is rejected with `game-archived` (US-VW-04 AK-4);
   * a table already bound to a game archived since keeps its binding and stays editable. With
   * "Ich hasse Catan!" a changed binding that lets Catan in is rejected with `catan-hidden`
   * (US-SP-05 AK-4, US-VW-02 AK-7); the stored binding may stay, because the setting never changes
   * stored tables (US-SP-05 AK-7). A group or game that does not exist throws.
   */
  editGroup(
    input: EditGroupInput,
  ): Promise<
    Result<
      Group,
      | GroupEditError
      | NameDuplicateError
      | GroupInSessionError
      | ArchivedChoiceError
      | CatanHiddenError
    >
  >;
  /**
   * Renames a custom game (US-VW-07). Names of other games, including supported ones such as
   * Catan, are rejected with `name-duplicate`. Supported games are not custom games and cannot
   * be renamed (AK-2): their id throws like an unknown one.
   */
  renameCustomGame(
    input: RenameCustomGameInput,
  ): Promise<Result<CustomGame, NameEmptyError | NameDuplicateError>>;
  /**
   * Changes whether a custom game counts points and which score wins (US-VW-07 AK-3, FA-SP-07).
   * Changing the direction is allowed; the winners of stored results then follow their points
   * again (K-38, E-81), which the form warns about. If a winner changes, the snapshot
   * "Vor Bearbeiten" is taken first, as before a corrected result (FA-DS-04, E-71). Switching
   * points off is rejected with `scoring-in-use` while a result of the game has points (AK-4) or
   * a score pad of the game runs (FA-AB-09). Supported games and unknown ids throw. Returns the
   * snapshot, if one was taken (I5-C).
   */
  changeCustomGameScoring(
    input: ChangeCustomGameScoringInput,
  ): Promise<Result<ScoringChange, ScoringInUseError>>;
  /**
   * Archives a person (US-VW-01 AK-4): she is offered for no new table; her tables, results and
   * statistics stay as they are, and her tables can still play. Never locked. An archived person
   * stays archived without a change.
   */
  archivePerson(personId: PersonId): Promise<Result<Person, NotFoundError>>;
  /** Revives an archived person (US-VW-01 AK-4); an active one stays as she is. */
  revivePerson(personId: PersonId): Promise<Result<Person, NotFoundError>>;
  /**
   * Deletes a person who sits at no table, after the snapshot "Vor Löschen" in the same
   * transaction (US-VW-01 AK-3). A person at a table, an archived one included, is kept with
   * `person-in-groups` (AK-2).
   */
  deletePerson(personId: PersonId): Promise<Result<Deletion, NotFoundError | PersonInGroupsError>>;
  /**
   * Archives a table (US-VW-03 AK-1): no new matches, results or score pads; its matches and
   * statistics stay. While it plays a match or writes a score pad, `group-in-session` (AK-5,
   * Specification 3.5). An archived table stays archived without a change.
   */
  archiveGroup(groupId: GroupId): Promise<Result<Group, NotFoundError | GroupInSessionError>>;
  /**
   * Revives an archived table (US-VW-03 AK-2); an active one stays as it is. A table bound to a
   * game archived since is revived as well and plays again once its game is revived (decision of
   * the Product Owner 14.12.2026).
   */
  reviveGroup(groupId: GroupId): Promise<Result<Group, NotFoundError>>;
  /**
   * Deletes a table, active or archived, with all its matches, after the snapshot "Vor Löschen"
   * in the same transaction; the persons stay (US-VW-03 AK-3, AK-4). Returns the snapshot and how
   * many matches went with it. While it plays a match or writes a score pad, `group-in-session`
   * (AK-5).
   */
  deleteGroup(groupId: GroupId): Promise<Result<Deletion, NotFoundError | GroupInSessionError>>;
  /**
   * Archives a custom game (US-VW-04 AK-4): offered for no new results or tables; its results and
   * statistics stay. Tables bound to it can play nothing new, the view warns about them first
   * (AK-6). While a score pad of it runs, `game-in-score-pad` (AK-7). Supported games such as
   * Catan are never archived (AK-5): their id throws. An archived game stays archived.
   */
  archiveCustomGame(
    gameId: GameId,
  ): Promise<Result<CustomGame, NotFoundError | GameInScorePadError>>;
  /** Revives an archived custom game (US-VW-04 AK-4); supported games throw as above. */
  reviveCustomGame(gameId: GameId): Promise<Result<CustomGame, NotFoundError>>;
  /**
   * Deletes a custom game, after the snapshot "Vor Löschen" in the same transaction (US-VW-04
   * AK-2). Kept while a score pad of it runs (`game-in-score-pad`, AK-7), while it has results
   * (`game-has-results`, AK-3) or while a table is bound to it, an archived one included
   * (`game-bound`, AK-6). Supported games such as Catan throw (AK-5).
   */
  deleteCustomGame(
    gameId: GameId,
  ): Promise<
    Result<Deletion, NotFoundError | GameInScorePadError | GameHasResultsError | GameBoundError>
  >;
};

/**
 * Dependencies of the master data service, composed in `src/main.tsx`.
 */
export type MasterDataServiceDependencies = SnapshotDependencies & {
  readonly store: MasterDataStore;
  /** Names of the supported games in the UI language, e.g. "Catan" (US-SP-02 AK-2). */
  readonly supportedGameNames: readonly string[];
};

/**
 * Creates the master data service. The duplicate check and the write run in the same
 * transaction, so two quick saves cannot both pass the check.
 */
export function createMasterDataService(deps: MasterDataServiceDependencies): MasterDataService {
  const { store, ids, clock, supportedGameNames } = deps;

  // FA-VW-05: archives or revives one record in one transaction. `lockOf` tells why archiving is
  // locked (Architecture 10.4); reviving is never locked, because an archived table or game can
  // start nothing. Archiving an archived record (or reviving an active one) writes nothing.
  function setArchived<T extends Person | Group | CustomGame, E extends string = never>(
    repositoryOf: (repositories: MasterDataRepositories) => ArchivableRepository<T>,
    id: string,
    isArchived: boolean,
    lockOf?: (repositories: MasterDataRepositories) => Promise<E | null>,
  ): Promise<Result<T, NotFoundError | E>> {
    return store.transaction(async (repositories) => {
      const repository = repositoryOf(repositories);
      const record = (await repository.listAll()).find((candidate) => candidate.id === id);
      if (record === undefined) {
        return err('not-found');
      }
      if (record.archived === isArchived) {
        return ok(record);
      }
      const locked = isArchived && lockOf !== undefined ? await lockOf(repositories) : null;
      if (locked !== null) {
        return err(locked);
      }
      const changed = withArchived(record, isArchived, clock.now());
      await repository.update(changed);
      return ok(changed);
    });
  }

  return {
    async createPerson({ name }) {
      const created = createPerson({ id: toPersonId(ids.newId()), name, now: clock.now() });
      if (!created.ok) {
        return created;
      }
      return store.transaction(async ({ persons }) => {
        const existing = await persons.listAll();
        // US-PG-01 AK-3, E-31: archived persons still exist and therefore count as well.
        const names = existing.map((person) => person.name);
        if (containsName(names, created.value.name)) {
          return err('name-duplicate');
        }
        await persons.add(created.value);
        return created;
      });
    },

    async createGroup({ name, binding, personIds, colors }) {
      return store.transaction(async ({ persons, customGames, groups, settings }) => {
        // US-SP-05 AK-4: read in the transaction that stores the table.
        const { hidesCatan: isCatanHidden } = await settings.get();
        if (isCatanHidden && !isBindingAllowedWhileCatanHidden(binding, null)) {
          return err('catan-hidden');
        }
        const allPersons = await persons.listAll();
        const members = personIds.map((id) => {
          const person = allPersons.find((candidate) => candidate.id === id);
          assert(person !== undefined, `person ${id} exists`);
          return person;
        });
        // US-VW-01 AK-4: the view offers no archived person, but another window may archive one.
        if (members.some((person) => person.archived)) {
          return err('person-archived');
        }
        const allGames = await customGames.listAll();
        if (binding.kind === 'game' && isArchivedGame(binding.gameId, allGames)) {
          return err('game-archived');
        }
        const boundGame = binding.kind === 'global' ? null : boundGameOf(binding.gameId, allGames);
        const created = createGroup({
          id: toGroupId(ids.newId()),
          name,
          binding,
          boundGame,
          persons: members,
          colors,
          now: clock.now(),
        });
        if (!created.ok) {
          return created;
        }
        // US-PG-02 AK-8, E-31: unique among all groups, archived ones included.
        const names = (await groups.listAll()).map((group) => group.name);
        if (containsName(names, created.value.name)) {
          return err('name-duplicate');
        }
        await groups.add(created.value);
        return created;
      });
    },

    async createCustomGame(name, scoring) {
      const created = createCustomGame({
        id: toGameId(ids.newId()),
        name,
        now: clock.now(),
        ...(scoring === undefined ? {} : { scoring }),
      });
      if (!created.ok) {
        return created;
      }
      return store.transaction(async ({ customGames }) => {
        const existing = await customGames.listAll();
        // US-SP-02 AK-2: compared with all custom games and the supported games such as Catan.
        const names = [...supportedGameNames, ...existing.map((game) => game.name)];
        if (containsName(names, created.value.name)) {
          return err('name-duplicate');
        }
        await customGames.add(created.value);
        return created;
      });
    },

    async renamePerson({ personId, name }) {
      return store.transaction(async ({ persons }) => {
        const allPersons = await persons.listAll();
        const person = allPersons.find((candidate) => candidate.id === personId);
        assert(person !== undefined, `person ${personId} exists`);
        const renamed = renamePerson(person, name, clock.now());
        if (!renamed.ok) {
          return renamed;
        }
        // US-VW-06 AK-2, FA-VW-01: unique among all other persons; her own name does not count,
        // so only changing the case is allowed.
        const otherNames = allPersons
          .filter((candidate) => candidate.id !== personId)
          .map((candidate) => candidate.name);
        if (containsName(otherNames, renamed.value.name)) {
          return err('name-duplicate');
        }
        await persons.update(renamed.value);
        return renamed;
      });
    },

    async editGroup({ groupId, name, binding, colors }) {
      return store.transaction(async ({ customGames, groups, session, scorePad, settings }) => {
        const allGroups = await groups.listAll();
        const group = allGroups.find((candidate) => candidate.id === groupId);
        assert(group !== undefined, `group ${groupId} exists`);
        // US-SP-05 AK-4, AK-7, US-VW-02 AK-7: Catan cannot be let in again; the stored binding
        // may stay, so a table that plays Catan can still be renamed.
        const { hidesCatan: isCatanHidden } = await settings.get();
        if (isCatanHidden && !isBindingAllowedWhileCatanHidden(binding, group.binding)) {
          return err('catan-hidden');
        }
        // US-VW-02 AK-5, Architecture 10.4: the service checks the lock itself, not only the UI.
        // Name and colours stay changeable; the match keeps the colours it started with.
        // FA-NB-02: a running score pad locks its table like a match.
        const isNewBinding = !isSameBinding(group.binding, binding);
        if (
          isNewBinding &&
          ((await session.get())?.groupId === groupId ||
            (await scorePad.get())?.groupId === groupId)
        ) {
          return err('group-in-session');
        }
        const allGames = await customGames.listAll();
        // US-VW-04 AK-4: no new binding to an archived game; a binding to a game archived since
        // stays, so the table can still be renamed.
        if (isNewBinding && binding.kind === 'game' && isArchivedGame(binding.gameId, allGames)) {
          return err('game-archived');
        }
        const boundGame = binding.kind === 'global' ? null : boundGameOf(binding.gameId, allGames);
        const edited = editGroup(group, { name, binding, boundGame, colors, now: clock.now() });
        if (!edited.ok) {
          return edited;
        }
        // US-VW-02 AK-1, E-31: unique among all other groups.
        const otherNames = allGroups
          .filter((candidate) => candidate.id !== groupId)
          .map((candidate) => candidate.name);
        if (containsName(otherNames, edited.value.name)) {
          return err('name-duplicate');
        }
        await groups.update(edited.value);
        return edited;
      });
    },

    async renameCustomGame({ gameId, name }) {
      return store.transaction(async ({ customGames }) => {
        const all = await customGames.listAll();
        const game = all.find((candidate) => candidate.id === gameId);
        assert(game !== undefined, `custom game ${gameId} exists`);
        const renamed = renameCustomGame(game, name, clock.now());
        if (!renamed.ok) {
          return renamed;
        }
        // US-VW-07 AK-1: unique as in US-SP-02 AK-2; the game's own name does not count, so
        // only changing the case is allowed.
        const names = [
          ...supportedGameNames,
          ...all.filter((candidate) => candidate.id !== gameId).map((candidate) => candidate.name),
        ];
        if (containsName(names, renamed.value.name)) {
          return err('name-duplicate');
        }
        await customGames.update(renamed.value);
        return renamed;
      });
    },

    async changeCustomGameScoring({ gameId, scoring }) {
      return store.transaction(async (repositories) => {
        const { customGames, groups, matches, scorePad } = repositories;
        const game = (await customGames.listAll()).find((candidate) => candidate.id === gameId);
        assert(game !== undefined, `custom game ${gameId} exists`);
        // US-VW-07 AK-4: stored points would lose their meaning without the setting; FA-AB-09:
        // a running score pad of the game needs them as well.
        if (
          scoring === null &&
          game.scoring !== undefined &&
          ((await matches.hasScores(gameId)) || (await scorePad.get())?.gameId === gameId)
        ) {
          return err('scoring-in-use');
        }
        const changed = changeCustomGameScoring(game, scoring, clock.now());
        // K-38, E-81: after turning the direction the winners follow the points again.
        const participants = new Map(
          (await groups.listAll()).map((group) => [
            group.id,
            group.members.map((member) => member.personId),
          ]),
        );
        const redetermined = (await matches.listByGame(gameId)).flatMap((match) => {
          const members = participants.get(match.groupId);
          assert(members !== undefined, `the group ${match.groupId} of a match exists`);
          const fitted = withWinnersFromScores(match, members, scoring);
          return fitted === match ? [] : [{ ...fitted, updatedAt: changed.updatedAt }];
        });
        // FA-DS-04, E-71: like a corrected result, a new winner can be undone.
        const snapshot =
          redetermined.length > 0
            ? await takeSnapshot(
                repositories,
                { reason: 'before-edit', at: changed.updatedAt },
                deps,
              )
            : null;
        await customGames.update(changed);
        for (const match of redetermined) {
          await matches.update(match);
        }
        return ok({ game: changed, snapshot });
      });
    },

    archivePerson: (personId) => setArchived(({ persons }) => persons, personId, true),
    revivePerson: (personId) => setArchived(({ persons }) => persons, personId, false),

    deletePerson(personId) {
      return store.transaction(async (repositories) => {
        const { persons, groups } = repositories;
        if (!(await persons.listAll()).some((candidate) => candidate.id === personId)) {
          return err('not-found');
        }
        // US-VW-01 AK-2: her tables and their results need her, archived tables included.
        if (tablesOfPerson(await groups.listAll(), personId).length > 0) {
          return err('person-in-groups');
        }
        const at = clock.now();
        const snapshot = await takeSnapshot(repositories, { reason: 'before-delete', at }, deps);
        await persons.delete(personId, at);
        return ok({ snapshot, deletedMatches: 0 });
      });
    },

    archiveGroup: (groupId) =>
      // US-VW-03 AK-5, Specification 3.5.
      setArchived<Group, GroupInSessionError>(
        ({ groups }) => groups,
        groupId,
        true,
        (repositories) =>
          isTableInUse(repositories, groupId).then((isInUse) =>
            isInUse ? 'group-in-session' : null,
          ),
      ),
    // A table bound to a game archived since plays again once the game is revived (PO 14.12.2026).
    reviveGroup: (groupId) => setArchived(({ groups }) => groups, groupId, false),

    deleteGroup(groupId) {
      return store.transaction(async (repositories) => {
        const { groups, matches } = repositories;
        if (!(await groups.listAll()).some((candidate) => candidate.id === groupId)) {
          return err('not-found');
        }
        // US-VW-03 AK-5, Architecture 10.4.
        if (await isTableInUse(repositories, groupId)) {
          return err('group-in-session');
        }
        // US-VW-03 AK-4: snapshot, matches and table in one transaction, all or nothing.
        const at = clock.now();
        const snapshot = await takeSnapshot(repositories, { reason: 'before-delete', at }, deps);
        const deletedMatches = await matches.deleteByGroup(groupId, at);
        await groups.delete(groupId, at);
        return ok({ snapshot, deletedMatches });
      });
    },

    archiveCustomGame(gameId) {
      assertNotSupported(gameId);
      // US-VW-04 AK-7, E-94: an archived game takes no result, the score pad could not be saved.
      return setArchived<CustomGame, GameInScorePadError>(
        ({ customGames }) => customGames,
        gameId,
        true,
        ({ scorePad }) =>
          scorePad.get().then((pad) => (pad?.gameId === gameId ? 'game-in-score-pad' : null)),
      );
    },

    reviveCustomGame(gameId) {
      assertNotSupported(gameId);
      return setArchived(({ customGames }) => customGames, gameId, false);
    },

    deleteCustomGame(gameId) {
      assertNotSupported(gameId);
      return store.transaction(async (repositories) => {
        const { customGames, groups, matches, scorePad } = repositories;
        if (!(await customGames.listAll()).some((candidate) => candidate.id === gameId)) {
          return err('not-found');
        }
        // US-VW-04 AK-7, E-94.
        if ((await scorePad.get())?.gameId === gameId) {
          return err('game-in-score-pad');
        }
        // US-VW-04 AK-3: results need their game; archiving keeps them.
        if ((await matches.countByGame(gameId)) > 0) {
          return err('game-has-results');
        }
        // US-VW-04 AK-6, E-93: a table bound to an unknown game would make every backup invalid.
        if (tablesOfGame(await groups.listAll(), gameId).length > 0) {
          return err('game-bound');
        }
        const at = clock.now();
        const snapshot = await takeSnapshot(repositories, { reason: 'before-delete', at }, deps);
        await customGames.delete(gameId, at);
        return ok({ snapshot, deletedMatches: 0 });
      });
    },
  };
}

// US-VW-03 AK-5, Specification 3.5, FA-NB-02: the table plays a match in generation or running,
// or writes a score pad. C-W-3: a chain of the repositories' promises, no async function, so the
// transaction stays open for the write that follows.
function isTableInUse(
  repositories: Pick<MasterDataRepositories, 'session' | 'scorePad'>,
  groupId: GroupId,
): Promise<boolean> {
  return repositories.session
    .get()
    .then((session) =>
      session?.groupId === groupId
        ? true
        : repositories.scorePad.get().then((pad) => pad?.groupId === groupId),
    );
}

// US-VW-04 AK-5: Catan and other supported games live in the code; the view never offers to
// archive or delete them.
function assertNotSupported(gameId: GameId): void {
  assert(
    findSupportedGame(gameId) === undefined,
    `the supported game ${gameId} is neither archived nor deleted`,
  );
}

// What archiving needs of the repository of persons, groups or custom games.
type ArchivableRepository<T> = {
  listAll(): Promise<readonly T[]>;
  update(record: T): Promise<void>;
};

function isArchivedGame(gameId: GameId, customGames: readonly CustomGame[]): boolean {
  return customGames.some((game) => game.id === gameId && game.archived);
}

// FA-SP-05, FA-PG-10: a supported game dictates its player count and colours; a custom game
// has no colours and can be played by any group.
function boundGameOf(gameId: GameId, customGames: readonly CustomGame[]): BoundGame {
  const supported = findSupportedGame(gameId);
  if (supported !== undefined) {
    return {
      maxPlayers: supported.playerCount.max,
      hasPlayerColors: gameCapabilities(gameId).playerColors !== null,
    };
  }
  assert(
    customGames.some((game) => game.id === gameId),
    'the bound game exists',
  );
  return { maxPlayers: GROUP_SIZE.max, hasPlayerColors: false };
}

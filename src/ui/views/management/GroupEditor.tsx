import { CATAN_GAME_ID } from '@/games/catan';
import { useHidesCatan } from '@/ui/views/settings/useHidesCatan';
import { useReducedMotion } from 'motion/react';
import { useId, useRef, useState, useTransition, type SubmitEvent } from 'react';
import {
  CATAN_COLOR_KEYS,
  cleanName,
  colorSchemeOf,
  containsName,
  findSameNamedPersons,
  GROUP_COLOR_KEYS,
  GROUP_MAX_PLAYERS_WITH_COLORS,
  GROUP_SIZE,
  isBlankName,
  normalizeColors,
  setMemberColor,
  type ColorScheme,
  type CustomGame,
  type GameId,
  type Group,
  type GroupBinding,
  type MemberColors,
  type Person,
  type PersonId,
} from '@/core/model';
import { findSupportedGame, gameCapabilities, SUPPORTED_GAMES } from '@/games/registry';
import { t } from '@/i18n/t';
import { useCurrentScorePad, useCurrentSession } from '@/infra/db/readHooks';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useChangeMessages } from '@/ui/views/data/ChangeMessages';
import { ColorPicker } from '@/ui/components/ColorPicker';
import { LockIcon, PeopleIcon } from '@/ui/components/Icons';
import { Notice } from '@/ui/components/Notice';
import { nudgeMissing } from '@/ui/components/nudge';
import { UnsavedChangesGuard } from '@/ui/components/UnsavedChangesGuard';
import { EndMatchDialog } from '@/ui/views/match/EndMatchDialog';
import { SwitchRow } from '@/ui/components/SwitchRow';
import { EndScorePadDialog } from '@/ui/views/scorepad/EndScorePadDialog';
import { ArchivedNameText } from './ArchiveControls';
import { archivedNamed, tableHref } from './archiveModel';
import { BindingPicker, type BindingOption } from './BindingPicker';
import { GroupTable, type TableSeat } from './GroupTable';
import styles from './GroupEditor.module.css';
import { PersonBench } from './PersonBench';
import { PressableButton } from '@/ui/components/Pressable';
import { cx } from '@/ui/components/classNames';
import { closeKeyboardOnEnter } from '@/ui/components/fieldChain';

type GroupEditorProps = {
  readonly persons: readonly Person[];
  readonly customGames: readonly CustomGame[];
  /** Called after the group is saved. */
  readonly onSaved: () => void;
  /**
   * The group to change (US-VW-02): its members stay fixed, so there is no bench. Without it a
   * new group is created.
   */
  readonly group?: Group | undefined;
  /** All other groups, archived ones included: a group name must be unique (US-PG-02 AK-8, E-31). */
  readonly otherGroups: readonly Group[];
};

const LOCK_ICON_SIZE = 18;

// `null` = all games; otherwise the game the group is bound to.
type BindingChoice = GameId | null;

// What fixes the game of the table: a match or a score pad (FA-NB-02); `null` if nothing does.
type BindingLock = 'match' | 'score-pad' | null;

function schemeOf(
  memberCount: number,
  choice: BindingChoice,
  isCatanExcluded: boolean,
): ColorScheme {
  return colorSchemeOf({
    memberCount,
    boundGame:
      choice === null ? null : { hasPlayerColors: gameCapabilities(choice).playerColors !== null },
    maxPlayersWithColors: GROUP_MAX_PLAYERS_WITH_COLORS,
    excludesCatan: isCatanExcluded,
  });
}

// FA-PG-10: a supported game dictates the most members; a custom game allows all sizes.
function isChoiceAllowed(choice: BindingChoice, memberCount: number): boolean {
  if (choice === null) {
    return true;
  }
  const game = findSupportedGame(choice);
  return game === undefined || memberCount <= game.playerCount.max;
}

function colorsOf(group: Group | undefined): MemberColors[] {
  return (group?.members ?? []).map(({ groupColor, catanColor }) =>
    catanColor === undefined ? { groupColor } : { groupColor, catanColor },
  );
}

function choiceOf(group: Group | undefined): BindingChoice {
  return group?.binding.kind === 'game' ? group.binding.gameId : null;
}

function excludesCatan(group: Group | undefined): boolean {
  return group?.binding.kind === 'global' && group.binding.excludesCatan === true;
}

function sameColors(a: readonly MemberColors[], b: readonly MemberColors[]): boolean {
  return (
    a.length === b.length &&
    a.every((colors, index) => {
      const other = b[index];
      return colors.groupColor === other?.groupColor && colors.catanColor === other.catanColor;
    })
  );
}

function toBinding(choice: BindingChoice, isCatanExcluded: boolean): GroupBinding {
  if (choice !== null) {
    return { kind: 'game', gameId: choice };
  }
  return isCatanExcluded ? { kind: 'global', excludesCatan: true } : { kind: 'global' };
}

/**
 * Editor for a new group (US-PG-02, US-PG-03): bring 2 to 12 persons to the table, check the
 * automatically assigned colours, choose what is played and save. The colours of every
 * member follow the rules of Specification 3.3. With `group` it changes name, colours and
 * binding of that group and keeps its members (US-VW-02, design I1-F); leaving with unsaved
 * changes asks first.
 */
export function GroupEditor({
  persons,
  customGames,
  onSaved,
  group,
  otherGroups,
}: GroupEditorProps): React.JSX.Element {
  const { db, masterData, session: sessions, scorePad } = useAppDependencies();
  const changeMessages = useChangeMessages();
  // Specification 3.5, US-VW-02 AK-5: the game of a table in a match is fixed until it ends,
  // also in a running score pad (FA-NB-02).
  const current = useCurrentSession(db);
  const pad = useCurrentScorePad(db);
  // K-11 (C-G-3): a score pad of an unknown version names no table, nor a match whose table the
  // unknown version stores elsewhere (C-W-5); then only the service knows the lock and reports it
  // when saving.
  const [isLockReported, setIsLockReported] = useState(false);
  const bindingLock: BindingLock =
    group === undefined
      ? null
      : (current?.status === 'active' && current.session.groupId === group.id) ||
          (current?.status === 'unsupported' && (current.groupId === group.id || isLockReported))
        ? 'match'
        : (pad?.status === 'active' && pad.pad.groupId === group.id) ||
            (isLockReported && pad?.status === 'unsupported')
          ? 'score-pad'
          : null;
  const isBindingLocked = bindingLock !== null;
  const [isAskingEnd, setIsAskingEnd] = useState(false);
  const [memberIds, setMemberIds] = useState<readonly PersonId[]>(
    group?.members.map((member) => member.personId) ?? [],
  );
  const [colors, setColors] = useState<readonly MemberColors[]>(colorsOf(group));
  const [choice, setChoice] = useState<BindingChoice>(choiceOf(group));
  const [isCatanExcluded, setIsCatanExcluded] = useState(excludesCatan(group));
  const [activeId, setActiveId] = useState<PersonId | null>(group?.members[0]?.personId ?? null);
  // `null` while the user has not typed a name: no suggestion, the field stays empty with an
  // example, so each table gets a name of its own that is found again (US-PG-02 AK-2, K-19).
  const [typedName, setTypedName] = useState<string | null>(group?.name ?? null);
  // Why saving failed; an archived person or game has its own words (design I5-B).
  const [saveFailure, setSaveFailure] = useState<
    'person-archived' | 'game-archived' | 'other' | null
  >(null);
  const [hasSaved, setHasSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const nameId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const isReduced = useReducedMotion() === true;
  // US-SP-05 AK-4: with "Ich hasse Catan!" a new table excludes Catan, the switch is fixed on and
  // "Nur Catan" cannot be chosen; a stored table keeps its binding (AK-7) and shows no Catan
  // colours (AK-5).
  const isCatanHidden = useHidesCatan() === true;
  const isExclusionForced = isCatanHidden && group === undefined;

  const members = memberIds.flatMap((id) => {
    const person = persons.find((candidate) => candidate.id === id);
    return person === undefined ? [] : [person];
  });
  const scheme = schemeOf(members.length, choice, isCatanExcluded || isExclusionForced);
  const name = typedName ?? '';
  const sameNamed = findSameNamedPersons(members);
  // US-PG-02 AK-3: fewer than 2 or more than 12 members cannot be saved.
  const isCountValid = members.length >= GROUP_SIZE.min && members.length <= GROUP_SIZE.max;
  // US-VW-02: saving a change only makes sense if something changed.
  const isDirty =
    group !== undefined &&
    (cleanName(name) !== group.name ||
      choice !== choiceOf(group) ||
      (choice === null && isCatanExcluded !== excludesCatan(group)) ||
      !sameColors(colors, colorsOf(group)));
  // Checked while typing (US-PG-02 AK-8, US-VW-02 AK-1).
  const isNameTaken = containsName(
    otherGroups.map((other) => other.name),
    name,
  );
  // Design I5-B N1: a name of an archived table leads to it.
  const archivedHolder = archivedNamed(otherGroups, name);
  // A blank name is an error only once something was typed, not before members are chosen.
  const isTypedNameBlank = typedName !== null && isBlankName(typedName);
  const canSave =
    isCountValid &&
    sameNamed.length === 0 &&
    !isBlankName(name) &&
    !isNameTaken &&
    !isPending &&
    (group === undefined || isDirty);
  const activeIndex = Math.max(
    0,
    memberIds.findIndex((id) => id === activeId),
  );
  const activePerson = members[activeIndex];
  const activeColors = colors[activeIndex];

  const supportedOptions: readonly BindingOption[] = SUPPORTED_GAMES.map((game) => ({
    gameId: game.id,
    label: t(game.nameKey),
    maxMembers: game.playerCount.max,
    isBlocked: isCatanHidden && game.id === CATAN_GAME_ID,
  }));
  // US-VW-04 AK-4: an archived game is offered for no new binding; the one a table is still bound
  // to stays chosen, marked "archiviert" (design I5-B).
  const boundGameId = group?.binding.kind === 'game' ? group.binding.gameId : null;
  const customOptions: readonly BindingOption[] = customGames
    .filter((game) => !game.archived || game.id === boundGameId)
    .map((game) => ({
      gameId: game.id,
      label: game.archived ? t('archiv.eintrag', { name: game.name }) : game.name,
      maxMembers: GROUP_SIZE.max,
    }));
  const bindingOptions = [...supportedOptions, ...customOptions];

  // US-PG-02 AK-4: a binding the new member count no longer allows falls back to "all games".
  function change(
    nextIds: readonly PersonId[],
    nextColors: readonly Partial<MemberColors>[],
    nextChoice: BindingChoice,
    isNextCatanExcluded: boolean,
  ): void {
    const allowedChoice = isChoiceAllowed(nextChoice, nextIds.length) ? nextChoice : null;
    setMemberIds(nextIds);
    setColors(
      normalizeColors(
        nextColors,
        schemeOf(nextIds.length, allowedChoice, isNextCatanExcluded || isExclusionForced),
      ),
    );
    setChoice(allowedChoice);
    setIsCatanExcluded(isNextCatanExcluded);
    setSaveFailure(null);
  }

  function toggleMember(person: Person): void {
    const index = memberIds.indexOf(person.id);
    if (index === -1) {
      setActiveId(person.id);
      change([...memberIds, person.id], [...colors, {}], choice, isCatanExcluded);
      return;
    }
    change(
      memberIds.filter((id) => id !== person.id),
      colors.filter((_, colorIndex) => colorIndex !== index),
      choice,
      isCatanExcluded,
    );
  }

  function save(): void {
    // Unexpected errors in the transition reach the error boundary of the view (ADR-025).
    startTransition(async () => {
      const binding = toBinding(choice, isCatanExcluded || isExclusionForced);
      const result =
        group === undefined
          ? await masterData.createGroup({ name, binding, personIds: memberIds, colors })
          : await masterData.editGroup({ groupId: group.id, name, binding, colors });
      startTransition(() => {
        if (result.ok) {
          setHasSaved(true);
          if (group !== undefined) {
            // I5-C: a changed table has no snapshot; a new one shows up in the list.
            changeMessages.changed(t('aenderung.geaendert', { name: result.value.name }), null);
          }
          onSaved();
          return;
        }
        if (result.error === 'group-in-session' && group !== undefined) {
          // The game goes back to the stored one; other changes stay and can be saved.
          setIsLockReported(true);
          change(memberIds, colors, choiceOf(group), excludesCatan(group));
          return;
        }
        setSaveFailure(
          result.error === 'person-archived' || result.error === 'game-archived'
            ? result.error
            : 'other',
        );
      });
    });
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (canSave) {
      save();
      return;
    }
    // As in the result form (design I3-B E6): the button only looks disabled; a tap lights up
    // what is missing, the name or the persons (PO 25.11.2026).
    nudgeMissing(formRef.current, isReduced);
  }

  function holderOf(field: 'groupColor' | 'catanColor', color: string): string | undefined {
    const index = colors.findIndex((memberColors) => memberColors[field] === color);
    return index === activeIndex ? undefined : members[index]?.name;
  }

  function setColor(kind: 'group' | 'catan', color: (typeof GROUP_COLOR_KEYS)[number]): void {
    // AK-5: choosing a colour someone else has swaps the two.
    setColors(setMemberColor(colors, activeIndex, kind, color, scheme));
  }

  const seats: TableSeat[] = members.flatMap((person, index) => {
    const memberColors = colors[index];
    if (memberColors === undefined) {
      return [];
    }
    // The Catan colour is a marker at the seat only where the group has one besides the group colour.
    const catanColor = scheme === 'both' && !isCatanHidden ? memberColors.catanColor : undefined;
    const farbe = t(`farben.${memberColors.groupColor}`);
    const label =
      catanColor === undefined
        ? t('gruppen.platz', { name: person.name, farbe })
        : t('gruppen.platzCatan', { name: person.name, farbe, catan: t(`farben.${catanColor}`) });
    return [
      {
        id: person.id,
        label,
        initial: person.name.charAt(0),
        groupColor: memberColors.groupColor,
        ...(catanColor === undefined ? {} : { catanColor }),
      },
    ];
  });

  const isSwitchOn =
    isCatanExcluded || isCatanHidden || members.length > GROUP_MAX_PLAYERS_WITH_COLORS;

  return (
    <form
      ref={formRef}
      className={styles.form}
      onSubmit={handleSubmit}
      aria-label={t(group === undefined ? 'gruppen.neu' : 'gruppen.bearbeitenTitel')}
    >
      {group !== undefined && (
        <section className={styles.section}>
          <div className={styles.head}>
            <h2>{t('gruppen.amTischTitel')}</h2>
            <span className={styles.muted}>
              {t('gruppen.personenAnzahl', { count: members.length })}
            </span>
          </div>
          {/* US-VW-02 AK-2: no way to add or remove members. */}
          <p className={styles.lockNote}>
            <PeopleIcon size={LOCK_ICON_SIZE} />
            {t('gruppen.mitgliederFest')}
          </p>
          <UnsavedChangesGuard
            isDirty={isDirty && !hasSaved}
            text={t('verwerfen.tisch', { name: group.name })}
          />
        </section>
      )}
      {group === undefined && (
        <section className={styles.section}>
          <div className={styles.head}>
            <h2>{t('gruppen.wer')}</h2>
            <span className={styles.muted} role="status">
              {t('gruppen.mitgliederAnzahl', { count: members.length })}
            </span>
          </div>
          <div
            className={styles.need}
            data-need={isCountValid && sameNamed.length === 0 ? undefined : ''}
          >
            <PersonBench
              persons={persons}
              selectedIds={memberIds}
              isFull={members.length >= GROUP_SIZE.max}
              onToggle={toggleMember}
            />
          </div>
          {sameNamed.length > 0 && (
            <Notice tone="error">
              <p>
                {t('gruppen.gleicheNamen', {
                  namen: sameNamed
                    .flat()
                    .map((person) => person.name)
                    .join(', '),
                })}
              </p>
            </Notice>
          )}
        </section>
      )}

      <div className={styles.columns}>
        <div className={styles.tableColumn}>
          <GroupTable
            seats={seats}
            size="large"
            selectedId={activePerson?.id}
            onSelect={setActiveId}
            // Without a typed name: who sits there is asked first, then the table is new.
            title={
              name === '' ? t(members.length === 0 ? 'gruppen.tischLeer' : 'gruppen.neu') : name
            }
            subtitle={
              choice === null
                ? isSwitchOn
                  ? t('gruppen.bindungOhneCatan')
                  : t('gruppen.bindungGlobal')
                : bindingOptions.find((option) => option.gameId === choice)?.label
            }
          />
        </div>

        {(activePerson === undefined || activeColors === undefined) && (
          <div className={styles.card}>
            <p className={styles.cardHint}>{t('gruppen.farbenLeer')}</p>
          </div>
        )}
        {activePerson !== undefined && activeColors !== undefined && (
          <section className={styles.card}>
            <div className={styles.head}>
              <h2>{t('gruppen.farbeFuer', { name: activePerson.name })}</h2>
              <span className={styles.muted}>{t('gruppen.farbenHinweis')}</span>
            </div>
            {scheme !== 'catan-only' && (
              <>
                <span className={styles.muted}>{t('gruppen.farbeGruppeTitel')}</span>
                <ColorPicker
                  label={t('gruppen.farbeGruppe', { name: activePerson.name })}
                  palette="group"
                  options={GROUP_COLOR_KEYS}
                  selected={activeColors.groupColor}
                  holderOf={(color) => holderOf('groupColor', color)}
                  onSelect={(color) => {
                    setColor('group', color);
                  }}
                />
              </>
            )}
            {activeColors.catanColor !== undefined &&
              (scheme === 'catan-only' || !isCatanHidden) && (
                <>
                  <span className={styles.muted}>
                    {scheme === 'catan-only'
                      ? t('gruppen.farbeCatanGruppeTitel')
                      : t('gruppen.farbeCatanTitel')}
                  </span>
                  <ColorPicker
                    label={t(
                      scheme === 'catan-only' ? 'gruppen.farbeCatanGruppe' : 'gruppen.farbeCatan',
                      { name: activePerson.name },
                    )}
                    palette="catan"
                    options={CATAN_COLOR_KEYS}
                    selected={activeColors.catanColor}
                    holderOf={(color) => holderOf('catanColor', color)}
                    onSelect={(color) => {
                      setColor('catan', color);
                    }}
                  />
                </>
              )}
          </section>
        )}
      </div>

      <div className={styles.columns}>
        <div className={styles.section}>
          <label htmlFor={nameId} className={styles.label}>
            {t('gruppen.name')}
          </label>
          <input
            id={nameId}
            type="text"
            autoComplete="off"
            // K-22: the key of the keyboard only closes it; the table is stored by the button.
            enterKeyHint="done"
            onKeyDown={closeKeyboardOnEnter}
            placeholder={t('gruppen.namePlatzhalter')}
            data-need={isBlankName(name) || isNameTaken ? '' : undefined}
            value={name}
            onChange={(event) => {
              setTypedName(event.target.value);
            }}
          />
          {/* Checked while typing like renaming (design I1-F). */}
          {isTypedNameBlank && (
            <Notice tone="error">
              <p>{t('verwaltung.nameLeer')}</p>
            </Notice>
          )}
          {isNameTaken && (
            <Notice tone="error">
              <p>
                {archivedHolder === undefined ? (
                  t('gruppen.gleicherName', { name: cleanName(name) })
                ) : (
                  <ArchivedNameText
                    name={archivedHolder.name}
                    href={tableHref(archivedHolder.id)}
                  />
                )}
              </p>
            </Notice>
          )}
        </div>

        <fieldset className={styles.section}>
          <legend className={styles.label}>{t('gruppen.spiele')}</legend>
          {isBindingLocked && (
            <p className={cx(styles.lockNote, styles.matchLock)}>
              <LockIcon size={LOCK_ICON_SIZE} />
              <span className={styles.lockText}>{t('gruppen.partieLaeuft')}</span>
              <PressableButton
                type="button"
                className={styles.lockPill}
                onClick={() => {
                  setIsAskingEnd(true);
                }}
              >
                {t('gruppen.partieBeenden')}
              </PressableButton>
            </p>
          )}
          <BindingPicker
            supported={supportedOptions}
            custom={customOptions}
            choice={choice}
            memberCount={members.length}
            isLocked={isBindingLocked}
            onChoose={(next) => {
              change(memberIds, colors, next, isCatanExcluded);
            }}
          />
          {choice === null && (
            <SwitchRow
              title={t('gruppen.catanAusschliessen')}
              note={
                isCatanHidden
                  ? t('gruppen.catanAusschliessenFest')
                  : members.length > GROUP_MAX_PLAYERS_WITH_COLORS
                    ? t('gruppen.catanAusschliessenZuViele')
                    : t('gruppen.catanAusschliessenHinweis')
              }
              isOn={isSwitchOn}
              isLocked={isBindingLocked || isCatanHidden}
              isDisabled={members.length > GROUP_MAX_PLAYERS_WITH_COLORS}
              onToggle={() => {
                change(memberIds, colors, choice, !isCatanExcluded);
              }}
            />
          )}
        </fieldset>
      </div>

      {saveFailure !== null && (
        <Notice tone="error">
          <p>
            {t(
              saveFailure === 'person-archived'
                ? 'gruppen.personArchiviert'
                : saveFailure === 'game-archived'
                  ? 'gruppen.spielArchiviert'
                  : group === undefined
                    ? 'gruppen.fehlerSpeichern'
                    : 'gruppen.fehlerBearbeiten',
            )}
          </p>
        </Notice>
      )}
      {isAskingEnd && bindingLock === 'score-pad' && (
        <EndScorePadDialog
          roundCount={pad?.status === 'active' ? pad.pad.rounds.length : null}
          onCancel={() => {
            setIsAskingEnd(false);
          }}
          onEnd={() => {
            setIsAskingEnd(false);
            startTransition(async () => {
              await scorePad.endWithoutResult();
            });
          }}
        />
      )}
      {isAskingEnd && bindingLock !== 'score-pad' && (
        <EndMatchDialog
          onCancel={() => {
            setIsAskingEnd(false);
          }}
          onEnd={() => {
            setIsAskingEnd(false);
            startTransition(async () => {
              await sessions.endWithoutResult();
            });
          }}
        />
      )}
      <div className={styles.saveBar}>
        <PressableButton
          type="submit"
          className={cx(styles.save, !canSave && styles.looksOff)}
          aria-disabled={!canSave}
        >
          {t(group === undefined ? 'gruppen.speichern' : 'gruppen.aenderungenSpeichern')}
        </PressableButton>
      </div>
    </form>
  );
}

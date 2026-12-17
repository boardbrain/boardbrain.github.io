import { useReducedMotion } from 'motion/react';
import { useId, useRef, useState, useTransition } from 'react';
import {
  cleanName,
  containsName,
  type CustomGame,
  type GameId,
  type ScoringDirection,
} from '@/core/model';
import type { SnapshotKey } from '@/core/backup';
import { t } from '@/i18n/t';
import { useAppDependencies } from '@/ui/AppDependencies';
import { useChangeMessages } from '@/ui/views/data/ChangeMessages';
import { ConfirmDialog } from '@/ui/components/ConfirmDialog';
import { cx } from '@/ui/components/classNames';
import { closeKeyboardOnEnter } from '@/ui/components/fieldChain';
import { nudgeMissing } from '@/ui/components/nudge';
import { PressableButton } from '@/ui/components/Pressable';
import { Unfold } from '@/ui/components/Unfold';
import { ArchivedNameText } from '@/ui/views/management/ArchiveControls';
import { archivedNamed } from '@/ui/views/management/archiveModel';
import styles from './GameEditor.module.css';

type Scoring = ScoringDirection | null;

const SCORING_ROWS = [
  { value: null, title: 'spiele.wertung.keine', text: 'spiele.wertung.keineText' },
  { value: 'highest-wins', title: 'spiele.wertung.meiste', text: 'spiele.wertung.meisteText' },
  { value: 'lowest-wins', title: 'spiele.wertung.wenigste', text: 'spiele.wertung.wenigsteText' },
] as const;

function resultsText(count: number): string {
  return count === 1
    ? t('spiele.einErgebnisMitPunkten')
    : t('spiele.ergebnisseMitPunkten', { anzahl: count });
}

type GameEditorProps = {
  /** The game to edit; without it a new game is created (US-SP-02). */
  readonly game?: CustomGame | undefined;
  /** Names of all other games, Catan included (US-SP-02 AK-2). */
  readonly otherNames: readonly string[];
  /** The other custom games, archived ones included, for the way to an archived one (N1). */
  readonly otherGames: readonly CustomGame[];
  /** Results of the game with points: "Keine" is locked and a new direction asks (US-VW-07). */
  readonly scoredCount: number;
  readonly onSaved: (gameId: GameId) => void;
};

/**
 * "Neues Spiel" and "Spiel bearbeiten" (design I3-B V2, US-SP-02 AK-1, AK-4, US-VW-07): name and
 * "Punkte" as a list. A taken name shows at once and locks saving; "Keine" is locked while results
 * have points; changing the direction of such a game asks before saving.
 */
export function GameEditor({
  game,
  otherNames,
  otherGames,
  scoredCount,
  onSaved,
}: GameEditorProps): React.JSX.Element {
  const { masterData } = useAppDependencies();
  const changeMessages = useChangeMessages();
  const nameId = useId();
  const scoringId = useId();
  const [name, setName] = useState(game?.name ?? '');
  const [scoring, setScoring] = useState<Scoring>(game?.scoring ?? null);
  const [isAsking, setIsAsking] = useState(false);
  const [isTakenOnSave, setIsTakenOnSave] = useState(false);
  // Once stored, the new name is among the taken ones until the page closes; no hint then.
  const [isSaved, setIsSaved] = useState(false);
  const [isNoneRefused, setIsNoneRefused] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isTaken = !isSaved && (containsName(otherNames, name) || isTakenOnSave);
  // Design I5-B N1: a name of an archived game leads to it.
  const archivedHolder = archivedNamed(otherGames, name);
  const isNoneLocked = scoredCount > 0;
  const isChanged = cleanName(name) !== game?.name || scoring !== (game.scoring ?? null);
  const canSave = cleanName(name) !== '' && !isTaken && isChanged && !isPending;
  const isNameMissing = cleanName(name) === '' || isTaken;
  const formRef = useRef<HTMLFormElement>(null);
  const isReduced = useReducedMotion() === true;

  function store(): void {
    setIsAsking(false);
    // Unexpected errors in the transition reach the error view of the routes (ADR-025).
    startTransition(async () => {
      if (game === undefined) {
        const created = await masterData.createCustomGame(name, scoring ?? undefined);
        if (created.ok) {
          setIsSaved(true);
          onSaved(created.value.id);
        } else {
          // Only if a game of this name was created meanwhile; empty names cannot be saved.
          setIsTakenOnSave(true);
        }
        return;
      }
      if (cleanName(name) !== game.name) {
        const renamed = await masterData.renameCustomGame({ gameId: game.id, name });
        if (!renamed.ok) {
          setIsTakenOnSave(true);
          return;
        }
      }
      let snapshot: SnapshotKey | null = null;
      if (scoring !== (game.scoring ?? null)) {
        const changed = await masterData.changeCustomGameScoring({ gameId: game.id, scoring });
        if (!changed.ok) {
          // US-VW-07 AK-4: a result with points was stored meanwhile; the editor stays open.
          setIsNoneRefused(true);
          return;
        }
        snapshot = changed.value.snapshot;
      }
      setIsSaved(true);
      // I5-C: "Wiederherstellen" only if new winners took the snapshot "Vor Bearbeiten".
      changeMessages.changed(t('aenderung.geaendert', { name: cleanName(name) }), snapshot);
      onSaved(game.id);
    });
  }

  // US-VW-07 AK-3: a new direction changes places and statistics of results with points.
  const shouldAsk =
    game?.scoring !== undefined && scoring !== null && scoring !== game.scoring && scoredCount > 0;

  return (
    <form
      ref={formRef}
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSave) {
          // Like every form: the button only looks disabled, a tap lights up the name.
          nudgeMissing(formRef.current, isReduced);
          return;
        }
        if (shouldAsk) {
          setIsAsking(true);
          return;
        }
        store();
      }}
    >
      <div className={styles.section}>
        <label htmlFor={nameId} className={styles.label}>
          {t('allgemein.name')}
        </label>
        <input
          id={nameId}
          type="text"
          autoComplete="off"
          // K-22: the key of the keyboard only closes it; the game is stored by the button.
          enterKeyHint="done"
          onKeyDown={closeKeyboardOnEnter}
          className={cx(styles.field, isTaken && styles.bad)}
          placeholder={t('spiele.nameBeispiel')}
          aria-label={t('spiele.nameFeld')}
          aria-invalid={isTaken}
          data-need={isNameMissing ? '' : undefined}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setIsTakenOnSave(false);
          }}
        />
        <Unfold isOpen={isTaken} isQuick>
          <p className={styles.error}>
            {archivedHolder === undefined ? (
              t('spiele.nameGibtEs')
            ) : (
              <ArchivedNameText
                name={archivedHolder.name}
                href={`/verwaltung/spiele/${archivedHolder.id}`}
              />
            )}
          </p>
        </Unfold>
      </div>
      <div className={styles.section}>
        <h2 id={scoringId} className={styles.label}>
          {t('spiele.punkte')}
        </h2>
        <div className={styles.group} role="radiogroup" aria-labelledby={scoringId}>
          {SCORING_ROWS.map((row) => (
            <PressableButton
              key={row.title}
              type="button"
              role="radio"
              className={styles.radioRow}
              aria-checked={scoring === row.value}
              disabled={row.value === null && isNoneLocked}
              onClick={() => {
                setScoring(row.value);
                setIsNoneRefused(false);
              }}
            >
              <span className={styles.radio} aria-hidden="true" />
              <span className={styles.text}>
                {t(row.title)}
                <small className={styles.sub}>{t(row.text)}</small>
              </span>
            </PressableButton>
          ))}
        </div>
        <Unfold isOpen={isNoneRefused} isQuick>
          <p className={styles.error}>{t('spiele.keineNichtMehr')}</p>
        </Unfold>
        {isNoneLocked && game?.scoring !== undefined && (
          <p className={styles.hint}>
            {t('spiele.keineGesperrt', { ergebnisse: resultsText(scoredCount) })}
          </p>
        )}
      </div>
      <div className={styles.saveBar}>
        <PressableButton
          type="submit"
          className={cx(styles.save, !canSave && styles.looksOff)}
          aria-disabled={!canSave}
        >
          {t(game === undefined ? 'spiele.anlegen' : 'spiele.aenderungenSpeichern')}
        </PressableButton>
      </div>
      {isAsking && (
        <ConfirmDialog
          title={t('spiele.umkehrenFrage')}
          text={t('spiele.umkehrenText', {
            ergebnisse:
              scoredCount === 1
                ? t('spiele.einemErgebnis')
                : t('spiele.ergebnissen', { anzahl: scoredCount }),
          })}
          cancelLabel={t('allgemein.abbrechen')}
          confirmLabel={t('spiele.umkehren')}
          onCancel={() => {
            setIsAsking(false);
          }}
          onConfirm={store}
        />
      )}
    </form>
  );
}

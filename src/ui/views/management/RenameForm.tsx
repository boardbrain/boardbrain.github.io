import { useReducedMotion } from 'motion/react';
import { useRef, useState, useTransition, type SubmitEvent } from 'react';
import { cleanName, isBlankName } from '@/core/model';
import type { Result } from '@/core/shared';
import { t } from '@/i18n/t';
import { cx } from '@/ui/components/classNames';
import { Notice } from '@/ui/components/Notice';
import { nudgeMissing } from '@/ui/components/nudge';
import { UnsavedChangesGuard } from '@/ui/components/UnsavedChangesGuard';
import styles from './RenameForm.module.css';
import { PressableButton } from '@/ui/components/Pressable';

type RenameFormOptions<E extends string> = {
  readonly initialName: string;
  /** Accessible name of the field, e.g. "Neuer Name". */
  readonly fieldLabel: string;
  /** Checked while typing; a message blocks saving (US-VW-06 AK-2, US-VW-07 AK-1). */
  readonly liveError?: (name: string) => string | React.JSX.Element | null;
  readonly save: (name: string) => Promise<Result<unknown, E>>;
  /** Text for an error the service still reports, e.g. after a change in the meantime. */
  readonly messageFor: (error: E, name: string) => string;
  /** Called after saving and after cancelling. */
  readonly onClose: () => void;
};

type Submitted<E extends string> = { readonly error: E; readonly name: string };

/**
 * Renaming in place (design I1-F): the field with "Abbrechen | Speichern" takes the place of the
 * profile next to the card, so nothing below moves. Problems are checked while typing and shown
 * below the card; an error blocks saving (decision of the PO). Leaving with an unsaved name asks
 * first. Returns the form and the messages for their two places.
 */
export function useRenameForm<E extends string>({
  initialName,
  fieldLabel,
  liveError,
  save,
  messageFor,
  onClose,
}: RenameFormOptions<E>): { form: React.JSX.Element; notices: React.JSX.Element | null } {
  const [name, setName] = useState(initialName);
  const [submitted, setSubmitted] = useState<Submitted<E> | null>(null);
  const [isPending, startTransition] = useTransition();
  const isChanged = cleanName(name) !== initialName;
  const blockingError = isBlankName(name) ? t('verwaltung.nameLeer') : (liveError?.(name) ?? null);
  const canSave = isChanged && blockingError === null && !isPending;
  const formRef = useRef<HTMLFormElement>(null);
  const isReduced = useReducedMotion() === true;
  const savedError = submitted?.name === name ? messageFor(submitted.error, cleanName(name)) : null;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!canSave) {
      // Like every form: the button only looks disabled, a tap lights up the name.
      nudgeMissing(formRef.current, isReduced);
      return;
    }
    // Unexpected errors in the transition reach the error boundary of the view (ADR-025).
    const value = name;
    startTransition(async () => {
      const result = await save(value);
      startTransition(() => {
        if (result.ok) {
          onClose();
          return;
        }
        setSubmitted({ error: result.error, name: value });
      });
    });
  }

  const form = (
    <form ref={formRef} className={styles.form} onSubmit={handleSubmit}>
      <input
        type="text"
        autoComplete="off"
        autoFocus
        aria-label={fieldLabel}
        data-need={blockingError === null ? undefined : ''}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            onClose();
          }
        }}
      />
      <div className={styles.buttons}>
        <PressableButton type="button" className={styles.cancel} onClick={onClose}>
          {t('allgemein.abbrechen')}
        </PressableButton>
        <PressableButton
          type="submit"
          className={cx(!canSave && styles.looksOff)}
          aria-disabled={!canSave}
        >
          {t('allgemein.speichern')}
        </PressableButton>
      </div>
      <UnsavedChangesGuard
        isDirty={isChanged && !isPending}
        text={t('verwerfen.name', { name: cleanName(name) })}
      />
    </form>
  );

  const error = blockingError ?? savedError;
  const notices =
    error === null ? null : (
      <div className={styles.notices}>
        <Notice tone="error">
          <p>{error}</p>
        </Notice>
      </div>
    );

  return { form, notices };
}

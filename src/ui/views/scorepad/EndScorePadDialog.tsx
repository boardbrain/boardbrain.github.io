import { t } from '@/i18n/t';
import { MatchDialog } from '@/ui/views/match/MatchDialog';

/**
 * The question before a running score pad ends without a result (US-NB-04, FA-AB-08): how many
 * rounds are discarded; `null` if the rounds cannot be read, e.g. of an unknown version.
 */
export function EndScorePadDialog({
  roundCount,
  onCancel,
  onEnd,
}: {
  readonly roundCount: number | null;
  readonly onCancel: () => void;
  readonly onEnd: () => void;
}): React.JSX.Element {
  const rounds =
    roundCount === null
      ? []
      : [
          roundCount === 0
            ? t('notizblock.beendenKeineRunde')
            : roundCount === 1
              ? t('notizblock.beendenEineRunde')
              : t('notizblock.beendenRunden', { anzahl: roundCount }),
        ];
  return (
    <MatchDialog
      title={t('notizblock.beendenFrage')}
      lines={[...rounds, t('notizblock.beendenText')]}
      cancelLabel={t('allgemein.abbrechen')}
      confirmLabel={t('notizblock.beenden')}
      isDanger
      onCancel={onCancel}
      onConfirm={onEnd}
    />
  );
}

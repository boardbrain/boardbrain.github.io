import { m } from 'motion/react';
import { useState } from 'react';
import { formatDate } from '@/i18n/format';
import { t } from '@/i18n/t';
import { BottomSheet } from '@/ui/components/BottomSheet';
import { ChevronIcon } from '@/ui/components/Icons';
import { PressableButton } from '@/ui/components/Pressable';
import { Unfold } from '@/ui/components/Unfold';
import { IconBox } from '@/ui/views/data/MarkRow';
import { FeedbackSheet } from '@/ui/views/feedback/FeedbackSheet';
import type { NewsOfVersion, ReleaseNews } from './releaseNews';
import styles from './NewsSheet.module.css';

const ICON_SIZE = 20;
const CHEVRON_SIZE = 18;

function versionText(release: ReleaseNews): string {
  return t('neues.version', {
    version: release.version,
    datum: formatDate(release.releasedAt),
  });
}

function NewsList({ release }: { readonly release: ReleaseNews }): React.JSX.Element {
  return (
    <ul className={styles.news}>
      {release.items.map((item) => (
        <li key={item.title} className={styles.item}>
          <IconBox>
            <item.icon size={ICON_SIZE} />
          </IconBox>
          <span className={styles.itemText}>
            <strong>{t(item.title)}</strong>
            <small>{t(item.note)}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

// Design E1: a card that opens in place, like the rounds of a result (RoundsCard).
function EarlierVersions({
  releases,
}: {
  readonly releases: readonly ReleaseNews[];
}): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className={styles.card}>
      <PressableButton
        type="button"
        className={styles.row}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen(!isOpen);
        }}
      >
        <span className={styles.rowText}>
          <strong>{t('neues.frueher')}</strong>
          <small>{releases.map((release) => release.version).join(t('neues.trenner'))}</small>
        </span>
        <m.span className={styles.chevron} animate={{ rotate: isOpen ? 90 : 0 }}>
          <ChevronIcon size={CHEVRON_SIZE} />
        </m.span>
      </PressableButton>
      <Unfold isOpen={isOpen} className={styles.earlier}>
        {releases.map((release) => (
          <section key={release.version} className={styles.version}>
            <h3 className={styles.versionTitle}>{versionText(release)}</h3>
            <NewsList release={release} />
          </section>
        ))}
      </Unfold>
    </div>
  );
}

/**
 * "Was ist neu?" (US-UP-03, design I6-B2 N1, L1, V2, E1): a sheet from below with the novelties of
 * the running version; the earlier versions fold out below. It opens once by itself after an
 * update and any time from the version in the settings. "Verstanden" stays in view however long the
 * texts are. "Feedback" (US-RM-01 AK-5) opens its sheet over this one, which stays until it is closed.
 */
export function NewsSheet({
  news,
  isAfterUpdate = false,
  onClose,
}: {
  readonly news: NewsOfVersion;
  /** Opened by itself after an update: it also tells the update (instead of the note N1 of I4-D). */
  readonly isAfterUpdate?: boolean;
  readonly onClose: () => void;
}): React.JSX.Element {
  const { current, earlier } = news;
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  return (
    <>
      {/* Escape closes only the sheet on top. */}
      <BottomSheet
        label={t('neues.titel')}
        className={styles.sheet}
        isClosable={!isFeedbackOpen}
        onClose={onClose}
      >
        <div className={styles.body}>
          <div className={styles.head}>
            <h2 className={styles.title}>{t('neues.titel')}</h2>
            <span className={styles.subtitle}>
              {isAfterUpdate
                ? t('update.aktualisiert', { version: current.version })
                : versionText(current)}
            </span>
          </div>
          <NewsList release={current} />
          {earlier.length > 0 && <EarlierVersions releases={earlier} />}
          <div className={styles.card}>
            <PressableButton
              type="button"
              className={styles.row}
              aria-haspopup="dialog"
              onClick={() => {
                setIsFeedbackOpen(true);
              }}
            >
              <span className={styles.rowText}>
                <strong>{t('feedback.titel')}</strong>
                <small>{t('feedback.hinweis')}</small>
              </span>
              <span className={styles.chevron}>
                <ChevronIcon size={CHEVRON_SIZE} />
              </span>
            </PressableButton>
          </div>
          <div className={styles.foot}>
            <PressableButton type="button" className={styles.done} onClick={onClose}>
              {t('neues.verstanden')}
            </PressableButton>
          </div>
        </div>
      </BottomSheet>
      {isFeedbackOpen && (
        <FeedbackSheet
          version={current.version}
          onClose={() => {
            setIsFeedbackOpen(false);
          }}
        />
      )}
    </>
  );
}

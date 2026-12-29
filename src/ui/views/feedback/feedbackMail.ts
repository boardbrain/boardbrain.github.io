import { t } from '@/i18n/t';

/**
 * Where feedback goes (FA-RM-01, E-116): an alias of the developer only for the apps, because the
 * address is public with the app; replies come from it, too.
 */
export const FEEDBACK_ADDRESS = 'jonasss29-dev@posteo.de';

/** Why someone writes; it decides the subject, so both kinds are told apart in the mailbox. */
export type FeedbackKind = 'usage' | 'issue';

/**
 * The link that opens a new mail with its subject (US-RM-01 AK-2, AK-3). Besides the version it
 * carries nothing from the app (NFA-DH-02); the user sends the mail in their own mail program.
 */
export function feedbackMailLink(kind: FeedbackKind, version: string): string {
  const subject = t(kind === 'usage' ? 'feedback.betreffNutzung' : 'feedback.betreffFehler', {
    version,
  });
  return `mailto:${FEEDBACK_ADDRESS}?subject=${encodeURIComponent(subject)}`;
}

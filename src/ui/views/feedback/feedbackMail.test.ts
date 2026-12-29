import { describe, expect, it } from 'vitest';
import { FEEDBACK_ADDRESS, feedbackMailLink } from './feedbackMail';

describe('US-RM-01 feedback by mail', () => {
  it('AK-2: "Ich nutze die App" writes that with the version into the subject', () => {
    expect(decodeURIComponent(feedbackMailLink('usage', '0.6.0'))).toBe(
      `mailto:${FEEDBACK_ADDRESS}?subject=Ich nutze BoardBrain 0.6.0`,
    );
  });

  it('AK-3: "Fehler oder Idee" has a subject of its own with the version', () => {
    expect(decodeURIComponent(feedbackMailLink('issue', '0.6.0'))).toBe(
      `mailto:${FEEDBACK_ADDRESS}?subject=Feedback zu BoardBrain 0.6.0`,
    );
  });

  it('AK-2, AK-3: carries only the subject, encoded for every mail program', () => {
    for (const kind of ['usage', 'issue'] as const) {
      const link = new URL(feedbackMailLink(kind, '0.6.0'));
      expect([...link.searchParams.keys()]).toEqual(['subject']);
      // A plus or a bare space would stand in the subject in some mail programs.
      expect(link.search).not.toMatch(/[+ ]/u);
    }
  });
});

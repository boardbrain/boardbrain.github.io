import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithApp } from '@tests/support/renderWithApp';
import { FEEDBACK_ADDRESS, feedbackMailLink } from './feedbackMail';
import { FeedbackSheet } from './FeedbackSheet';

// jsdom has no clipboard; the tests put their own in place.
function stubClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
}

function sheet(): HTMLElement {
  return screen.getByRole('dialog', { name: 'Feedback' });
}

describe('US-RM-01 feedback', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('AK-1: says who is behind the app and that a short word is welcome', () => {
    renderWithApp(<FeedbackSheet version="0.6.0" onClose={() => undefined} />);

    expect(
      within(sheet()).getByText(
        'Ich bekomme nicht mit, wer die App nutzt. Umso mehr freue ich mich, wenn du es mir kurz sagst :)',
      ),
    ).toBeInTheDocument();
    expect(within(sheet()).getByText('Jonas, Entwickler von BoardBrain')).toBeInTheDocument();
  });

  it('AK-2, AK-3: both ways open a mail with the subject of the running version', () => {
    renderWithApp(<FeedbackSheet version="0.6.0" onClose={() => undefined} />);

    expect(within(sheet()).getByRole('link', { name: 'Ich nutze die App' })).toHaveAttribute(
      'href',
      feedbackMailLink('usage', '0.6.0'),
    );
    expect(within(sheet()).getByRole('link', { name: 'Fehler oder Idee' })).toHaveAttribute(
      'href',
      feedbackMailLink('issue', '0.6.0'),
    );
  });

  it('AK-4: a tap on the address copies it', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    stubClipboard(writeText);
    renderWithApp(<FeedbackSheet version="0.6.0" onClose={() => undefined} />);
    expect(within(sheet()).getByText(FEEDBACK_ADDRESS)).toBeInTheDocument();

    fireEvent.click(within(sheet()).getByRole('button', { name: `${FEEDBACK_ADDRESS} kopieren` }));

    expect(
      await within(sheet()).findByRole('button', { name: `${FEEDBACK_ADDRESS} kopiert` }),
    ).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(FEEDBACK_ADDRESS);
  });

  it('AK-4: without clipboard access the address is selected instead', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderWithApp(<FeedbackSheet version="0.6.0" onClose={() => undefined} />);

    fireEvent.click(within(sheet()).getByRole('button', { name: `${FEEDBACK_ADDRESS} kopieren` }));

    await waitFor(() => {
      expect(log).toHaveBeenCalled();
    });
    expect(window.getSelection()?.toString()).toBe(FEEDBACK_ADDRESS);
    expect(
      within(sheet()).queryByRole('button', { name: `${FEEDBACK_ADDRESS} kopiert` }),
    ).not.toBeInTheDocument();
  });

  it('closes with Escape', async () => {
    const onClose = vi.fn();
    renderWithApp(<FeedbackSheet version="0.6.0" onClose={onClose} />);

    await userEvent.setup().keyboard('{Escape}');
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CogIcon } from '@/ui/components/Icons';
import { renderWithApp } from '@tests/support/renderWithApp';
import { NewsSheet } from './NewsSheet';
import type { ReleaseNews } from './releaseNews';

function release(version: string, releasedAt: string): ReleaseNews {
  return {
    version,
    releasedAt,
    items: [{ icon: CogIcon, title: 'einstellungen.titel', note: 'einstellungen.diagnoseHinweis' }],
  };
}

const NEWEST = release('0.6.2', '2027-02-07T12:00:00.000Z');
const EARLIER = [
  release('0.6.1', '2027-01-24T12:00:00.000Z'),
  release('0.6.0', '2027-01-10T12:00:00.000Z'),
];

function sheet(): HTMLElement {
  return screen.getByRole('dialog', { name: 'Was ist neu?' });
}

describe('US-UP-03 "Was ist neu?" (design I6-B2)', () => {
  it('AK-3: from the settings it names version and day and shows only the newest', () => {
    renderWithApp(
      <NewsSheet news={{ current: NEWEST, earlier: EARLIER }} onClose={() => undefined} />,
    );

    expect(within(sheet()).getByText('Version 0.6.2 · 07.02.2027')).toBeInTheDocument();
    expect(within(sheet()).getAllByRole('listitem')).toHaveLength(1);
  });

  it('AK-1: after an update it tells the update', () => {
    renderWithApp(
      <NewsSheet news={{ current: NEWEST, earlier: [] }} isAfterUpdate onClose={() => undefined} />,
    );

    expect(within(sheet()).getByText('Aktualisiert auf 0.6.2')).toBeInTheDocument();
  });

  it('E1: "Frühere Versionen" folds out the versions before, newest first, and in again', async () => {
    const user = userEvent.setup();
    renderWithApp(
      <NewsSheet news={{ current: NEWEST, earlier: EARLIER }} onClose={() => undefined} />,
    );
    const row = within(sheet()).getByRole('button', { name: /^Frühere Versionen/u });
    expect(row).toHaveTextContent('0.6.1 · 0.6.0');
    expect(row).toHaveAttribute('aria-expanded', 'false');

    await user.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(sheet())
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['Version 0.6.1 · 24.01.2027', 'Version 0.6.0 · 10.01.2027']);

    await user.click(row);
    await waitFor(() => {
      expect(within(sheet()).queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
    });
  });

  it('E1: without earlier versions there is no row', () => {
    renderWithApp(<NewsSheet news={{ current: NEWEST, earlier: [] }} onClose={() => undefined} />);

    expect(within(sheet()).queryByText('Frühere Versionen')).not.toBeInTheDocument();
  });

  it('"Verstanden" closes it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderWithApp(<NewsSheet news={{ current: NEWEST, earlier: [] }} onClose={onClose} />);

    await user.click(within(sheet()).getByRole('button', { name: 'Verstanden' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

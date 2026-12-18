import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithApp } from '@tests/support/renderWithApp';
import { SettingsView } from './SettingsView';

const BUILD = { version: '0.6.0', builtAt: '2026-12-18T19:14:00.000Z', isDevelopment: false };

function catanSwitch(): HTMLElement {
  return screen.getByRole('switch', { name: /Ich hasse Catan!/u });
}

describe('US-SP-05 Catan app-wide hidden ("Ich hasse Catan!")', () => {
  it('AK-1: offers the switch with its subtitle, off by default', async () => {
    renderWithApp(<SettingsView build={BUILD} />);

    expect(await screen.findByRole('switch', { name: /Ich hasse Catan!/u })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByText('Die Catan-Funktionen werden ausgeblendet.')).toBeInTheDocument();
  });

  it('AK-2: switches on only after the warning, cancel keeps it off, off needs no question', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<SettingsView build={BUILD} />);
    await user.click(await screen.findByRole('switch', { name: /Ich hasse Catan!/u }));

    const warning = screen.getByRole('alertdialog', { name: 'Catan ausblenden?' });
    expect(
      within(warning).getByText('Nicht mehr in Spielliste und an Tischen'),
    ).toBeInTheDocument();
    await user.click(within(warning).getByRole('button', { name: 'Abbrechen' }));
    expect(catanSwitch()).toHaveAttribute('aria-checked', 'false');

    await user.click(catanSwitch());
    await user.click(screen.getByRole('button', { name: 'Ausblenden' }));
    await waitFor(() => {
      expect(catanSwitch()).toHaveAttribute('aria-checked', 'true');
    });
    expect((await db.meta.get('settings'))?.value).toMatchObject({ hidesCatan: true });

    await user.click(catanSwitch());
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(catanSwitch()).toHaveAttribute('aria-checked', 'false');
    });
  });
});

describe('US-UP-01 AK-5 version and build', () => {
  it('names version and build and leads to the diagnostics (design I6-B G1)', async () => {
    renderWithApp(<SettingsView build={BUILD} />);

    expect(await screen.findByText('Version 0.6.0')).toBeInTheDocument();
    expect(screen.getByText(/^Build 18\.12\.2026/u)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Diagnose/u })).toHaveAttribute('href', '/diagnose');
  });
});

describe('Design I6-B A3: the whole page of I6 from the start', () => {
  it('shows the later settings greyed and not tappable, without a note', async () => {
    renderWithApp(<SettingsView build={BUILD} />);

    for (const name of [/Bildschirm beim Notizblock an/u, /Freundliche Statistik/u]) {
      const row = await screen.findByRole('switch', { name });
      expect(row).toBeDisabled();
      expect(row).toHaveAttribute('aria-checked', 'false');
    }
    expect(catanSwitch()).toBeEnabled();
    // PO 19.12.2026: no headings below the title
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
      'Einstellungen',
    ]);
    expect(screen.getByText('Holz ·')).toBeInTheDocument();
    expect(screen.getByText('Was ist neu?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Design/u })).not.toBeInTheDocument();
    expect(screen.queryByText(/später|bald|kommt/iu)).not.toBeInTheDocument();
  });
});

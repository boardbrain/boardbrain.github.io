import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { ScreenKeeper } from '@/app/ports';
import { renderWithApp } from '@tests/support/renderWithApp';
import { SettingsView } from './SettingsView';

const BUILD = { version: '0.6.0', builtAt: '2026-12-18T19:14:00.000Z', isDevelopment: false };

function keeper(changes: Partial<ScreenKeeper>): ScreenKeeper {
  return {
    isSupported: true,
    keepOn: () => () => undefined,
    isRefused: () => false,
    onChange: () => () => undefined,
    ...changes,
  };
}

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

describe('US-NB-06 "Bildschirm beim Notizblock an"', () => {
  const NAME = /Bildschirm beim Notizblock an/u;

  it('AK-1: is off by default, switches at once and stays stored', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<SettingsView build={BUILD} />);
    const row = await screen.findByRole('switch', { name: NAME });
    expect(row).toHaveAttribute('aria-checked', 'false');

    await user.click(row);
    await waitFor(() => {
      expect(row).toHaveAttribute('aria-checked', 'true');
    });
    expect((await db.meta.get('settings'))?.value).toMatchObject({ keepsScreenOn: true });
  });

  it('AK-4, H1: is greyed with the reason where the device cannot do it', async () => {
    const { db } = renderWithApp(<SettingsView build={BUILD} />, {
      screenKeeper: keeper({ isSupported: false }),
    });
    // Switched on elsewhere, e.g. taken over from a backup.
    await db.meta.put({ key: 'settings', value: { keepsScreenOn: true } });

    const row = await screen.findByRole('switch', { name: NAME });
    expect(row).toBeDisabled();
    expect(row).toHaveTextContent('Geht auf diesem Gerät nicht');
    expect(row).toHaveAttribute('aria-checked', 'false');
  });

  it('AK-4: says when the device refuses at the moment, and stays tappable', async () => {
    const { db } = renderWithApp(<SettingsView build={BUILD} />, {
      screenKeeper: keeper({ isRefused: () => true }),
    });
    const row = await screen.findByRole('switch', { name: NAME });
    expect(row).toHaveTextContent('Geht nicht aus, solange er offen ist');

    await db.meta.put({ key: 'settings', value: { keepsScreenOn: true } });
    await waitFor(() => {
      expect(row).toHaveTextContent('Gerät lehnt es gerade ab');
    });
    expect(row).toBeEnabled();
  });
});

describe('US-ST-07 "Freundliche Statistik"', () => {
  it('AK-1: is off by default, switches at once and stays stored', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<SettingsView build={BUILD} />);
    const row = await screen.findByRole('switch', { name: /Freundliche Statistik/u });
    expect(row).toHaveAttribute('aria-checked', 'false');

    await user.click(row);
    await waitFor(() => {
      expect(row).toHaveAttribute('aria-checked', 'true');
    });
    expect((await db.meta.get('settings'))?.value).toMatchObject({ friendlyStatistics: true });
  });
});

describe('US-UP-03 AK-3 "Was ist neu?" at the version', () => {
  it('opens the novelties of the running version, again and again', async () => {
    const user = userEvent.setup();
    renderWithApp(<SettingsView build={{ ...BUILD, version: __APP_VERSION__ }} />);
    const row = await screen.findByRole('button', { name: /Was ist neu\?/u });

    for (let round = 0; round < 2; round++) {
      await user.click(row);
      const sheet = screen.getByRole('dialog', { name: 'Was ist neu?' });
      expect(sheet).toHaveTextContent(`Version ${__APP_VERSION__}`);
      await user.click(within(sheet).getByRole('button', { name: 'Verstanden' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
  });

  it('without texts for the version the row only names it', async () => {
    renderWithApp(<SettingsView build={{ ...BUILD, version: '0.0.1' }} />);

    expect(await screen.findByText('Version 0.0.1')).toBeInTheDocument();
    expect(screen.queryByText(/Was ist neu\?/u)).not.toBeInTheDocument();
  });
});

describe('Design I6-B A3: the whole page of I6 from the start', () => {
  it('shows the design of I6-C greyed and not tappable, without a note', async () => {
    renderWithApp(<SettingsView build={BUILD} />);

    expect(await screen.findByText('Holz ·')).toBeInTheDocument();
    // PO 19.12.2026: no headings below the title
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
      'Einstellungen',
    ]);
    expect(screen.queryByRole('button', { name: /Design/u })).not.toBeInTheDocument();
    expect(screen.queryByText(/später|bald|kommt/iu)).not.toBeInTheDocument();
  });
});

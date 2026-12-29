import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { ScreenKeeper } from '@/app/ports';
import type { BoardBrainDb } from '@/infra/db/database';
import { feedbackMailLink } from '@/ui/views/feedback/feedbackMail';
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

describe('US-RM-01 feedback', () => {
  it('AK-1: the row above the diagnostics opens the sheet for the running version', async () => {
    const user = userEvent.setup();
    renderWithApp(<SettingsView build={BUILD} />);
    const row = await screen.findByRole('button', { name: /^Feedback/u });
    expect(row).toHaveTextContent('Schreib mir gerne, dass du die App nutzt');
    expect(
      row.compareDocumentPosition(screen.getByRole('link', { name: /Diagnose/u })) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await user.click(row);
    const sheet = screen.getByRole('dialog', { name: 'Feedback' });
    expect(within(sheet).getByRole('link', { name: 'Ich nutze die App' })).toHaveAttribute(
      'href',
      feedbackMailLink('usage', BUILD.version),
    );
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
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

describe('US-GB-01 designs and accent colour (design I6-C)', () => {
  const storedLook = async (db: BoardBrainDb): Promise<unknown> =>
    (await db.meta.get('settings'))?.value;

  async function openDesign(user: UserEvent): Promise<void> {
    await user.click(await screen.findByRole('button', { name: /^Design/u }));
  }
  const accents = (): HTMLElement => screen.getByRole('radiogroup', { name: 'Akzentfarbe' });
  const accentNames = (): readonly (string | null)[] =>
    within(accents())
      .getAllByRole('radio')
      .map((radio) => radio.getAttribute('aria-label'));

  it('names the chosen design in its row, folded in at first', async () => {
    const user = userEvent.setup();
    renderWithApp(<SettingsView build={BUILD} />);
    const row = await screen.findByRole('button', { name: /^Design/u });
    expect(row).toHaveTextContent('Holz ·');
    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    // PO 19.12.2026: no headings below the title
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([
      'Einstellungen',
    ]);

    await user.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(screen.getByRole('radiogroup', { name: 'Design' }))
        .getAllByRole('radio')
        .map((radio) => radio.textContent),
    ).toEqual(['HolzEmpfohlen', 'Filz', 'Schiefer', 'Samt']);
    expect(screen.getByRole('radio', { name: 'Holz, empfohlen' })).toBeChecked();
  });

  it('AK-2: offers the colours of the design with their names, the standard marked', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<SettingsView build={BUILD} />);
    await openDesign(user);
    expect(accentNames()).toEqual([
      'Bernstein, Standard, empfohlen',
      'Moos und Sand',
      'Pflaume und Gold',
    ]);
    expect(within(accents()).getByText('Moos und Sand')).toBeInTheDocument();
    expect(
      within(accents()).getByRole('radio', { name: 'Bernstein, Standard, empfohlen' }),
    ).toBeChecked();

    await user.click(within(accents()).getByRole('radio', { name: 'Pflaume und Gold' }));
    await waitFor(() => {
      expect(within(accents()).getByRole('radio', { name: 'Pflaume und Gold' })).toBeChecked();
    });
    expect(await storedLook(db)).toMatchObject({ accent: 'plum-gold' });

    // The standard is stored as "none chosen".
    await user.click(
      within(accents()).getByRole('radio', { name: 'Bernstein, Standard, empfohlen' }),
    );
    await waitFor(async () => {
      expect(await storedLook(db)).toMatchObject({ accent: null });
    });
    expect(await screen.findByText('Bernstein · Standard')).toBeInTheDocument();
  });

  it('AK-1, AK-2, AK-3: another design is stored and brings its own accent back', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<SettingsView build={BUILD} />);
    await db.meta.put({ key: 'settings', value: { theme: 'wood', accent: 'moss-sand' } });
    await openDesign(user);
    await waitFor(() => {
      expect(within(accents()).getByRole('radio', { name: 'Moos und Sand' })).toBeChecked();
    });

    // Tapping the chosen design again changes nothing.
    await user.click(screen.getByRole('radio', { name: 'Holz, empfohlen' }));
    expect(await storedLook(db)).toEqual({ theme: 'wood', accent: 'moss-sand' });

    await user.click(screen.getByRole('radio', { name: 'Schiefer' }));
    await waitFor(() => {
      expect(screen.getByRole('radio', { name: 'Schiefer' })).toBeChecked();
    });
    expect(await storedLook(db)).toEqual({ theme: 'slate', accent: null });
    expect(screen.getByRole('button', { name: /^Design/u })).toHaveTextContent('Schiefer ·');
    expect(accentNames()).toEqual([
      'Bernstein, Standard',
      'Taubenblau und Kreide',
      'Salbei und Kreidegelb',
      'Pflaume und Kreideblau',
    ]);
  });

  it('AK-5: "Glas" stands there once it was found, with its own colours', async () => {
    const user = userEvent.setup();
    const { db } = renderWithApp(<SettingsView build={BUILD} />);
    await openDesign(user);
    expect(screen.queryByRole('radio', { name: 'Glas' })).not.toBeInTheDocument();

    await db.meta.put({ key: 'settings', value: { hasGlass: true } });
    const glass = await screen.findByRole('radio', { name: 'Glas' });
    // J1: the joker lies in the corner of this tile only.
    expect(within(glass).getByTestId('joker')).toBeInTheDocument();
    expect(screen.getAllByTestId('joker')).toHaveLength(1);
    await user.click(glass);
    await waitFor(() => {
      expect(accentNames()).toEqual(['Violett, Standard', 'Beere', 'Bernstein']);
    });
    await user.click(screen.getByRole('radio', { name: 'Filz' }));
    await waitFor(() => {
      expect(screen.getByRole('radio', { name: 'Filz' })).toBeChecked();
    });
    expect(screen.getByRole('radio', { name: 'Glas' })).toBeInTheDocument();
  });
});

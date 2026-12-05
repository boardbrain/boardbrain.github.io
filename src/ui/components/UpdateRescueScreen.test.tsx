import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { UpdateOffer } from '@/app/services/updateService';
import type { ReloadableLocation, RescueUpdates } from './ErrorScreen';
import { UpdateRescueScreen } from './UpdateRescueScreen';

const LATEST: UpdateOffer = {
  from: '0.4.0',
  to: '0.5.0',
  builtAt: '2026-12-05T12:00:00.000Z',
  cache: 'boardbrain-build-c',
};

function fakeUpdates(): RescueUpdates & { readonly calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    rescue: () => Promise.resolve({ latest: LATEST, rollback: null }),
    switchToLatest: ({ shouldTakeSnapshot }) => {
      calls.push(`latest ${String(shouldTakeSnapshot)}`);
      return Promise.resolve(true);
    },
    rollback: () => {
      calls.push('rollback');
      return Promise.resolve(true);
    },
    check: () => {
      calls.push('check');
      return Promise.resolve();
    },
  };
}

function fakeLocation(calls: string[]): ReloadableLocation {
  return {
    hash: '#/',
    reload: () => {
      calls.push('reload');
    },
    reloadAt: (target) => {
      calls.push(`reload ${target}`);
    },
  };
}

describe('ADR-035 the emergency exits after an update (design I4-D)', () => {
  it('H3: a new build that cannot open the data goes back to the previous one', async () => {
    const user = userEvent.setup();
    const updates = fakeUpdates();
    render(
      <UpdateRescueScreen
        rescue={{ kind: 'failed', error: new Error('upgrade failed'), previous: '0.3.1' }}
        updates={updates}
        location={fakeLocation(updates.calls)}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Update fehlgeschlagen' })).toBeInTheDocument();
    expect(screen.getByText('Daten unverändert · 0.3.1 läuft wie bisher')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Vorige Version starten' }));

    expect(updates.calls).toEqual(['rollback']);
    // While the app loads anew, a second tap does nothing.
    expect(screen.getByRole('button', { name: 'Vorige Version starten' })).toBeDisabled();
  });

  it('R5: data of a newer build switch to that build, without a snapshot', async () => {
    const user = userEvent.setup();
    const updates = fakeUpdates();
    render(
      <UpdateRescueScreen
        rescue={{ kind: 'newer', error: new Error('VersionError'), latest: LATEST }}
        updates={updates}
        location={fakeLocation(updates.calls)}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Daten neuer als App' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Neueste Version starten' }));

    expect(updates.calls).toEqual(['latest false']);
  });

  it('R5: offline without the newer build, "Neu laden" looks for it', async () => {
    const user = userEvent.setup();
    const updates = fakeUpdates();
    render(
      <UpdateRescueScreen
        rescue={{ kind: 'newer', error: new Error('VersionError'), latest: null }}
        updates={updates}
        location={fakeLocation(updates.calls)}
      />,
    );

    expect(screen.getByText(/neueste Version mit Internet laden/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Neu laden' }));

    expect(updates.calls).toEqual(['check', 'reload']);
  });
});

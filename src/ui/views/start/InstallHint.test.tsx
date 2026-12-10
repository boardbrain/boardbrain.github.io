import { renderWithApp } from '@tests/support/renderWithApp';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { InstallPrompt } from '@/infra/platform/installPrompt';
import type { PlatformInfo } from '@/infra/platform/platform';
import { StartView } from './StartView';

const TAB: PlatformInfo = { browser: 'Chrome', system: 'android', isInstalled: false };

function renderStart(
  options: Parameters<typeof renderWithApp>[1] = {},
): ReturnType<typeof renderWithApp> {
  return renderWithApp(null, {
    routes: [{ path: '/', element: <StartView /> }],
    platform: TAB,
    ...options,
  });
}

async function openHint(): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'App installieren' }));
  return screen.findByRole('dialog', { name: 'App installieren' });
}

function offeredPrompt(
  outcome: 'accepted' | 'dismissed',
  prompt = vi.fn(() => Promise.resolve(outcome)),
): InstallPrompt {
  return { canPrompt: () => true, onChange: () => () => undefined, prompt };
}

describe('US-IS-02 hint to install the app (design I4-G)', () => {
  it('AK-1: lies on the start in a tab and explains the way through the menu', async () => {
    renderStart();

    const sheet = await openHint();
    expect(within(sheet).getByText(/Browsermenü ⋮/)).toBeInTheDocument();
    expect(within(sheet).queryByRole('button', { name: 'Installieren' })).not.toBeInTheDocument();
  });

  it('B1: in Brave advises Chrome and that the data come along through a backup', async () => {
    renderStart({ platform: { ...TAB, browser: 'Brave' } });

    const sheet = await openHint();
    expect(within(sheet).getByText('Am sichersten mit Chrome installiert')).toBeInTheDocument();
    expect(within(sheet).getByText(/Daten kommen mit/)).toBeInTheDocument();
  });

  it('AK-1: opens the install dialog of the browser where it offers one', async () => {
    const prompt = vi.fn(() => Promise.resolve('accepted' as const));
    const { db } = renderStart({ installPrompt: offeredPrompt('accepted', prompt) });

    const sheet = await openHint();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Installieren' }));

    expect(prompt).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'App installieren' })).not.toBeInTheDocument();
    });
    const state = await db.meta.get('state');
    expect(state?.key === 'state' && state.value.installHintDismissedAt).toBeTruthy();
  });

  it('keeps the hint when the dialog of the browser was dismissed', async () => {
    renderStart({ installPrompt: offeredPrompt('dismissed') });

    const sheet = await openHint();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Installieren' }));

    expect(await screen.findByRole('button', { name: 'App installieren' })).toBeInTheDocument();
  });

  it('AK-3: "Nicht mehr zeigen" puts it away for good', async () => {
    const { db } = renderStart();

    const sheet = await openHint();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Nicht mehr zeigen' }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'App installieren' })).not.toBeInTheDocument();
    });
    const state = await db.meta.get('state');
    expect(state?.key === 'state' && state.value.installHintDismissedAt).toBeTruthy();
  });

  it('AK-2: never in the installed app', async () => {
    renderStart({ platform: { ...TAB, isInstalled: true } });

    expect(await screen.findByRole('link', { name: /Personen/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'App installieren' })).not.toBeInTheDocument();
  });
});

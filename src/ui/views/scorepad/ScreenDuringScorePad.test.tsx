import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ScreenKeeper } from '@/app/ports';
import { toGameId, toPersonId } from '@/core/model';
import { createScorePad, DEFAULT_SCORE_PAD_SETTINGS } from '@/core/scorepad';
import type { BoardBrainDb } from '@/infra/db/database';
import { aGroup } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { useScreenDuringScorePad } from './useScreenDuringScorePad';

function Frame(): null {
  useScreenDuringScorePad();
  return null;
}

// Counts who wants the screen on.
class CountingKeeper implements ScreenKeeper {
  readonly isSupported = true;
  holders = 0;
  readonly keepOn = (): (() => void) => {
    this.holders++;
    return () => {
      this.holders--;
    };
  };
  readonly isRefused = (): boolean => false;
  readonly onChange = (): (() => void) => () => undefined;
}

async function startPad(db: BoardBrainDb): Promise<void> {
  await db.scorePad.put(
    createScorePad({
      gameId: toGameId('00000000-0000-4000-8000-0000000000b1'),
      groupId: aGroup().id,
      participants: [toPersonId('00000000-0000-4000-8000-0000000000a1')],
      startedAt: '2026-12-22T18:00:00.000Z',
      settings: DEFAULT_SCORE_PAD_SETTINGS,
    }),
  );
}

async function setSwitch(db: BoardBrainDb, isOn: boolean): Promise<void> {
  await db.meta.put({ key: 'settings', value: { keepsScreenOn: isOn } });
}

describe('US-NB-06 the screen during a score pad', () => {
  it('AK-2, AK-3: stays on only while the switch is on and a score pad runs', async () => {
    const screenKeeper = new CountingKeeper();
    const { db } = renderWithApp(<Frame />, { screenKeeper });

    await setSwitch(db, true);
    await startPad(db);
    await waitFor(() => {
      expect(screenKeeper.holders).toBe(1);
    });

    await setSwitch(db, false);
    await waitFor(() => {
      expect(screenKeeper.holders).toBe(0);
    });

    await setSwitch(db, true);
    await waitFor(() => {
      expect(screenKeeper.holders).toBe(1);
    });
    await db.scorePad.clear();
    await waitFor(() => {
      expect(screenKeeper.holders).toBe(0);
    });
  });

  it('AK-1, AK-3: off by default, and never without a score pad', async () => {
    const screenKeeper = new CountingKeeper();
    const { db } = renderWithApp(<Frame />, { screenKeeper });
    await startPad(db);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screenKeeper.holders).toBe(0);

    await db.scorePad.clear();
    await setSwitch(db, true);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screenKeeper.holders).toBe(0);
  });
});

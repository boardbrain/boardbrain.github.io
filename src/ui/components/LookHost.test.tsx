import { act, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LOOK_KEY } from '@/infra/platform/look';
import { renderWithApp } from '@tests/support/renderWithApp';
import { LookHost } from './LookHost';

const root = document.documentElement;
const ATTRIBUTES = ['data-theme', 'data-accent', 'data-pattern'];
const shown = (): readonly (string | null)[] => ATTRIBUTES.map((name) => root.getAttribute(name));

afterEach(() => {
  for (const name of ATTRIBUTES) {
    root.removeAttribute(name);
  }
  localStorage.clear();
});

describe('US-GB-01 the look of the whole app', () => {
  it('AK-1, AK-2, AK-3, AK-6: follows the stored settings and keeps the copy for the start', async () => {
    const { db } = renderWithApp(<LookHost />);
    await waitFor(() => {
      expect(shown()).toEqual(['wood', null, null]);
    });

    // Also a change from elsewhere, e.g. another window or an import.
    await act(async () => {
      await db.meta.put({
        key: 'settings',
        value: { theme: 'forest', accent: 'teal', showsPattern: true },
      });
    });
    await waitFor(() => {
      expect(shown()).toEqual(['forest', 'teal', '']);
    });
    expect(JSON.parse(localStorage.getItem(LOOK_KEY) ?? '')).toMatchObject({
      theme: 'forest',
      accent: 'teal',
      showsPattern: true,
    });
  });

  it('ends with the last of several quick changes', async () => {
    const { db } = renderWithApp(<LookHost />);
    await waitFor(() => {
      expect(shown()[0]).toBe('wood');
    });
    for (const theme of ['ocean', 'glass', 'ocean', 'forest']) {
      await act(async () => {
        await db.meta.put({ key: 'settings', value: { theme } });
      });
    }
    await waitFor(() => {
      expect(shown()[0]).toBe('forest');
    });
  });
});

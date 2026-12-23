import { act, render, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { fadePageOf, usePageFade } from './usePageFade';

function Frame(): React.JSX.Element {
  const { pathname, search } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  usePageFade(ref, fadePageOf(pathname, search));
  return (
    <div ref={ref} role="region" aria-label="Ansicht">
      <Outlet />
    </div>
  );
}

function openFrame(path: string): ReturnType<typeof createMemoryRouter> {
  const router = createMemoryRouter(
    [
      {
        element: <Frame />,
        children: ['/verwaltung', '/daten', '/partie'].map((address) => ({
          path: address,
          element: <h1>{address}</h1>,
        })),
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

function opacity(): string {
  return screen.getByRole('region', { name: 'Ansicht' }).style.opacity;
}

describe('Design I6-D S1 a new page fades in briefly', () => {
  it('the first page after the start of the app is there at once', () => {
    openFrame('/verwaltung');

    expect(opacity()).toBe('');
  });

  it('a new page starts invisible and ends without a trace', async () => {
    const router = openFrame('/verwaltung');

    await act(() => router.navigate('/daten'));
    expect(Number(opacity())).toBeLessThan(1);

    await waitFor(() => {
      expect(opacity()).toBe('');
    });
  });

  it('the next page starts over, also while the last one still fades in', async () => {
    const router = openFrame('/verwaltung');

    await act(() => router.navigate('/daten'));
    await act(() => router.navigate('/verwaltung'));
    expect(Number(opacity())).toBeLessThan(1);

    await waitFor(() => {
      expect(opacity()).toBe('');
    });
  });

  it('another tab of the same page appears without it', async () => {
    const router = openFrame('/daten');

    await act(() => router.navigate('/daten?reiter=sicherung', { replace: true }));
    expect(opacity()).toBe('');
  });

  it('the steps of an import are pages, the steps of a running match are one', () => {
    expect(fadePageOf('/daten', '?reiter=import&schritt=tische')).not.toBe(
      fadePageOf('/daten', '?reiter=import&schritt=spiele'),
    );
    expect(fadePageOf('/daten', '?reiter=import')).toBe(fadePageOf('/daten', ''));
    expect(fadePageOf('/partie', '?schritt=2')).toBe(fadePageOf('/partie', ''));
  });
});

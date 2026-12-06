import { aPerson } from '@tests/support/masterDataFakes';
import { renderWithApp } from '@tests/support/renderWithApp';
import { aBuild, FakeChannel } from '@tests/support/updateFakes';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StartView } from './StartView';

const DATA = 'Warum ein Backup?';
const UPDATE = 'Neue Version';

function offering(): FakeChannel {
  return new FakeChannel({ active: aBuild('a'), latest: aBuild('b'), rollback: null });
}

function noUpdate(): FakeChannel {
  return new FakeChannel({ active: aBuild('a'), latest: aBuild('a'), rollback: null });
}

// The front hint is a button; the one behind is hidden from screen readers and cannot be used.
function isShown(name: string): boolean {
  return screen.queryByRole('button', { name }) !== null;
}

function frontHint(name: string): Promise<HTMLElement> {
  return screen.findByRole('button', { name });
}

describe('K-37 the hints on the start lie over the logo as a stack', () => {
  it('S5: the logo stays in place under a hint', async () => {
    const { db } = renderWithApp(<StartView />);
    await db.persons.add(aPerson());

    expect(await frontHint(DATA)).toBeInTheDocument();
    expect(screen.getByText('BoardBrain')).toBeInTheDocument();
  });

  it('K1: a single hint has no counter', async () => {
    const { db } = renderWithApp(<StartView />);
    await db.persons.add(aPerson());

    await frontHint(DATA);
    expect(screen.queryByRole('button', { name: /Nächster Hinweis/ })).toBeNull();
  });

  it('K1: the next hint lies behind, to be seen but not to be used', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.persons.add(aPerson());
    await frontHint(DATA);

    expect(await screen.findByText(UPDATE)).toBeInTheDocument();
    expect(isShown(UPDATE)).toBe(false);
  });

  it('R2, K1: the data hint lies before the update, "1/2" shows the next', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.persons.add(aPerson());

    const counter = await screen.findByRole('button', { name: 'Nächster Hinweis, 1 von 2' });
    expect(counter).toHaveTextContent('1/2');
    expect(isShown(DATA)).toBe(true);
    expect(isShown(UPDATE)).toBe(false);

    fireEvent.click(counter);

    expect(await frontHint(UPDATE)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nächster Hinweis, 2 von 2' })).toHaveTextContent(
      '2/2',
    );
    // The hint that goes slides aside first.
    await waitFor(() => {
      expect(isShown(DATA)).toBe(false);
    });
  });

  it('R3: an update that comes while the start is open lies in front once; the data hint stays behind', async () => {
    const channel = noUpdate();
    const { db } = renderWithApp(<StartView />, { updateChannel: channel });
    await db.persons.add(aPerson());
    await frontHint(DATA);

    channel.reported = { active: aBuild('a'), latest: aBuild('b'), rollback: null };
    channel.announce();

    expect(await frontHint(UPDATE)).toBeInTheDocument();
    const counter = screen.getByRole('button', { name: 'Nächster Hinweis, 1 von 2' });
    fireEvent.click(counter);
    expect(await frontHint(DATA)).toBeInTheDocument();
  });

  it('R3: once read, the data hint goes; the update stays alone', async () => {
    const { db, backups } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.persons.add(aPerson());
    await screen.findByRole('button', { name: 'Nächster Hinweis, 1 von 2' });

    await backups.dismissDataLossNotice();

    expect(await frontHint(UPDATE)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /Nächster Hinweis/ })).toBeNull();
    });
  });

  it('W1: swiping the front hint sideways shows the next; a short move keeps it', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.persons.add(aPerson());
    const hint = await frontHint(DATA);

    fireEvent.pointerDown(hint, { pointerId: 1, clientX: 100, clientY: 20 });
    fireEvent.pointerUp(hint, { pointerId: 1, clientX: 130, clientY: 20 });
    expect(isShown(DATA)).toBe(true);

    fireEvent.pointerDown(hint, { pointerId: 2, clientX: 100, clientY: 20 });
    fireEvent.pointerMove(hint, { pointerId: 2, clientX: 200, clientY: 20 });
    fireEvent.pointerUp(hint, { pointerId: 2, clientX: 200, clientY: 20 });

    expect(await frontHint(UPDATE)).toBeInTheDocument();
  });

  it('W1: a swipe may start on a button of the hint and does not press it', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.persons.add(aPerson());
    const read = await screen.findByRole('button', { name: 'Warum ein Backup?' });

    fireEvent.pointerDown(read, { pointerId: 1, clientX: 100, clientY: 20 });
    fireEvent.pointerMove(read, { pointerId: 1, clientX: 250, clientY: 20 });
    fireEvent.pointerUp(read, { pointerId: 1, clientX: 250, clientY: 20 });
    fireEvent.click(read);

    expect(await frontHint(UPDATE)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('W1: a tap on a button of the hint stays its click', async () => {
    const { db } = renderWithApp(<StartView />, { updateChannel: offering() });
    await db.persons.add(aPerson());
    const read = await screen.findByRole('button', { name: 'Warum ein Backup?' });

    fireEvent.pointerDown(read, { pointerId: 1, clientX: 100, clientY: 20 });
    fireEvent.pointerUp(read, { pointerId: 1, clientX: 102, clientY: 20 });
    fireEvent.click(read);

    expect(await screen.findByRole('dialog', { name: /^Deine Daten/ })).toBeInTheDocument();
  });
});

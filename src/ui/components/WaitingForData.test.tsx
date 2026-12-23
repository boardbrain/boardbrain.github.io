import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BoardBrainDb } from '@/infra/db/database';
import { usePersons } from '@/infra/db/readHooks';
import { isWaitingForData } from '@/infra/db/useRead';

type PersonCountProps = { db: BoardBrainDb };

function PersonCount({ db }: PersonCountProps): React.JSX.Element {
  const persons = usePersons(db);
  return <p>{persons === undefined ? 'loading' : `${String(persons.length)} persons`}</p>;
}

describe('design I6-D S1: whether a view still waits for its data', () => {
  const db = new BoardBrainDb();

  afterEach(async () => {
    await db.delete();
  });

  it('is so from its first moment until its data are on the screen', async () => {
    expect(isWaitingForData()).toBe(false);

    const { unmount } = render(<PersonCount db={db} />);
    expect(screen.getByText('loading')).toBeInTheDocument();
    expect(isWaitingForData()).toBe(true);

    expect(await screen.findByText('0 persons')).toBeInTheDocument();
    expect(isWaitingForData()).toBe(false);
    unmount();
    expect(isWaitingForData()).toBe(false);
  });

  it('ends with a view that goes before its data have come', () => {
    const { unmount } = render(<PersonCount db={db} />);
    expect(isWaitingForData()).toBe(true);

    unmount();

    expect(isWaitingForData()).toBe(false);
  });
});

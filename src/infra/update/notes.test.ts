import { describe, expect, it, vi } from 'vitest';
import { createUpdateNotes, type NoteStorage } from './notes';

function memory(): NoteStorage & { readonly values: Map<string, string> } {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
}

describe('design I4-D N1 the note survives the reload of the window', () => {
  it('gives the note back once', () => {
    const storage = memory();
    const notes = createUpdateNotes(() => storage);

    const note = { kind: 'updated', version: '0.6.0', from: '0.5.0' } as const;
    notes.leave(note);

    expect(createUpdateNotes(() => storage).take()).toEqual(note);
    expect(notes.take()).toBeNull();
  });

  it('US-UP-03: reads the note of 0.5.0 or older, which does not name the version before', () => {
    const storage = memory();
    storage.setItem(
      'boardbrain-update-note',
      JSON.stringify({ kind: 'updated', version: '0.6.0' }),
    );
    expect(createUpdateNotes(() => storage).take()).toEqual({ kind: 'updated', version: '0.6.0' });
  });

  it('ignores a note that does not fit', () => {
    const storage = memory();
    storage.setItem('boardbrain-update-note', JSON.stringify({ kind: 'other', version: 1 }));
    expect(createUpdateNotes(() => storage).take()).toBeNull();
    storage.setItem('boardbrain-update-note', '{');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(createUpdateNotes(() => storage).take()).toBeNull();
    warn.mockRestore();
  });

  it('goes on without the storage of the tab', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const notes = createUpdateNotes(() => {
      throw new Error('blocked');
    });

    notes.leave({ kind: 'back', version: '0.3.1' });

    expect(notes.take()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});

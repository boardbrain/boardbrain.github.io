import * as v from 'valibot';
import type { UpdateNote, UpdateNotes } from '@/app/ports';

const NOTE_KEY = 'boardbrain-update-note';

const NOTE = v.object({
  kind: v.picklist(['updated', 'back']),
  version: v.string(),
  from: v.optional(v.string()),
});

/** The storage of the browser tab as far as the notes need it; passed in for tests. */
export type NoteStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * Keeps the note of design I4-D N1 across the reload in the storage of the browser tab: it
 * belongs to this window only and goes with it. Without the storage there is no note, the update
 * itself goes on.
 */
export function createUpdateNotes(
  storage: () => NoteStorage = () => window.sessionStorage,
): UpdateNotes {
  return {
    leave(note) {
      try {
        storage().setItem(NOTE_KEY, JSON.stringify(note));
      } catch (error: unknown) {
        console.warn('Keeping the note of the update failed', error);
      }
    },

    take(): UpdateNote | null {
      try {
        const text = storage().getItem(NOTE_KEY);
        if (text === null) {
          return null;
        }
        storage().removeItem(NOTE_KEY);
        const parsed = v.safeParse(NOTE, JSON.parse(text));
        return parsed.success ? parsed.output : null;
      } catch (error: unknown) {
        console.warn('Reading the note of the update failed', error);
        return null;
      }
    },
  };
}

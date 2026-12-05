import type {
  StoredBuild,
  UpdateChannel,
  UpdateNote,
  UpdateNotes,
  UpdateStatus,
} from '@/app/ports';

/** A stored build named `name`, with schema version 3. */
export function aBuild(name: string, fields: Partial<StoredBuild> = {}): StoredBuild {
  return {
    cache: `boardbrain-build-${name}`,
    buildId: `id-${name}`,
    version: `0.4.${name}`,
    commit: name,
    builtAt: '2026-12-05T12:00:00.000Z',
    dbVersion: 3,
    ...fields,
  };
}

/** A service worker as the app sees it; records what the app asked for. */
export class FakeChannel implements UpdateChannel {
  reported: UpdateStatus | null;
  doesAgree = true;
  readonly calls: string[] = [];
  readonly listeners = new Set<() => void>();

  constructor(reported: UpdateStatus | null = null) {
    this.reported = reported;
  }

  status(): Promise<UpdateStatus | null> {
    return Promise.resolve(this.reported);
  }
  check(): Promise<void> {
    this.calls.push('check');
    return Promise.resolve();
  }
  switchTo(cache: string): Promise<boolean> {
    this.calls.push(`switch ${cache}`);
    return Promise.resolve(this.doesAgree);
  }
  confirm(buildId: string): Promise<boolean> {
    this.calls.push(`confirm ${buildId}`);
    return Promise.resolve(true);
  }
  rollback(): Promise<boolean> {
    this.calls.push('rollback');
    return Promise.resolve(this.doesAgree);
  }
  reload(): void {
    this.calls.push('reload');
  }
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  /** As if a new build was installed or another window switched. */
  announce(): void {
    this.listeners.forEach((listener) => {
      listener();
    });
  }
}

/** The storage of the tab across the reload. */
export class FakeNotes implements UpdateNotes {
  left: UpdateNote | null = null;
  leave(note: UpdateNote): void {
    this.left = note;
  }
  take(): UpdateNote | null {
    const note = this.left;
    this.left = null;
    return note;
  }
}

import type { DataOnlyFile } from '@/core/exchange';
import type { IsoTimestamp } from '@/core/model';

/**
 * Occasions of a snapshot (Specification 3.10, Architecture 9.1, 9.2).
 */
export const SNAPSHOT_REASONS = [
  'before-import',
  'before-restore',
  'before-delete',
  'before-edit',
  'before-update',
  'daily',
  'manual',
] as const;

/**
 * Occasion of a snapshot, shown in the list of snapshots (US-DS-02 AK-1).
 */
export type SnapshotReason = (typeof SNAPSHOT_REASONS)[number];

/**
 * A stored state of all user data (US-DS-01, Architecture 9.1, ADR-013).
 */
export type Snapshot = {
  /** UUID version 4 (NFA-DH-05). */
  readonly id: string;
  readonly createdAt: IsoTimestamp;
  readonly reason: SnapshotReason;
  /** E.g. the file name of an import. */
  readonly label?: string;
  /**
   * Snapshot ids of the imports in effect at this moment (US-EI-06 AK-5, E-86); a restore takes
   * them over. Missing in snapshots taken before the history of imports existed (I4-F): none.
   */
  readonly effectiveImports?: readonly string[];
  /** Size of the content as JSON in UTF-8, for the list of snapshots. */
  readonly sizeBytes: number;
  /**
   * An export file with the scope `snapshot` in the format version of its time; a later app
   * reads it with `readExportFile` from `core/exchange` (Architecture 8.2).
   */
  readonly payload: unknown;
};

/**
 * What the retention of snapshots needs to know: when and why, not the content.
 */
export type SnapshotKey = Pick<Snapshot, 'id' | 'createdAt' | 'reason'>;

/**
 * Fields a snapshot is created from.
 */
export type NewSnapshotFields = {
  readonly id: string;
  readonly createdAt: IsoTimestamp;
  readonly reason: SnapshotReason;
  readonly label?: string;
  readonly effectiveImports?: readonly string[];
  /** Built with `buildSnapshotContent` from `core/exchange`. */
  readonly content: DataOnlyFile;
};

// Bytes of the text in UTF-8, without the browser's TextEncoder (core has no browser APIs).
function utf8Length(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) {
      bytes += 1;
    } else if (code < 0x800) {
      bytes += 2;
    } else if (code < 0x10000) {
      bytes += 3;
    } else {
      bytes += 4;
    }
  }
  return bytes;
}

/**
 * Creates a snapshot (US-DS-01 AK-1). The content is stored as plain JSON data, exactly as an
 * export file would hold it, so restoring it reads the same as importing a file.
 */
export function createSnapshot(fields: NewSnapshotFields): Snapshot {
  const json = JSON.stringify(fields.content);
  const payload: unknown = JSON.parse(json);
  return {
    id: fields.id,
    createdAt: fields.createdAt,
    reason: fields.reason,
    ...(fields.label === undefined ? {} : { label: fields.label }),
    ...(fields.effectiveImports === undefined ? {} : { effectiveImports: fields.effectiveImports }),
    sizeBytes: utf8Length(json),
    payload,
  };
}

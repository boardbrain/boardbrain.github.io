import { BUILT_IN_GAME_IDS, sampleUserData } from '@tests/support/exchangeFakes';
import { describe, expect, it } from 'vitest';
import { buildSnapshotContent, readExportFile } from '@/core/exchange';
import { aPerson } from '@tests/support/masterDataFakes';
import { createSnapshot } from './index';

const CONTEXT = { appVersion: '0.4.0', exportedAt: '2026-12-03T20:15:00.000Z' };

describe('US-DS-01 AK-1 creating a snapshot (Architecture 9.1)', () => {
  it('holds date, time, occasion and the content as an export file', () => {
    const content = buildSnapshotContent(sampleUserData(), CONTEXT);
    const snapshot = createSnapshot({
      id: '00000000-0000-4000-8000-000000000e01',
      createdAt: CONTEXT.exportedAt,
      reason: 'before-delete',
      effectiveImports: [],
      content,
    });

    expect(snapshot).toEqual({
      id: '00000000-0000-4000-8000-000000000e01',
      createdAt: CONTEXT.exportedAt,
      reason: 'before-delete',
      effectiveImports: [],
      sizeBytes: JSON.stringify(content).length,
      payload: content,
    });
    expect(readExportFile(snapshot.payload, { builtInGameIds: BUILT_IN_GAME_IDS })).toEqual({
      ok: true,
      value: content,
    });
  });

  it('keeps a label, e.g. the file name of an import', () => {
    const snapshot = createSnapshot({
      id: 's1',
      createdAt: CONTEXT.exportedAt,
      reason: 'before-import',
      label: 'boardbrain_2026-12-03_vollsicherung.json',
      effectiveImports: [],
      content: buildSnapshotContent(sampleUserData(), CONTEXT),
    });

    expect(snapshot.label).toBe('boardbrain_2026-12-03_vollsicherung.json');
  });

  it('E-86: keeps the imports in effect at its moment', () => {
    const snapshot = createSnapshot({
      id: 's1',
      createdAt: CONTEXT.exportedAt,
      reason: 'manual',
      effectiveImports: ['i1', 'i2'],
      content: buildSnapshotContent(sampleUserData(), CONTEXT),
    });

    expect(snapshot.effectiveImports).toEqual(['i1', 'i2']);
  });

  it('counts the size in bytes of UTF-8', () => {
    const empty = { persons: [], groups: [], games: [], matches: [] };
    const size = (name: string): number =>
      createSnapshot({
        id: 's1',
        createdAt: CONTEXT.exportedAt,
        reason: 'manual',
        effectiveImports: [],
        content: buildSnapshotContent({ ...empty, persons: [aPerson({ name })] }, CONTEXT),
      }).sizeBytes;

    expect(size('Zoë') - size('Zoe')).toBe(1);
    expect(size('Zo€') - size('Zoe')).toBe(2);
    expect(size('Zo🎲') - size('Zoe')).toBe(3);
  });

  it('stores plain JSON data, no objects of the caller', () => {
    const content = buildSnapshotContent(sampleUserData(), CONTEXT);

    expect(
      createSnapshot({
        id: 's1',
        createdAt: CONTEXT.exportedAt,
        reason: 'manual',
        effectiveImports: [],
        content,
      }).payload,
    ).not.toBe(content);
  });
});

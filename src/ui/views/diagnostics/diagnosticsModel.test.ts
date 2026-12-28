import { describe, expect, it } from 'vitest';
import type { DiceTestResult } from '@/core/random';
import type { DataSummary } from '@/infra/db/readHooks';
import { SETTING_NAMES, type AppSettings } from '@/core/settings';
import type { Diagnostics } from '@/infra/platform/diagnostics';
import {
  diagnosticsGroups,
  diagnosticsReport,
  diceTestBrief,
  type DiagnosticsGroup,
  type DiagnosticsInput,
} from './diagnosticsModel';

const DIAGNOSTICS: Diagnostics = {
  secureContext: true,
  randomValues: true,
  randomUuid: true,
  indexedDb: true,
  serviceWorkerApi: true,
  storageApi: true,
  persisted: true,
  storage: { usage: 1000, quota: 2000 },
  installed: false,
  offlineReady: true,
  device: {
    browser: undefined,
    system: 'iPadOS 26',
    userAgent: 'Mozilla/5.0 (iPad)',
    language: 'de-DE',
    viewport: { width: 820, height: 1180 },
    pixelRatio: 2,
    orientation: 'portrait',
    safeArea: undefined,
    rootFontSize: undefined,
    reducedMotion: false,
    touch: true,
  },
};

const DATA: DataSummary = {
  schemaVersion: 5,
  persons: { total: 1, archived: 0 },
  groups: { total: 0, archived: 0 },
  customGames: { total: 0, archived: 0 },
  matches: 1,
  session: { status: 'none' },
  scorePad: { status: 'none' },
  snapshots: { count: 0 },
};

function inputWith(change: Partial<DiagnosticsInput> = {}): DiagnosticsInput {
  return {
    diagnostics: DIAGNOSTICS,
    build: { version: '0.5.0', commit: '', builtAt: '', isDevelopment: true },
    data: DATA,
    errors: [],
    builds: null,
    settings: undefined,
    ...change,
  };
}

function groupOf(input: DiagnosticsInput, id: DiagnosticsGroup['id']): DiagnosticsGroup {
  const group = diagnosticsGroups(input).find((candidate) => candidate.id === id);
  if (group === undefined) {
    throw new Error(`No group ${id}`);
  }
  return group;
}

function aDiceTest(isInconspicuous: boolean): DiceTestResult {
  return { counts: [1, 1, 1, 1, 1, 1], rolls: 6, chiSquare: 0, isInconspicuous };
}

describe('K-46 groups of the diagnostics', () => {
  it('orders app, storage, data, device and requirements', () => {
    expect(diagnosticsGroups(inputWith()).map((group) => group.id)).toEqual([
      'app',
      'storage',
      'data',
      'device',
      'checks',
    ]);
  });

  it('names the version and where the app runs in the head of the app', () => {
    expect(groupOf(inputWith(), 'app').brief).toBe('0.5.0 · im Browser');
  });

  it('counts one person and one result in the singular', () => {
    expect(groupOf(inputWith(), 'data').brief).toBe('1 Person · 1 Ergebnis');
  });

  it('names the used storage in the head of storage and backup', () => {
    expect(groupOf(inputWith(), 'storage').brief).toBe('1 KB belegt');
  });

  it('names an unknown storage in its head', () => {
    const diagnostics = { ...DIAGNOSTICS, storage: undefined };

    expect(groupOf(inputWith({ diagnostics }), 'storage').brief).toBe('unbekannt');
  });

  it('shows only the storage and the export format while the data are loading', () => {
    const input = inputWith({ data: undefined });

    expect(groupOf(input, 'data').brief).toBe('–');
    expect(groupOf(input, 'data').blocks).toEqual([]);
    expect(groupOf(input, 'storage').blocks.map((block) => block.rows.length)).toEqual([2]);
    const formats = groupOf(input, 'app').blocks.find((block) => block.title === 'Datenformate');
    expect(formats?.rows.map((row) => row.label)).toEqual(['Exportformat']);
  });

  it('I6-B V3, I6-C: names every setting in the order of the page, once they are loaded', () => {
    const settings = {
      theme: 'wood',
      accent: null,
      hasGlass: false,
      hidesCatan: true,
      keepsScreenOn: false,
      friendlyStatistics: false,
    } as const;
    const linesOf = (changes: Partial<AppSettings>): readonly string[] =>
      groupOf(inputWith({ settings: { ...settings, ...changes } }), 'app')
        .blocks.find((candidate) => candidate.title === 'Einstellungen')
        ?.rows.map((line) => `${line.label}: ${line.value}`) ?? [];

    expect(linesOf({})).toEqual([
      'Ich hasse Catan!: an',
      'Bildschirm beim Notizblock: aus',
      'Freundliche Statistik: aus',
      'Design: Holz',
      'Akzentfarbe: Bernstein · Standard',
    ]);
    // US-GB-01 AK-6: "Glas" is named only once it was found.
    const all = linesOf({
      theme: 'felt',
      accent: 'sage-gold',
      hasGlass: true,
      keepsScreenOn: true,
      friendlyStatistics: true,
    });
    expect(all).toEqual([
      'Ich hasse Catan!: an',
      'Bildschirm beim Notizblock: an',
      'Freundliche Statistik: an',
      'Design: Filz',
      'Akzentfarbe: Salbei und Gold',
      '„Glas“: gefunden',
    ]);
    // A new setting needs its line here too.
    expect(all).toHaveLength(SETTING_NAMES.length);
    expect(
      groupOf(inputWith(), 'app').blocks.some((candidate) => candidate.title === 'Einstellungen'),
    ).toBe(false);
  });

  it('names an unknown browser in the head of the device', () => {
    expect(groupOf(inputWith(), 'device').brief).toBe('unbekannt · iPadOS 26');
  });

  it('opens the requirements with several missing and names their number', () => {
    const checks = groupOf(
      inputWith({ diagnostics: { ...DIAGNOSTICS, indexedDb: false, randomUuid: false } }),
      'checks',
    );

    expect(checks.brief).toBe('2 fehlen');
    expect(checks.briefTone).toBe('error');
    expect(checks.isOpenAtStart).toBe(true);
  });

  it('keeps the requirements closed when all are there', () => {
    const checks = groupOf(inputWith(), 'checks');

    expect(checks.brief).toBe('alle 6 vorhanden');
    expect(checks.briefTone).toBe('ok');
    expect(checks.isOpenAtStart).toBe(false);
  });
});

describe('K-46 head of the dice test', () => {
  it('names the test before it ran', () => {
    expect(diceTestBrief(undefined)).toEqual({ text: 'Würfeltest', tone: 'plain' });
  });

  it('names the verdict after a test', () => {
    expect(diceTestBrief(aDiceTest(true))).toEqual({
      text: 'Würfeltest · unauffällig',
      tone: 'ok',
    });
    expect(diceTestBrief(aDiceTest(false))).toEqual({
      text: 'Würfeltest · auffällig',
      tone: 'error',
    });
  });
});

describe('K-46 report', () => {
  it('names the subheadings of a group and the dice test under the tools', () => {
    const report = diagnosticsReport({
      ...inputWith(),
      diceTest: aDiceTest(true),
      createdAt: '2026-12-15T20:00:00.000Z',
    });

    expect(report).toContain('\nDaten\n– Inhalt\nPersonen: 1\n');
    expect(report).toContain(
      '\nSpeicher und Backup\nSpeicher belegt: 1 KB von 2 KB\nSpeicher geschützt: ja\n– Backup\n',
    );
    expect(report).toContain('– Datenformate\nDatenbank: Version');
    expect(report).toContain('\nWerkzeuge\nWürfeltest: 6 Würfe');
    expect(report).toContain('Schriftgröße: unbekannt');
  });
});

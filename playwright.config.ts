import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Architecture 14.5: end-to-end tests run against `npm run preview`. Locally over HTTPS with the
// mkcert certificate; Playwright's WebKit does not trust the Windows certificate store, so
// certificate errors are ignored (the page stays a secure context). GitHub has no certificate;
// there http://localhost counts as a secure context.
const certDir = path.join(homedir(), '.boardbrain-certs');
const hasCertificate =
  existsSync(path.join(certDir, 'cert.pem')) && existsSync(path.join(certDir, 'key.pem'));
const baseURL = `${hasCertificate ? 'https' : 'http'}://localhost:4173`;
const isCi = Boolean(process.env.CI);

// NFA-PL-04: phones in portrait, tablets in portrait and landscape, in Chromium and WebKit. Phones
// in landscape only show a hint to turn the phone (navigation.spec.ts).
const DEVICES = {
  'chromium-phone': 'Galaxy S24',
  'chromium-tablet': 'Galaxy Tab S9',
  'chromium-tablet-landscape': 'Galaxy Tab S9 landscape',
  'webkit-phone': 'iPhone 17',
  'webkit-tablet': 'iPad (gen 11)',
  'webkit-tablet-landscape': 'iPad (gen 11) landscape',
} as const;

const UPDATE_TESTS = 'update/**/*.spec.ts';

// K-50: locally at most three WebKit browsers at once, one per WebKit device, and the fourth
// worker runs Chromium meanwhile. Under load WebKit under Windows now and then misses a wake-up:
// it draws nothing until the next message from Playwright arrives, an action waiting for a frame
// hangs until the test times out (17.12.2026: 27 s without a frame; three hangs in December with
// four WebKit browsers). WebKit comes first in the queue so that it starts on three workers.
// A run of a single WebKit device runs one test at a time. Not on GitHub, where WebKit is on Linux.
const isLocalWebKit = (name: string): boolean => !isCi && name.startsWith('webkit');
const deviceOrder = Object.entries(DEVICES).sort(
  ([a], [b]) => Number(isLocalWebKit(b)) - Number(isLocalWebKit(a)),
);

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.ts',
  // Development Guidelines 8.2: a forgotten .only fails the run on GitHub.
  forbidOnly: isCi,
  retries: 0,
  fullyParallel: true,
  // On GitHub two runs at once: a browser keeps more than one of the four cores busy. With four, a
  // run was no shorter, but every test took twice as long; on a slow runner the longest needed 93 %
  // of its 30 s instead of 48 % (24.12.2026, Architecture 14.5). Locally four: WebKit on Windows
  // draws without a graphics card, and with six parallel browsers a page now and then froze during
  // the long match tests (1 in 96, 03.11.2026). Since K-6 six had been stable for three full runs
  // (11.11.2026), but on 12.11.2026 a page froze again with six (I2-E).
  workers: isCi ? 2 : 4,
  // K-48: locally a frozen browser could keep a full run waiting for good (16.12.2026: the last
  // WebKit test for 44 minutes, beyond every timeout). After 45 minutes, about twice a normal
  // run, it stops and reports what was still running. On GitHub the job has its own limit.
  ...(!isCi && { globalTimeout: 45 * 60_000 }),
  reporter: isCi ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    ignoreHTTPSErrors: hasCertificate,
    trace: 'retain-on-failure',
    // The preview build registers the service worker; tests stay independent of its cache. Only
    // the offline test allows it (install.spec.ts).
    serviceWorkers: 'block',
  },
  projects: [
    ...deviceOrder.map(([name, device]) => ({
      name,
      use: { ...devices[device] },
      testIgnore: UPDATE_TESTS,
      ...(isLocalWebKit(name) && { workers: 1 }),
      // K-30: Playwright's WebKit on Linux now and then draws nothing for a few seconds, also with
      // little load and in older versions (measured in the image of GitHub on 02.12.2026: up to
      // 5.7 s; Chromium never). An expectation waits 10 s there instead of 5, so such a pause only
      // slows a test down.
      ...(name.startsWith('webkit') && { expect: { timeout: 10_000 } }),
    })),
    // Architecture 11.6: the update with real builds on a server of its own. The builds are made
    // first, by a project of their own; each test opens its own browser with the service worker.
    { name: 'update-builds', testMatch: 'update/builds.setup.ts' },
    ...(['chromium', 'webkit'] as const).map((browserName) => ({
      name: `${browserName}-update`,
      testMatch: UPDATE_TESTS,
      dependencies: ['update-builds'],
      use: { browserName, serviceWorkers: 'allow' as const },
      expect: { timeout: 10_000 },
    })),
  ],
  webServer: {
    // On GitHub the e2e job builds beforehand; locally the current state is always built.
    command: isCi ? 'npm run preview' : 'npm run build && npm run preview',
    url: baseURL,
    ignoreHTTPSErrors: true,
    reuseExistingServer: !isCi,
    timeout: 120_000,
  },
});

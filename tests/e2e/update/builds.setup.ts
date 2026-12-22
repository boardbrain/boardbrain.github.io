import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test as setup } from '@playwright/test';
import { BUILDS, type BuildName } from './harness';

// Builds the test versions for the end-to-end tests of the update (Architecture 11.6) one after
// the other, so each has its own moment and thus its own identifier. Runs as a project of its own
// before the projects chromium-update and webkit-update (playwright.config.ts).

const VITE = path.resolve(import.meta.dirname, '../../../node_modules/vite/bin/vite.js');

// `a` has an older version number, the others share the one of the app: a to b is an update to a new
// version, b to c only another build of the same one (US-UP-03).
const OLDER_VERSION = '0.4.9';

const VARIANTS: readonly (readonly [BuildName, string, string?])[] = [
  ['a', '', OLDER_VERSION],
  ['b', ''],
  ['c', ''],
  ['upgrading', 'upgrade'],
  ['failing', 'failing-upgrade'],
];

setup('build the test versions of the update', () => {
  setup.setTimeout(300_000);
  for (const [name, schema, version] of VARIANTS) {
    execFileSync(process.execPath, [VITE, 'build', '--outDir', BUILDS[name], '--emptyOutDir'], {
      env: {
        ...process.env,
        BOARDBRAIN_TEST_SCHEMA: schema,
        ...(version !== undefined && { BOARDBRAIN_TEST_VERSION: version }),
      },
      stdio: 'ignore',
    });
  }
});

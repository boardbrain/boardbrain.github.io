// R8 (ADR-035): the version of a release is exactly one step above the last release tag, e.g.
// 0.3.1 → 0.3.2, 0.4.0 or 1.0.0. The app never compares version numbers, but a typo such as 4.0.0
// would stay in every later release. Runs on pull requests into main (ci.yml, guard-main); exits
// with 1 otherwise. Without packages.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

/** [major, minor, patch] of `1.2.3`, or `null` for anything else. */
function parse(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match === null ? null : match.slice(1).map(Number);
}

const byVersion = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const text = (version) => version.join('.');

const { version } = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const next = parse(version);
const released = execFileSync('git', ['tag', '--list', 'v*'], { cwd: ROOT, encoding: 'utf8' })
  .split('\n')
  .map((tag) => parse(tag.trim().replace(/^v/, '')))
  .filter((tag) => tag !== null)
  .sort(byVersion);
const last = released.at(-1);

if (next === null) {
  console.error(`::error::package.json has no version of the form 1.2.3: ${version}`);
  process.exit(1);
}
if (last === undefined) {
  process.stdout.write(`No release tag yet; ${version} is the first release.\n`);
  process.exit(0);
}
const [major, minor, patch] = last;
const steps = [
  [major, minor, patch + 1],
  [major, minor + 1, 0],
  [major + 1, 0, 0],
];
if (!steps.some((step) => byVersion(step, next) === 0)) {
  console.error(
    `::error::Version ${version} is not one step above the last release ${text(last)}: allowed are ${steps.map(text).join(', ')}.`,
  );
  process.exit(1);
}
process.stdout.write(`Version ${version} follows release ${text(last)}.\n`);

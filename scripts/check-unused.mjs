// Finds leftovers nobody uses any more (K-25, Development Guidelines 3.8 and 13): texts in
// src/i18n/de.ts, custom properties in CSS, classes in CSS modules and exports of production
// code that only tests or nothing use. Exits with 1 if it finds any. Without packages: Node
// strips the types of de.ts itself.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { de } from '../src/i18n/de.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'src');

/**
 * Exports that stay although production code does not use them yet, with the reason.
 * Keep this list short; an entry needs a requirement or ADR that uses it later.
 */
const KEEP_EXPORTS = new Map([
  ['isExportReminderDue', 'I4-G: banner of the export reminder on the start (US-EI-07)'],
  ['snoozeExportReminder', 'I4-G: "Später" at the export reminder (US-EI-07 AK-2)'],
  ['NO_DECISIONS', 'I4-F: the import view starts without decisions (US-EI-05)'],
  ['SELECT_ALL', 'I4-F: "Alles importieren" in the import view (FA-EI-13)'],
]);

function filesIn(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesIn(file) : [file];
  });
}

const relative = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const read = (file) => readFileSync(file, 'utf8');
const isTest = (file) => /\.test\.tsx?$/.test(file);
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = (name, flags = '') => new RegExp(`(^|[^\\w$])${escape(name)}(?![\\w$])`, flags);

const sources = filesIn(SRC).filter(
  (file) => /\.(ts|tsx|css)$/.test(file) && !file.endsWith('.d.ts'),
);
const production = sources.filter((file) => !isTest(file));
const code = production.filter((file) => /\.tsx?$/.test(file));
const text = new Map(production.map((file) => [file, read(file)]));
// Build and generator scripts belong to production as well: the manifest takes its texts from
// de.ts, the icons and pictures their colours from tokens.css (ADR-030).
const tooling = [path.join(ROOT, 'vite.config.ts'), path.join(ROOT, 'index.html')]
  .concat(filesIn(path.join(ROOT, 'scripts')).filter((file) => /\.(mjs|svg)$/.test(file)))
  .filter((file) => !file.endsWith('check-unused.mjs'))
  .map(read)
  .join('\n');
const problems = [];

// Texts: a key is used if it appears as a string, or its area is built at runtime
// (`farben.${color}`), or the build reads it as `de.app.name`.
function textKeys(tree, prefix) {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : textKeys(value, `${prefix}${key}.`),
  );
}
const deFile = path.join(SRC, 'i18n', 'de.ts');
const textUsers = code
  .filter((file) => file !== deFile)
  .map((file) => text.get(file))
  .join('\n')
  .concat('\n', tooling);
const builtAreas = [...textUsers.matchAll(/`([a-zA-Z][\w.]*)\.\$\{/g)].map(
  (match) => `${match[1]}.`,
);
for (const key of textKeys(de, '')) {
  const quoted = [`'${key}'`, `"${key}"`, `\`${key}\``, `de.${key}`];
  const isUsed =
    quoted.some((form) => textUsers.includes(form)) ||
    builtAreas.some((area) => key.startsWith(area));
  if (!isUsed) problems.push(`text ${key} (src/i18n/de.ts)`);
}

// Custom properties: defined in CSS (`--name:` or `@property --name`), read with `var(--name`.
// A name built at runtime (`var(--color-group-${key})`) counts for every name with that beginning
// and end and a single word between, e.g. `--color-group-red` but not `--color-group-red-light`.
const everything = [...text.values()].join('\n').concat('\n', tooling);
const builtProperties = [...everything.matchAll(/(--[\w-]+-)\$\{[^}]*\}([\w-]*)/g)].map(
  ([, beginning, end]) => ({ beginning, end }),
);
const isBuilt = (property) =>
  builtProperties.some(
    ({ beginning, end }) =>
      property.startsWith(beginning) &&
      property.endsWith(end) &&
      /^[a-z0-9]+$/i.test(property.slice(beginning.length, property.length - end.length)),
  );
for (const file of production.filter((name) => name.endsWith('.css'))) {
  const css = text.get(file).replace(/\/\*[\s\S]*?\*\//g, '');
  const defined = new Set(
    [
      ...css.matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:/g),
      ...css.matchAll(/@property\s+(--[\w-]+)/g),
    ].map((match) => match[1]),
  );
  for (const property of defined) {
    const isRead =
      everything.includes(`var(${property})`) ||
      everything.includes(`var(${property},`) ||
      tooling.includes(`'${property}'`) ||
      isBuilt(property);
    if (!isRead) problems.push(`custom property ${property} (${relative(file)})`);
  }
}

// Classes of CSS modules: used if an importing file reads `styles.name` or `styles['name']`.
// An importer that reads `styles[expression]` counts as using every class of the module.
function importsOf(file) {
  const imports = [];
  for (const match of text.get(file).matchAll(/import (\w+) from '([^']+\.module\.css)'/g)) {
    const target = match[2].startsWith('@/')
      ? path.join(SRC, match[2].slice(2))
      : path.resolve(path.dirname(file), match[2]);
    imports.push({ name: match[1], target });
  }
  return imports;
}
const importers = code.flatMap((file) =>
  importsOf(file).map((entry) => ({ ...entry, source: text.get(file) })),
);
for (const file of production.filter((name) => name.endsWith('.module.css'))) {
  const users = importers.filter((entry) => entry.target === file);
  if (users.length === 0) {
    problems.push(`CSS module ${relative(file)} (imported nowhere)`);
    continue;
  }
  if (users.some((user) => new RegExp(`${user.name}\\[(?!')`).test(user.source))) continue;
  const css = text
    .get(file)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/url\([^)]*\)|'[^']*'|"[^"]*"/g, '');
  const preludes = [...css.matchAll(/([^{};]+)\{/g)]
    .map((match) => match[1].trim())
    .filter((prelude) => !prelude.startsWith('@'));
  const classes = new Set(
    preludes.flatMap((prelude) =>
      [...prelude.replace(/:global\([^)]*\)/g, '').matchAll(/\.([a-zA-Z_][\w-]*)/g)].map(
        (match) => match[1],
      ),
    ),
  );
  for (const name of classes) {
    const isUsed = users.some(
      (user) =>
        word(`${user.name}.${name}`).test(user.source) ||
        user.source.includes(`${user.name}['${name}']`),
    );
    if (!isUsed) problems.push(`CSS class .${name} (${relative(file)})`);
  }
}

// Exports: used if production code other than the declaring file names it, or the declaring
// file uses it itself. Barrel files (index.ts) only pass names on and do not count.
const users = code.filter((file) => path.basename(file) !== 'index.ts');
for (const file of users) {
  const source = text.get(file);
  const declarations = source.matchAll(
    /^export (?:async )?(?:function\*?|const|let|type|interface|class) (\w+)/gm,
  );
  for (const [, name] of declarations) {
    if (KEEP_EXPORTS.has(name)) continue;
    const pattern = word(name);
    const isUsedElsewhere =
      users.some((other) => other !== file && pattern.test(text.get(other))) ||
      pattern.test(tooling);
    const isUsedInFile = (source.match(word(name, 'g')) ?? []).length > 1;
    if (!isUsedElsewhere && !isUsedInFile) {
      problems.push(`export ${name} (${relative(file)}; only tests or nothing use it)`);
    }
  }
}

if (problems.length > 0) {
  console.error(`Unused (${String(problems.length)}):\n  ${problems.join('\n  ')}`);
  console.error('Remove them, or keep an export with a reason in KEEP_EXPORTS.');
  process.exit(1);
}
process.stdout.write('check-unused: nothing unused\n');

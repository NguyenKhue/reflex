/**
 * strings.js — the app's own copy, so a plan names a string by its resource key instead of
 * spelling every language by hand.
 *
 * `reflex strings import <app> <dir>` reads every `values*\/*.xml` resource file under an app checkout
 * (Android resources or Compose Multiplatform `composeResources`) and writes
 * `screens/<app>/_app/strings.yml`: one key per string, one text per language. That file is
 * committed, so a run never needs the app's sources, and re-importing after the app's copy
 * changed shows up as a diff of exactly what changed.
 *
 * A plan, or a screen's `identify`, then writes `"@string/listen_library"` where it used to write
 * `["LIBRARY", "THƯ VIỆN"]`: the reference expands at load time into the list of every language's
 * text, default language first, which is exactly the bilingual list it replaces. Inside a list the
 * texts are spliced in. `normal.yml` and `exceptions.yml` keep plain texts: the learner rewrites those
 * files and compares their steps literally, so a reference there would not survive its first write.
 */
const fs = require('fs');
const path = require('path');
const YAML = require('yaml');

const REF = /^@string\/([A-Za-z0-9_.:-]+)$/;
const STRINGS_FILE = ['_app', 'strings.yml'];
/** Where an app checkout keeps nothing of its own copy. */
const SKIP_DIRS = new Set(['build', '.gradle', 'node_modules', '.git', '.idea', 'Pods', 'DerivedData', '.swiftpm']);
/** A format placeholder (`%1$s`, `%d`, `%%` excepted): such a string is never shown as written. */
const PLACEHOLDER = /%(?!%)(\d+\$)?[-#+ 0,(]*\d*(\.\d+)?[sdfxXoc]/;

function stringsFileOf(root, app) {
  return path.join(root, 'screens', String(app), ...STRINGS_FILE);
}

/** Android's string escapes and XML entities, as the app shows the text. */
function decode(raw) {
  let text = String(raw);
  const cdata = /^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/.exec(text);
  if (cdata) return cdata[1];
  text = text.replace(/<[^>]+>/g, '');
  text = text
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&amp;/g, '&');
  // A string wholly in double quotes keeps its spaces verbatim; the quotes are not shown.
  const quoted = /^".*"$/s.test(text.trim());
  if (quoted) text = text.trim().slice(1, -1);
  const shown = text
    .replace(/\\n/g, '\n').replace(/\\t/g, '\t')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\(.)/g, '$1');
  return quoted ? shown : shown.trim();
}

/** `<string name="x">…</string>` entries of one strings.xml (plurals and arrays are skipped). */
function parseStringsXml(xml) {
  const out = new Map();
  const body = String(xml).replace(/<!--[\s\S]*?-->/g, '');
  for (const match of body.matchAll(/<string\b([^>]*)>([\s\S]*?)<\/string>/g)) {
    const name = /\bname\s*=\s*"([^"]+)"/.exec(match[1]);
    if (name) out.set(name[1], decode(match[2]));
  }
  return out;
}

/** `values` is the default language; `values-vi`, `values-b+sr+Latn`, `values-pt-rBR` name theirs. */
function languageOf(dirName) {
  if (dirName === 'values') return 'default';
  const qualifier = dirName.slice('values-'.length);
  if (/^b\+/.test(qualifier)) return qualifier.slice(2).replace(/\+/g, '-');
  const parts = qualifier.split('-');
  if (!/^[a-z]{2,3}$/.test(parts[0])) return null; // values-night, values-v31: not a language
  return parts[1] && /^r[A-Z]{2}$/.test(parts[1]) ? `${parts[0]}-${parts[1].slice(1)}` : parts[0];
}

function findStringFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) findStringFiles(path.join(dir, entry.name), out);
    } else if (entry.name.endsWith('.xml') && /^values(-|$)/.test(path.basename(dir))) {
      // Android reads <string> from every XML file in values*/ (strings_notifications.xml too);
      // colors.xml or dimens.xml simply hold none.
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

/** The module a resource file belongs to: the path above its `src/` (or `res/`), e.g. `feature/listen`. */
function moduleOf(appDir, file) {
  const rel = path.relative(appDir, file).split(path.sep);
  const cut = rel.indexOf('src');
  const parts = rel.slice(0, cut > 0 ? cut : Math.max(1, rel.indexOf('res')));
  return parts.join('/') || '.';
}

/**
 * Read every strings.xml under `appDir` -> { strings: { key: { default, vi, … } }, files, renamed }.
 * A key two modules define with different texts (ClamTone's `sound_fan`: "Fan" in one, "a fan" in
 * another) is kept as `<module>:<key>` for each, never one of them silently.
 */
function readAppStrings(appDir) {
  const files = findStringFiles(appDir).sort();
  const byKey = new Map(); // key -> Map(module -> { lang: text })
  for (const file of files) {
    const lang = languageOf(path.basename(path.dirname(file)));
    if (!lang) continue;
    const module = moduleOf(appDir, file);
    for (const [key, text] of parseStringsXml(fs.readFileSync(file, 'utf8'))) {
      if (!byKey.has(key)) byKey.set(key, new Map());
      const modules = byKey.get(key);
      if (!modules.has(module)) modules.set(module, {});
      modules.get(module)[lang] = text;
    }
  }
  const strings = {};
  const renamed = [];
  for (const key of [...byKey.keys()].sort()) {
    const modules = byKey.get(key);
    const texts = [...modules.values()];
    const same = texts.every((item) => JSON.stringify(sortLangs(item)) === JSON.stringify(sortLangs(texts[0])));
    if (same) {
      strings[key] = sortLangs(texts[0]);
    } else {
      for (const [module, item] of modules) {
        const name = `${module.split('/').pop()}:${key}`;
        strings[name] = sortLangs(item);
        renamed.push(name);
      }
    }
  }
  return { strings, files: files.map((file) => path.relative(appDir, file)), renamed };
}

/** Default language first, then the others alphabetically: the order the expanded list keeps. */
function sortLangs(item) {
  const out = {};
  if (item.default !== undefined) out.default = item.default;
  for (const lang of Object.keys(item).filter((name) => name !== 'default').sort()) out[lang] = item[lang];
  return out;
}

function writeStringsFile(root, app, { strings, files }, { source } = {}) {
  const file = stringsFileOf(root, app);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const header = [
    `# Generated by \`reflex strings import ${app} <dir>\`${source ? ` from ${source}` : ''} (${files.length} resource files).`,
    '# Do not edit: re-import after the app\'s copy changes. Plans and identify blocks refer to a key as "@string/<key>".',
    '',
  ].join('\n');
  fs.writeFileSync(file, header + YAML.stringify(strings, { lineWidth: 0 }));
  return file;
}

const cache = new Map();

/** -> Map key -> { default, vi, … } for `app`, or null when it has no strings.yml. */
function loadStrings(root, app) {
  const file = stringsFileOf(root, app);
  if (!fs.existsSync(file)) return null;
  const mtime = fs.statSync(file).mtimeMs;
  const hit = cache.get(file);
  if (hit && hit.mtime === mtime) return hit.strings;
  const parsed = YAML.parse(fs.readFileSync(file, 'utf8')) || {};
  const strings = new Map(Object.entries(parsed));
  cache.set(file, { mtime, strings });
  return strings;
}

const hasRef = (value) => typeof value === 'string' ? REF.test(value)
  : Array.isArray(value) ? value.some(hasRef)
    : value && typeof value === 'object' ? Object.values(value).some(hasRef) : false;

/** The texts one reference stands for, default language first; throws on a key it cannot use. */
function textsOf(ref, strings, where) {
  const key = REF.exec(ref)[1];
  if (!strings) throw new Error(`${where}: "${ref}" needs screens/<app>/_app/strings.yml — run \`reflex strings import <app> <dir>\` first`);
  const entry = strings.get(key);
  if (!entry) {
    const near = [...strings.keys()].filter((name) => name.endsWith(`:${key}`));
    throw new Error(`${where}: unknown string "${key}"${near.length ? ` — it differs between modules, use one of ${near.map((name) => `@string/${name}`).join(', ')}` : ''}`);
  }
  const texts = [...new Set(Object.values(entry).map(String).filter(Boolean))];
  const formatted = texts.find((text) => PLACEHOLDER.test(text));
  if (formatted) throw new Error(`${where}: "${ref}" is a format string ("${formatted}"): the app never shows it as written — write the text the screen shows`);
  return texts;
}

/** `value` with every "@string/key" replaced by its texts; inside a list they are spliced in. */
function expandStrings(value, strings, where) {
  if (typeof value === 'string') return REF.test(value) ? textsOf(value, strings, where) : value;
  if (Array.isArray(value)) {
    return value.flatMap((item) => (typeof item === 'string' && REF.test(item) ? textsOf(item, strings, where) : [expandStrings(item, strings, where)]));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expandStrings(item, strings, where)]));
  }
  return value;
}

/**
 * `expandStrings` for an identify block. In `allText` every entry is one condition, so a reference stays one
 * entry: the list of its translations, any of which counts. Spliced in, it would ask for every language at once.
 */
function expandIdentify(identify, strings, where) {
  if (!identify || typeof identify !== 'object' || Array.isArray(identify)) return expandStrings(identify, strings, where);
  return Object.fromEntries(Object.entries(identify).map(([key, list]) => [key,
    key === 'allText' && Array.isArray(list)
      ? list.map((item) => (typeof item === 'string' && REF.test(item) ? textsOf(item, strings, where) : item))
      : expandStrings(list, strings, where)]));
}

/**
 * `identify` with each text that is exactly one string's text in some language replaced by its
 * reference, so a captured screen is recognised in every language from the start. A text no key
 * (or several keys) owns stays as it is.
 */
function referIdentify(identify, strings) {
  if (!identify || !strings) return identify;
  const owners = new Map();
  for (const [key, entry] of strings) {
    for (const text of new Set(Object.values(entry).map(String))) {
      if (PLACEHOLDER.test(text)) continue;
      owners.set(text, owners.has(text) && owners.get(text) !== key ? null : key);
    }
  }
  const refer = (list) => [...new Set(list.map((text) => (owners.get(text) ? `@string/${owners.get(text)}` : text)))];
  return Object.fromEntries(Object.entries(identify).map(([kind, list]) => [kind, kind === 'anyId' || !Array.isArray(list) ? list : refer(list)]));
}

module.exports = {
  referIdentify, expandIdentify,
  REF, stringsFileOf, parseStringsXml, languageOf, readAppStrings, writeStringsFile, loadStrings, expandStrings, hasRef,
};

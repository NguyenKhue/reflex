/**
 * strings.test.js — the app's copy imported from its strings.xml files, and "@string/<key>"
 * references in plans and identify blocks expanding to every language's text.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  parseStringsXml, languageOf, readAppStrings, writeStringsFile, loadStrings, expandStrings, referIdentify,
} = require('../../src/screens/strings');
const { loadStore } = require('../../src/screens/store');
const { loadPlan } = require('../../src/plan/loader');
const { writeStore } = require('../fixtures/screenStore');

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

const xml = (entries) => `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${entries}\n</resources>\n`;

/** A small app checkout: two modules, a default and a Vietnamese file each, plus build output to skip. */
function appCheckout() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-app-'));
  const res = (module, folder) => path.join(dir, module, 'src/commonMain/composeResources', folder, 'strings.xml');
  write(res('feature/listen', 'values'), xml([
    '  <!-- The library heading. <string name="ignored">x</string> -->',
    '  <string name="listen_library">LIBRARY</string>',
    '  <string name="listen_hz">%1$s Hz</string>',
    '  <string name="sound_fan">Fan</string>',
    '  <string name="quote">Don\\\'t &amp; \\"stop\\"</string>',
    '  <plurals name="days"><item quantity="one">%d day</item></plurals>',
  ].join('\n')));
  write(res('feature/listen', 'values-vi'), xml([
    '  <string name="listen_library">THƯ VIỆN</string>',
    '  <string name="listen_hz">%1$s Hz</string>',
    '  <string name="sound_fan">Quạt</string>',
  ].join('\n')));
  write(res('feature/onboarding', 'values'), xml('  <string name="sound_fan">a fan</string>\n  <string name="shared_ok">OK</string>'));
  write(res('feature/onboarding', 'values-vi'), xml('  <string name="sound_fan">tiếng quạt</string>\n  <string name="shared_ok">Được</string>'));
  write(res('feature/onboarding', 'values-night'), xml('  <string name="night_only">not a language</string>'));
  write(path.join(dir, 'feature/listen/build/generated/values/strings.xml'), xml('  <string name="built">skip me</string>'));
  // Android reads <string> from any XML file in values*/, not only strings.xml.
  const extra = (folder) => path.join(dir, 'feature/settings/src/commonMain/composeResources', folder, 'strings_notifications.xml');
  write(extra('values'), xml('  <string name="nt_title">Reminders</string>'));
  write(extra('values-vi'), xml('  <string name="nt_title">Nhắc nhở</string>'));
  return dir;
}

test('strings.xml parsing decodes what the app shows and skips comments, plurals and placeholders-free noise', () => {
  const parsed = parseStringsXml(xml([
    '  <!-- <string name="commented">no</string> -->',
    '  <string name="a">Don\\\'t &amp; \\"go\\"</string>',
    '  <string name="b">"  kept spaces  "</string>',
    '  <string name="c"><![CDATA[<b>bold</b>]]></string>',
    '  <string name="d" translatable="false">Line\\nbreak</string>',
  ].join('\n')));
  assert.deepEqual(Object.fromEntries(parsed), { a: 'Don\'t & "go"', b: '  kept spaces  ', c: '<b>bold</b>', d: 'Line\nbreak' });
  assert.equal(languageOf('values'), 'default');
  assert.equal(languageOf('values-vi'), 'vi');
  assert.equal(languageOf('values-pt-rBR'), 'pt-BR');
  assert.equal(languageOf('values-b+sr+Latn'), 'sr-Latn');
  assert.equal(languageOf('values-night'), null);
  assert.equal(languageOf('values-v31'), null);
});

test('import keeps one entry per key, and a key two modules define differently under each module', () => {
  const read = readAppStrings(appCheckout());
  assert.equal(read.files.length, 7, 'build output is not the app\'s copy');
  assert.deepEqual(read.strings.nt_title, { default: 'Reminders', vi: 'Nhắc nhở' }, 'any values*/ XML file holds strings');
  assert.deepEqual(read.strings.listen_library, { default: 'LIBRARY', vi: 'THƯ VIỆN' });
  assert.deepEqual(read.strings.shared_ok, { default: 'OK', vi: 'Được' });
  assert.equal(read.strings.sound_fan, undefined);
  assert.deepEqual(read.strings['listen:sound_fan'], { default: 'Fan', vi: 'Quạt' });
  assert.deepEqual(read.strings['onboarding:sound_fan'], { default: 'a fan', vi: 'tiếng quạt' });
  assert.deepEqual(read.renamed.sort(), ['listen:sound_fan', 'onboarding:sound_fan']);
  assert.equal(read.strings.night_only, undefined);
  assert.equal(read.strings.built, undefined);
});

test('a reference expands to every language, default first, spliced into a list; bad references name the fix', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-strings-'));
  writeStringsFile(root, 'example', readAppStrings(appCheckout()));
  const strings = loadStrings(root, 'example');

  assert.deepEqual(expandStrings('@string/listen_library', strings, 'x'), ['LIBRARY', 'THƯ VIỆN']);
  assert.deepEqual(expandStrings(['@string/listen_library', 'Rain'], strings, 'x'), ['LIBRARY', 'THƯ VIỆN', 'Rain']);
  assert.deepEqual(
    expandStrings({ tool: 'tap_text', args: { text: '@string/shared_ok', exact: true } }, strings, 'x'),
    { tool: 'tap_text', args: { text: ['OK', 'Được'], exact: true } },
  );
  assert.equal(expandStrings('plain @string/ text', strings, 'x'), 'plain @string/ text');
  assert.throws(() => expandStrings('@string/nope', strings, 'p.md: flow'), /p\.md: flow: unknown string "nope"/);
  assert.throws(() => expandStrings('@string/sound_fan', strings, 'x'), /differs between modules, use one of @string\/listen:sound_fan, @string\/onboarding:sound_fan/);
  assert.throws(() => expandStrings('@string/listen_hz', strings, 'x'), /format string \("%1\$s Hz"\)/);
  assert.throws(() => expandStrings('@string/listen_library', null, 'x'), /run `reflex strings import <app> <dir>` first/);
});

test('plans and identify blocks load with references expanded; learned files refuse them', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-strings-'));
  writeStore(root, {
    apps: {
      example: {
        groups: {
          main: {
            screens: {
              listen: { identify: { anyText: ['@string/listen_library'], noneText: ['@string/shared_ok'] } },
              player: { identify: { anyText: ['NOW PLAYING'] } },
            },
          },
        },
      },
    },
  });
  writeStringsFile(root, 'example', readAppStrings(appCheckout()));
  const store = loadStore(root, 'example');
  assert.deepEqual(store.screens.get('main/listen').identify, { anyText: ['LIBRARY', 'THƯ VIỆN'], noneText: ['OK', 'Được'] });

  const planFile = path.join(root, 'plans/example/p.plan.md');
  write(planFile, [
    '---',
    'name: p',
    'app: example',
    'goal: g',
    'flow:',
    '  - at: main/listen',
    '    to: main/player',
    '    steps:',
    '      - { tool: tap_text, args: { text: "@string/listen_library" } }',
    'verify:',
    '  - { tool: assert_text, args: { text: ["@string/shared_ok", "Done"] } }',
    '---',
    '',
  ].join('\n'));
  const plan = loadPlan(planFile, { root });
  assert.deepEqual(plan.flow[0].steps[0].args.text, ['LIBRARY', 'THƯ VIỆN']);
  assert.deepEqual(plan.verify[0].args.text, ['OK', 'Được', 'Done']);

  write(path.join(root, 'screens/example/main/player/normal.yml'), '- id: c\n  steps:\n    - { tool: tap_text, args: { text: "@string/shared_ok" } }\n');
  assert.throws(() => loadStore(root, 'example'), /normal\.yml: "@string\/…" references are for plans and identify blocks only/);
});

test('allText keeps each reference as one condition: any of its translations, not all of them at once', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-strings-'));
  writeStore(root, {
    apps: {
      example: {
        groups: {
          main: {
            screens: {
              morning: { identify: { allText: ['@string/listen_library', '@string/shared_ok', 'Plain'] } },
            },
          },
        },
      },
    },
  });
  writeStringsFile(root, 'example', readAppStrings(appCheckout()));
  const store = loadStore(root, 'example');
  const identify = store.screens.get('main/morning').identify;
  assert.deepEqual(identify, { allText: [['LIBRARY', 'THƯ VIỆN'], ['OK', 'Được'], 'Plain'] });
  const { screenIndex, matchWhen, specificity } = require('../../src/screens/match');
  const shows = (texts) => matchWhen(screenIndex({ nodes: texts.map((text) => ({ text })) }), identify);
  assert.equal(shows(['LIBRARY', 'OK', 'Plain']), true, 'English screen');
  assert.equal(shows(['THƯ VIỆN', 'Được', 'Plain']), true, 'Vietnamese screen');
  assert.equal(shows(['LIBRARY', 'Plain']), false, 'a missing condition still fails');
  assert.equal(specificity(identify), 3);
});

test('a captured identify refers to the copy it recognises', () => {
  const strings = new Map(Object.entries({ listen_library: { default: 'LIBRARY', vi: 'THƯ VIỆN' }, listen_hz: { default: '%1$s Hz' }, a: { default: 'Same' }, b: { default: 'Same' } }));
  assert.deepEqual(
    referIdentify({ anyText: ['THƯ VIỆN', 'Same', 'Rain'], anyId: ['hero'] }, strings),
    { anyText: ['@string/listen_library', 'Same', 'Rain'], anyId: ['hero'] },
  );
  assert.deepEqual(referIdentify({ anyText: ['LIBRARY'] }, null), { anyText: ['LIBRARY'] });
});

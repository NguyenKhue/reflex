/**
 * seen.test.js — the per-machine samples of real screens, and the two plan bugs `plan validate`
 * finds with them: two screens matching one real screen, and a screen no run ever reached.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { loadStore } = require('../../src/screens/store');
const { recordSeen, readSeen, checkSeen, seenFileOf, MAX_SAMPLES } = require('../../src/screens/seen');
const { validatePlan } = require('../../src/plan/validate');
const { writeStore } = require('../fixtures/screenStore');

// Listen as it was before its noneText: the player shows the library's heading too.
const TREE = {
  apps: {
    example: {
      groups: {
        main: {
          screens: {
            listen: { identify: { anyText: ['LIBRARY'] } },
            player: { identify: { anyText: ['NOW PLAYING'] } },
            journal: { identify: { anyText: ['Journal'] } },
            report: { identify: { anyText: ['Journal'] } },
          },
        },
      },
    },
  },
};

const snap = (...texts) => ({ nodes: texts.map((text) => ({ text })) });

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-seen-'));
  writeStore(root, TREE);
  return { root, store: loadStore(root, 'example') };
}

const plan = (flow) => ({ name: 'p', app: 'example', goal: 'g', flow, inputs: [], rows: [{ id: 'default' }], start: { launch: 'relaunch' } });

test('a sample keeps public texts and ids, redacted, never a field value; the same screen twice is one sample', () => {
  const { root } = setup();
  const now = new Date('2026-12-10T10:00:00Z');
  const screen = { nodes: [{ text: 'LIBRARY' }, { text: 'Hi 0900000099' }, { text: '0900000099', editable: true }, { identifier: 'hero' }] };
  assert.equal(recordSeen(root, 'example', 'main/listen', screen, { redact: (text) => text.replace('0900000099', '[phone]'), now }), true);
  assert.equal(recordSeen(root, 'example', 'main/listen', { nodes: [{ identifier: 'hero' }, { text: 'Hi 0900000099' }, { text: 'LIBRARY' }] }, { redact: (text) => text.replace('0900000099', '[phone]'), now }), true);

  const samples = readSeen(root, 'example').get('main/listen');
  assert.equal(samples.length, 1);
  assert.deepEqual(samples[0].texts, ['Hi [phone]', 'LIBRARY'], 'the newer reading of the same screen replaces the older');
  assert.deepEqual(samples[0].ids, ['hero']);
  assert.ok(!fs.readFileSync(seenFileOf(root), 'utf8').includes('0900000099'));

  for (let i = 0; i < MAX_SAMPLES + 2; i += 1) recordSeen(root, 'example', 'main/listen', snap('LIBRARY', `timer ${i}`));
  const kept = readSeen(root, 'example').get('main/listen');
  assert.equal(kept.length, MAX_SAMPLES);
  assert.deepEqual(kept[0].texts, ['LIBRARY', `timer ${MAX_SAMPLES + 1}`], 'newest first');
  assert.equal(readSeen(root, 'other').size, 0);
});

test('validate warns when a real screen is taken for another one, a tie, or matches nothing', () => {
  const { root, store } = setup();
  recordSeen(root, 'example', 'main/listen', snap('LIBRARY', 'Rain'));
  // The player shows LIBRARY too, and the listen identify is as specific as its own: a tie.
  recordSeen(root, 'example', 'main/player', snap('NOW PLAYING', 'LIBRARY'));
  recordSeen(root, 'example', 'main/journal', snap('Journal', 'Write today'));

  const warnings = checkSeen(plan([{ at: 'main/listen', to: 'main/player' }, { at: 'main/player', to: 'main/journal' }]), store, readSeen(root, 'example'));
  assert.ok(warnings.some((text) => /flow leg 1 .*a real "main\/player" screen .* is a tie between main\/listen, main\/player/.test(text)), warnings.join('\n'));
  assert.ok(warnings.some((text) => /flow leg 2 .*a real "main\/journal" screen .* is a tie between main\/journal, main\/report/.test(text)), warnings.join('\n'));
  assert.equal(warnings.filter((text) => /main\/player" screen/.test(text)).length, 1, 'one warning per screen and problem, not per leg');

  // A more specific identify wins over a broader one that also matches: then it names the winner.
  const specific = JSON.parse(JSON.stringify(TREE));
  specific.apps.example.groups.main.screens.listen.identify = { anyText: ['LIBRARY'], noneText: ['Settings'] };
  const other = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-seen-'));
  writeStore(other, specific);
  recordSeen(other, 'example', 'main/player', snap('NOW PLAYING', 'LIBRARY'));
  const taken = checkSeen(plan([{ at: 'main/listen', to: 'main/player' }]), loadStore(other, 'example'), readSeen(other, 'example'));
  assert.ok(taken.some((text) => /a real "main\/player" screen .* is identified as "main\/listen" \(it shows "LIBRARY"\): add a noneText to "main\/listen"/.test(text)), taken.join('\n'));

  // Copy that changed under an identify block.
  const stale = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-seen-'));
  writeStore(stale, TREE);
  recordSeen(stale, 'example', 'main/listen', snap('THƯ VIỆN'));
  recordSeen(stale, 'example', 'main/player', snap('NOW PLAYING'));
  const drift = checkSeen(plan([{ at: 'main/listen', to: 'main/player' }]), loadStore(stale, 'example'), readSeen(stale, 'example'));
  assert.ok(drift.some((text) => /"main\/listen"'s identify no longer matches a real "main\/listen" screen/.test(text)), drift.join('\n'));
});

test('validate names a screen no run ever reached, and says once when this machine has no samples at all', () => {
  const { root, store } = setup();
  const flow = [{ at: 'main/listen', to: 'main/player' }];
  const none = checkSeen(plan(flow), store, readSeen(root, 'example'));
  assert.equal(none.length, 1);
  assert.match(none[0], /no screen of "example" has been seen by a run on this machine yet/);

  recordSeen(root, 'example', 'main/listen', snap('LIBRARY'));
  const unseen = checkSeen(plan(flow), store, readSeen(root, 'example'));
  assert.equal(unseen.length, 1);
  assert.match(unseen[0], /^screen "main\/player" has never been reached by a run on this machine/);

  // Through validatePlan: a warning, never an error; and nothing at all without samples passed in.
  const verdict = validatePlan(plan(flow), { store, seen: readSeen(root, 'example') });
  assert.equal(verdict.ok, true);
  assert.ok(verdict.warnings.some((text) => /"main\/player" has never been reached/.test(text)));
  assert.ok(!validatePlan(plan(flow), { store }).warnings.some((text) => /never been reached/.test(text)));
});

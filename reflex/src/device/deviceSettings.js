/**
 * deviceSettings.js — leave an Android device's settings as the run found them.
 *
 * Reflex itself changes no setting, but what drives the device can: agent-device turns on the
 * status bar's demo mode for a stabilised screenshot (0.21.20 left `sysui_demo_allowed=1` behind),
 * picks its own test keyboard on an emulator, and a Jev detour could open Settings. A run reads the
 * settings below when its session opens and, when it ends, puts back every one that changed:
 * a value that was unset is deleted again rather than written as "null".
 *
 * Only these keys, and only back to the run's own starting value: what the person set before the
 * run is theirs, and a setting nobody listed here is never touched.
 */
const { execFileSync } = require('child_process');

const WATCHED = [
  ['global', 'sysui_demo_allowed'],
  ['global', 'stay_on_while_plugged_in'],
  ['global', 'window_animation_scale'],
  ['global', 'transition_animation_scale'],
  ['global', 'animator_duration_scale'],
  ['system', 'screen_off_timeout'],
  ['system', 'font_scale'],
  ['system', 'show_touches'],
  ['system', 'accelerometer_rotation'],
  ['secure', 'default_input_method'],
];
const KEY = /^[a-z_]+$/;
const ADB_TIMEOUT_MS = 15000;

const nameOf = ([namespace, key]) => `${namespace}/${key}`;

function adb(serial, args) {
  return execFileSync('adb', ['-s', serial, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: ADB_TIMEOUT_MS });
}

/** -> { "global/sysui_demo_allowed": "1" | null, … } in one adb call; null = unset. */
function readSettings(serial, { run = adb } = {}) {
  const script = WATCHED.map(([namespace, key]) => `settings get ${namespace} ${key}`).join('; ');
  const lines = run(serial, ['shell', script]).split(/\r?\n/);
  if (lines.length < WATCHED.length) throw new Error(`adb returned ${lines.length} of ${WATCHED.length} settings`);
  return Object.fromEntries(WATCHED.map((entry, index) => {
    const value = String(lines[index]).trim();
    return [nameOf(entry), value === 'null' || value === '' ? null : value];
  }));
}

/**
 * Put back every watched setting that differs from `before` -> [{ setting, from, to }] (`from` is
 * what the run left, `to` what was restored). Leaves demo mode first when it was turned on.
 */
function restoreSettings(serial, before, { run = adb } = {}) {
  if (!before) return [];
  const after = readSettings(serial, { run });
  const changed = WATCHED.map(nameOf).filter((name) => before[name] !== after[name]);
  if (!changed.length) return [];
  if (changed.includes('global/sysui_demo_allowed')) {
    try { run(serial, ['shell', 'am broadcast -a com.android.systemui.demo -e command exit']); } catch (_) { /* best effort */ }
  }
  const restored = [];
  for (const name of changed) {
    const [namespace, key] = name.split('/');
    if (!KEY.test(key)) continue;
    const value = before[name];
    // A value is a number or a component name (an IME): anything else is not written back.
    if (value !== null && !/^[\w.:/$-]+$/.test(value)) continue;
    run(serial, ['shell', value === null ? `settings delete ${namespace} ${key}` : `settings put ${namespace} ${key} ${value}`]);
    restored.push({ setting: name, from: after[name], to: value });
  }
  return restored;
}

module.exports = { WATCHED, readSettings, restoreSettings };

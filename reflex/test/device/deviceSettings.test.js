/**
 * deviceSettings.test.js — a run puts back the Android settings that changed while it ran, and
 * only those, to the value the run found (an unset one is deleted again, never written "null").
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { WATCHED, readSettings, restoreSettings } = require('../../src/device/deviceSettings');

/** A fake `adb -s <serial> shell …` over an in-memory settings table. */
function fakeDevice(initial) {
  const table = { ...initial };
  const calls = [];
  const run = (serial, args) => {
    assert.equal(args[0], 'shell');
    const command = args[1];
    calls.push(command);
    if (command.includes('settings get')) {
      return `${WATCHED.map(([ns, key]) => (table[`${ns}/${key}`] === undefined ? 'null' : table[`${ns}/${key}`])).join('\n')}\n`;
    }
    const put = /^settings put (\w+) (\w+) (\S+)$/.exec(command);
    if (put) table[`${put[1]}/${put[2]}`] = put[3];
    const del = /^settings delete (\w+) (\w+)$/.exec(command);
    if (del) delete table[`${del[1]}/${del[2]}`];
    return '';
  };
  return { table, calls, run };
}

test('reads every watched setting in one adb call, unset as null', () => {
  const device = fakeDevice({ 'system/screen_off_timeout': '600000' });
  const settings = readSettings('S', { run: device.run });
  assert.equal(device.calls.length, 1);
  assert.equal(settings['system/screen_off_timeout'], '600000');
  assert.equal(settings['global/sysui_demo_allowed'], null);
  assert.equal(Object.keys(settings).length, WATCHED.length);
});

test('restores what changed during the run, leaves demo mode first, deletes what was unset', () => {
  const device = fakeDevice({ 'system/screen_off_timeout': '600000', 'secure/default_input_method': 'com.samsung.android.honeyboard/.service.HoneyBoardService' });
  const before = readSettings('S', { run: device.run });
  // What the run's tools did: demo mode on, a test keyboard, a shorter timeout.
  device.table['global/sysui_demo_allowed'] = '1';
  device.table['secure/default_input_method'] = 'com.callstack.agentdevice/.TestIme';
  device.table['system/screen_off_timeout'] = '30000';
  device.calls.length = 0;

  const restored = restoreSettings('S', before, { run: device.run });
  assert.deepEqual(restored.map((item) => item.setting).sort(), ['global/sysui_demo_allowed', 'secure/default_input_method', 'system/screen_off_timeout']);
  assert.equal(device.table['global/sysui_demo_allowed'], undefined);
  assert.equal(device.table['secure/default_input_method'], 'com.samsung.android.honeyboard/.service.HoneyBoardService');
  assert.equal(device.table['system/screen_off_timeout'], '600000');
  assert.ok(device.calls.indexOf('am broadcast -a com.android.systemui.demo -e command exit') < device.calls.indexOf('settings delete global sysui_demo_allowed'));
  assert.deepEqual(restored.find((item) => item.setting === 'global/sysui_demo_allowed'), { setting: 'global/sysui_demo_allowed', from: '1', to: null });
});

test('nothing changed, nothing written; no starting values, nothing touched', () => {
  const device = fakeDevice({ 'system/font_scale': '1.0' });
  const before = readSettings('S', { run: device.run });
  device.calls.length = 0;
  assert.deepEqual(restoreSettings('S', before, { run: device.run }), []);
  assert.equal(device.calls.filter((command) => !command.includes('settings get')).length, 0);
  assert.deepEqual(restoreSettings('S', null, { run: device.run }), []);
});

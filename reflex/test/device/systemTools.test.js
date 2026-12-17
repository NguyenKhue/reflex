/**
 * systemTools.test.js — the system_* tools: reading and tapping outside the app (home screen widgets,
 * Quick Settings, a launcher's pin dialog) through `uiautomator` and plain adb input.
 *
 * No device: the session tests give the mock backend a `systemScreen` built from a uiautomator dump, and
 * the backend tests stub `execFile` and look at the adb argv it is handed.
 */
const os = require('os');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const { parseUiautomatorDump } = require('../../src/device/uiautomator');
const { createDeviceBackend, createMockBackend } = require('../../src/device/deviceBackend');
const { createDeviceSession, DEVICE_TOOL_SPECS, DEVICE_ASSERTIONS } = require('../../src/device/deviceTools');

const node = (attributes) => `<node ${Object.entries({
  index: '0', text: '', 'resource-id': '', class: 'android.widget.TextView', package: 'com.google.android.apps.nexuslauncher',
  'content-desc': '', checkable: 'false', checked: 'false', clickable: 'false', enabled: 'true', focused: 'false', password: 'false',
  bounds: '[0,0][100,50]', ...attributes,
}).map(([key, value]) => `${key}="${value}"`).join(' ')} />`;

const HOME = [
  node({ text: 'QUICK PLAY', bounds: '[60,200][400,240]' }),
  node({ 'content-desc': 'Play', clickable: 'true', bounds: '[400,600][560,760]', package: 'dev.lowtide.clamtone' }),
  node({ text: 'CalmTone', 'content-desc': 'CalmTone, My sound', checkable: 'true', checked: 'true', package: 'com.android.systemui', bounds: '[40,900][640,1100]' }),
].join('\n');

function sessionWith(screens) {
  const backend = createMockBackend({ snapshots: [{ nodes: [] }] });
  let index = 0;
  backend.systemScreen = async () => parseUiautomatorDump(screens[Math.min(index++, screens.length - 1)], { ignorePackages: [] });
  const taps = [];
  backend.systemTap = async (point) => { taps.push(point); return { ok: true }; };
  const swipes = [];
  backend.systemSwipe = async (direction, options) => { swipes.push([direction, options.fy]); return { ok: true }; };
  const keys = [];
  backend.systemKey = async (key) => { keys.push(key); return { ok: true }; };
  return { backend, taps, swipes, keys, session: createDeviceSession({ backend, pollMs: 1, reportDir: os.tmpdir() }) };
}

test('the system tools are declared, and their waits count as assertions', () => {
  const names = DEVICE_TOOL_SPECS.map((spec) => spec.name);
  for (const name of ['system_capture_text', 'system_key', 'system_wait_text', 'system_wait_any_text', 'system_tap_text', 'system_assert_absent', 'system_scroll_to_text']) {
    assert.ok(names.includes(name), `${name} is not in DEVICE_TOOL_SPECS`);
  }
  assert.ok(DEVICE_ASSERTIONS.has('system_wait_text'));
  assert.ok(DEVICE_ASSERTIONS.has('system_assert_absent'));
  assert.ok(!DEVICE_ASSERTIONS.has('system_wait_any_text'), 'a branch probe never fails the step');
});

test('system_tap_text taps the centre of a node in any window, content descriptions included', async () => {
  const { session, taps } = sessionWith([HOME]);
  assert.deepEqual(await session.system_tap_text({ text: 'Play', exact: true, timeout: 5 }), { ok: true, found: true, label: 'Play' });
  assert.deepEqual(taps, [{ x: 480, y: 680 }]);
  const missing = await session.system_tap_text({ text: 'Pause', exact: true, timeout: 5 });
  assert.equal(missing.ok, false);
  assert.match(missing.error, /no element with text "Pause"/);
});

test('within keeps the matches inside a widget named so (two widgets both have a Play)', async () => {
  const screen = [
    node({ 'content-desc': 'Quick play', bounds: '[0,0][500,500]' }),
    node({ 'content-desc': 'Play', bounds: '[300,300][400,400]' }),
    node({ 'content-desc': 'Now listening', bounds: '[0,600][1000,1100]' }),
    node({ text: '60 MIN LEFT', bounds: '[600,620][900,660]' }),
    node({ 'content-desc': 'Play', bounds: '[800,900][900,1000]' }),
  ].join('\n');
  const { session, taps } = sessionWith([screen]);
  assert.equal((await session.system_tap_text({ text: 'Play', exact: true, within: 'Now listening', timeout: 5 })).ok, true);
  assert.deepEqual(taps, [{ x: 850, y: 950 }]);
  assert.equal((await session.system_wait_text({ text: '60 MIN LEFT', within: 'Quick play', timeout: 5 })).found, false);
  assert.equal((await session.system_wait_text({ text: '60 MIN LEFT', within: 'Now listening', timeout: 5 })).found, true);
  assert.match((await session.system_tap_text({ text: 'Play', within: 'Bedtime', timeout: 5 })).error, /inside "Bedtime"/);
  assert.equal((await session.system_wait_text({ text: '60 MIN LEFT', within: ['Đang nghe', 'Now listening'], timeout: 5 })).found, true, 'a list names one container in several languages');
});

test('within also takes a One UI widget label: the name, a full stop, then a hint', async () => {
  const screen = [
    node({ 'content-desc': 'Phát nhanh. Chạm hai lần và kéo để di chuyển.', bounds: '[39,163][537,875]', package: 'com.sec.android.app.launcher' }),
    node({ text: 'PHÁT NHANH', bounds: '[162,220][362,266]' }),
    node({ 'content-desc': 'Phát', bounds: '[348,686][480,818]' }),
    node({ 'content-desc': 'Đang nghe. Chạm hai lần và kéo để di chuyển.', bounds: '[39,881][1041,1593]', package: 'com.sec.android.app.launcher' }),
    node({ 'content-desc': 'Phát', bounds: '[854,1406][985,1537]' }),
    node({ 'content-desc': 'Phát nhanh hơn', bounds: '[0,1700][1000,2000]' }),
    node({ 'content-desc': 'Phát', bounds: '[100,1800][200,1900]' }),
  ].join('\n');
  const { session, taps } = sessionWith([screen]);
  assert.equal((await session.system_tap_text({ text: 'Phát', exact: true, within: ['Now listening', 'Đang nghe'], timeout: 5 })).ok, true);
  assert.deepEqual(taps, [{ x: 919.5, y: 1471.5 }]);
  assert.equal((await session.system_tap_text({ text: 'Phát', exact: true, within: ['Quick play', 'Phát nhanh'], timeout: 5 })).ok, true);
  assert.deepEqual(taps[1], { x: 414, y: 752 }, 'not the button under "Phát nhanh hơn": only a full stop ends the name');
});

test('within keeps a header that reads like the widget name ("ĐANG NGHE" inside "Đang nghe")', async () => {
  const screen = [
    node({ 'content-desc': 'Đang nghe. Chạm hai lần và kéo để di chuyển.', bounds: '[39,881][1041,1593]', package: 'com.sec.android.app.launcher' }),
    node({ text: 'ĐANG NGHE', bounds: '[161,932][341,976]' }),
    node({ text: 'CÒN 44 PHÚT', bounds: '[765,932][985,976]' }),
  ].join('\n');
  const { session } = sessionWith([screen]);
  assert.equal((await session.system_wait_text({ text: ['LISTENING', 'ĐANG NGHE'], within: ['Now listening', 'Đang nghe'], timeout: 5 })).found, true);
});

test('system_wait_text sees System UI and can require a switch-like node to be on or off', async () => {
  const { session } = sessionWith([HOME]);
  assert.equal((await session.system_wait_text({ text: 'calmtone', timeout: 5 })).found, true, 'folded, and System UI is not ignored');
  assert.equal((await session.system_wait_text({ text: 'CalmTone, My sound', checked: true, timeout: 5 })).found, true);
  assert.equal((await session.system_wait_text({ text: 'CalmTone, My sound', checked: 'false', timeout: 5 })).found, false);
});

test('system_wait_text waits for a later screen, and a failed dump is just an empty screen', async () => {
  const { backend, session } = sessionWith([HOME]);
  let calls = 0;
  backend.systemScreen = async () => {
    calls += 1;
    if (calls === 1) throw new Error('ERROR: could not get idle state');
    if (calls === 2) return parseUiautomatorDump(node({ text: 'QUICK PLAY' }), { ignorePackages: [] });
    return parseUiautomatorDump(node({ text: 'LISTENING' }), { ignorePackages: [] });
  };
  assert.equal((await session.system_wait_text({ text: 'LISTENING', timeout: 500 })).found, true);
  assert.ok(calls >= 3);
});

test('system_wait_any_text names the first match and never fails', async () => {
  const { session } = sessionWith([HOME]);
  assert.deepEqual(await session.system_wait_any_text({ texts: ['NOW LISTENING', 'QUICK PLAY'], timeout: 5 }), { ok: true, found: true, value: 'QUICK PLAY' });
  assert.deepEqual(await session.system_wait_any_text({ texts: ['nowhere'], timeout: 5 }), { ok: true, found: true, value: '' });
  assert.equal((await session.system_wait_any_text({ texts: ['QUICK'], exact: true, timeout: 5 })).value, '', 'exact');
  assert.equal((await session.system_wait_any_text({ texts: ['Play'], exact: true, within: 'Quick play', timeout: 5 })).value, '', 'within: no Quick play box here');
});

test('checked also reads the switch around a label (a Quick Settings tile is a checkable box around its texts)', async () => {
  const screen = [
    node({ 'resource-id': 'com.android.systemui:id/qs_tile_large', checkable: 'true', checked: 'false', package: 'com.android.systemui', bounds: '[48,936][660,1152]' }),
    node({ text: 'CalmTone', package: 'com.android.systemui', bounds: '[258,999][636,1048]' }),
  ].join('\n');
  const { session } = sessionWith([screen]);
  assert.equal((await session.system_wait_text({ text: 'CalmTone', exact: true, checked: false, timeout: 5 })).found, true);
  assert.equal((await session.system_wait_text({ text: 'CalmTone', exact: true, checked: true, timeout: 5 })).found, false);
});

test('checked picks the Quick Settings tile over the media card icon that carries the same label', async () => {
  // While sound plays, the QS media card shows the app icon, content-described with the app name: the same
  // text as the tile's label after the rename. Without checked, the first match (the icon) took the tap.
  const screen = [
    node({ 'content-desc': 'ClamTone', class: 'android.widget.ImageView', package: 'com.android.systemui', bounds: '[96,300][168,372]' }),
    node({ 'resource-id': 'com.android.systemui:id/qs_tile', checkable: 'true', checked: 'true', package: 'com.android.systemui', bounds: '[48,936][660,1152]' }),
    node({ 'content-desc': 'ClamTone', package: 'com.android.systemui', bounds: '[258,999][636,1048]' }),
  ].join('\n');
  const { session, taps, swipes } = sessionWith([screen]);
  assert.equal((await session.system_tap_text({ text: 'ClamTone', exact: true, timeout: 5 })).ok, true);
  assert.deepEqual(taps.pop(), { x: 132, y: 336 }, 'without checked: the media icon comes first');
  assert.equal((await session.system_tap_text({ text: 'ClamTone', exact: true, checked: true, timeout: 5 })).ok, true);
  assert.deepEqual(taps.pop(), { x: 447, y: 1023.5 }, 'checked: the tile');
  const off = await session.system_tap_text({ text: 'ClamTone', exact: true, checked: false, timeout: 5 });
  assert.equal(off.ok, false);
  assert.match(off.error, /checked: false/);
  assert.equal((await session.system_scroll_to_text({ text: 'ClamTone', checked: true, maxSwipes: 1 })).found, true);
  assert.deepEqual(swipes, [], 'found on this page');
  assert.equal((await session.system_scroll_to_text({ text: 'ClamTone', checked: false, maxSwipes: 1, required: false })).value, '');
});

test('system_capture_text returns the first matching text, scoped by within', async () => {
  const screen = [
    node({ 'content-desc': 'Now listening', bounds: '[0,600][1000,1100]' }),
    node({ text: '45 MIN LEFT', bounds: '[600,620][900,660]' }),
    node({ text: '12 MIN LEFT', bounds: '[0,0][100,50]' }),
  ].join('\n');
  const { session } = sessionWith([screen]);
  assert.deepEqual(await session.system_capture_text({ pattern: 'MIN LEFT', within: 'Now listening', timeout: 5 }), { ok: true, found: true, value: '45 MIN LEFT' });
  assert.equal((await session.system_capture_text({ pattern: 'HOURS', timeout: 5 })).ok, false);
  assert.match((await session.system_capture_text({ pattern: '(' })).error, /invalid pattern/);
});

test('system_assert_absent passes once the text is gone from every window', async () => {
  const { session } = sessionWith([HOME, node({ text: 'Other' })]);
  assert.deepEqual(await session.system_assert_absent({ text: 'QUICK PLAY', timeout: 200 }), { ok: true, found: true });
  const still = sessionWith([HOME]).session;
  assert.deepEqual(await still.system_assert_absent({ text: 'QUICK PLAY', timeout: 5 }), { ok: true, found: false });
});

test('system_scroll_to_text swipes across the screen until the text shows, then stops', async () => {
  const { session, swipes } = sessionWith([node({ text: 'Phone' }), node({ text: 'Phone' }), HOME]);
  assert.deepEqual(await session.system_scroll_to_text({ text: 'QUICK PLAY', direction: 'left', maxSwipes: 4 }), { ok: true, found: true, label: 'QUICK PLAY', value: 'QUICK PLAY' });
  assert.deepEqual(swipes, [['left', 0.5], ['left', 0.5]]);
  const { session: none, swipes: tried } = sessionWith([node({ text: 'Phone' })]);
  const result = await none.system_scroll_to_text({ text: 'QUICK PLAY', direction: 'left', maxSwipes: 2, fy: 0.3 });
  assert.equal(result.ok, false);
  assert.deepEqual(tried, [['left', 0.3], ['left', 0.3], ['right', 0.3], ['right', 0.3], ['right', 0.3], ['right', 0.3]], 'then back the other way');
  // One UI's Home returns to the page last seen: the widget may be on the other side.
  // Three reads on the way out (before each swipe and at the last page), one more before the first swipe back.
  const back = sessionWith([node({ text: 'Phone' }), node({ text: 'Phone' }), node({ text: 'Phone' }), node({ text: 'Phone' }), HOME]);
  assert.equal((await back.session.system_scroll_to_text({ text: 'QUICK PLAY', direction: 'left', maxSwipes: 2 })).found, true);
  assert.deepEqual(back.swipes.map(([way]) => way), ['left', 'left', 'right']);
  const probe = sessionWith([node({ text: 'Phone' })]).session;
  assert.deepEqual(await probe.system_scroll_to_text({ text: 'QUICK PLAY', maxSwipes: 1, required: false }), { ok: true, found: true, value: '' });
});

test('system_key passes the key on and reports a backend error as a failed step', async () => {
  const { session, keys, backend } = sessionWith([HOME]);
  assert.deepEqual(await session.system_key({ key: 'home' }), { ok: true });
  assert.deepEqual(keys, ['home']);
  backend.systemKey = async () => { throw new Error('system key must be one of home'); };
  assert.equal((await session.system_key({ key: 'nope' })).ok, false);
});

test('the uiautomator parser keeps a switch state only for checkable nodes', () => {
  const nodes = parseUiautomatorDump(HOME, { ignorePackages: [] }).nodes;
  assert.equal(nodes.find((item) => item.text === 'CalmTone').checked, true);
  assert.equal(nodes.find((item) => item.text === 'QUICK PLAY').checked, null);
});

function backendWithAdb(answer = () => '') {
  const calls = [];
  const execFile = (cmd, argv) => { calls.push(argv); return answer(argv); };
  return { calls, backend: createDeviceBackend({ platform: 'android', serial: 'emulator-5554', appId: 'dev.lowtide.clamtone', execFile }) };
}

test('the backend sends system keys, taps and swipes straight through adb', async () => {
  const { calls, backend } = backendWithAdb((argv) => (argv.includes('size') ? 'Physical size: 1344x2992\nOverride size: 1000x2000\n' : ''));
  await backend.systemKey('home');
  await backend.systemKey('quick_settings');
  await backend.systemTap({ x: 10.4, y: 20.6 });
  await backend.systemSwipe('left', { fy: 0.3 });
  assert.deepEqual(calls[0], ['-s', 'emulator-5554', 'shell', 'input', 'keyevent', 'KEYCODE_HOME']);
  assert.deepEqual(calls[1], ['-s', 'emulator-5554', 'shell', 'cmd', 'statusbar', 'expand-settings']);
  assert.deepEqual(calls[2], ['-s', 'emulator-5554', 'shell', 'input', 'tap', '10', '21']);
  assert.deepEqual(calls[4], ['-s', 'emulator-5554', 'shell', 'input', 'swipe', '850', '600', '150', '600', '300'], 'the override size wins');
  await assert.rejects(backend.systemKey('volume'), /system key must be one of/);
  await assert.rejects(backend.systemSwipe('sideways'), /direction must be/);
});

test('the backend reads every window, System UI included', async () => {
  const { backend } = backendWithAdb((argv) => (argv.includes('cat') ? HOME : argv.includes('dump') ? 'UI hierchary dumped to: x' : ''));
  const texts = (await backend.systemScreen()).nodes.map((item) => item.text);
  assert.ok(texts.includes('CalmTone'), JSON.stringify(texts));
});

test('a uiautomator dump has a time limit, and one that hangs counts as an unreadable screen that is tried again', async () => {
  const options = [];
  let dumps = 0;
  const execFile = (cmd, argv, opts) => {
    if (argv.includes('dump')) {
      options.push(opts.timeout);
      dumps += 1;
      // The first dump hangs: execFileSync kills it at the timeout and throws (ETIMEDOUT) with no output.
      if (dumps === 1) { const error = new Error('spawnSync adb ETIMEDOUT'); error.code = 'ETIMEDOUT'; error.stdout = ''; throw error; }
      return 'UI hierchary dumped to: x';
    }
    if (argv.includes('cat')) return HOME;
    return '';
  };
  const backend = createDeviceBackend({ platform: 'android', serial: 'emulator-5554', appId: 'dev.lowtide.clamtone', execFile, systemDumpTimeoutMs: 1234 });
  const texts = (await backend.systemScreen()).nodes.map((item) => item.text);
  assert.ok(texts.includes('CalmTone'));
  assert.deepEqual(options, [1234, 1234], 'every dump carries the limit');
});

test('the system tools are Android-only', async () => {
  const backend = createDeviceBackend({ platform: 'ios', udid: 'X', execFile: () => '' });
  await assert.rejects(backend.systemScreen(), /Android-only/);
  await assert.rejects(backend.systemKey('home'), /Android-only/);
});

test('wait_text and assert_text can require the switch around a label to be on or off (in the app)', async () => {
  const backend = createMockBackend({ snapshots: [{ nodes: [
    { ref: 'e1', type: 'android.view.View', label: '', rect: { x: 0, y: 700, width: 1200, height: 180 }, checked: true },
    { ref: 'e2', type: 'android.widget.TextView', label: 'Warn me when it gets loud', rect: { x: 100, y: 740, width: 600, height: 50 } },
    { ref: 'e3', type: 'android.widget.TextView', label: 'Maximum volume', rect: { x: 100, y: 1000, width: 600, height: 50 } },
  ] }] });
  const session = createDeviceSession({ backend, pollMs: 1, reportDir: os.tmpdir() });
  assert.equal((await session.assert_text({ text: 'Warn me when it gets loud', checked: true, timeout: 5 })).found, true);
  assert.equal((await session.assert_text({ text: 'Warn me when it gets loud', checked: 'false', timeout: 5 })).found, false);
  assert.equal((await session.wait_text({ text: 'Maximum volume', checked: true, timeout: 5 })).found, false, 'a label with no switch around it is neither on nor off');
  assert.equal((await session.wait_text({ text: 'Maximum volume', timeout: 5 })).found, true);
});

test('device_time reads the device clock, adds and rounds up minutes, and reformats a saved time', async () => {
  const backend = createMockBackend({ snapshots: [{ nodes: [] }] });
  // 2026-12-16 18:09:33 at +07:00
  backend.deviceClock = async () => ({ epochSeconds: Date.UTC(2026, 11, 16, 11, 9, 33) / 1000, offsetMinutes: 420 });
  const session = createDeviceSession({ backend, pollMs: 1, reportDir: os.tmpdir() });
  assert.deepEqual(await session.device_time({}), { ok: true, found: true, value: '18:09' });
  assert.equal((await session.device_time({ addMinutes: 4, roundUpTo: 5 })).value, '18:15');
  assert.equal((await session.device_time({ addMinutes: 1, roundUpTo: 5 })).value, '18:10');
  assert.equal((await session.device_time({ at: '18:05', format: '%-H hours|%-M minutes' })).value, '18 hours|5 minutes');
  assert.equal((await session.device_time({ at: '7:00', format: '%H:%M' })).value, '07:00');
  assert.equal((await session.device_time({ addMinutes: 351 })).value, '00:00', 'wraps past midnight');
  assert.match((await session.device_time({ at: 'soon' })).error, /H:mm/);
  delete backend.deviceClock;
  assert.match((await session.device_time({})).error, /cannot read the device clock/);
});

test('the Android backend reads the clock with adb date and parses its offset', async () => {
  const fs = require('fs');
  const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clock-'));
  const adbPath = path.join(dir, 'adb');
  fs.writeFileSync(adbPath, '#!/bin/sh\necho "$@" > "' + path.join(dir, 'args') + '"\necho 1797419373:-0330\n');
  fs.chmodSync(adbPath, 0o755);
  const backend = createDeviceBackend({ platform: 'android', serial: 'S1', adbPath, clientFactory: () => ({}) });
  assert.deepEqual(await backend.deviceClock(), { epochSeconds: 1797419373, offsetMinutes: -210 });
  assert.equal(fs.readFileSync(path.join(dir, 'args'), 'utf8').trim(), '-s S1 shell date +%s:%z');
});

test('system_expand_notification taps the expand button of the row that holds the title, unless the action already shows', async () => {
  const row = (top, title, expandDesc, extra = '') => [
    node({ 'resource-id': 'com.android.systemui:id/expandableNotificationRow', class: 'android.widget.FrameLayout', bounds: `[26,${top}][1054,${top + 270}]`, package: 'com.android.systemui' }),
    node({ text: title, bounds: `[100,${top + 20}][700,${top + 60}]`, package: 'com.android.systemui' }),
    node({ 'content-desc': expandDesc, 'resource-id': 'android:id/expand_button', class: 'android.widget.Button', clickable: 'true', bounds: `[969,${top + 26}][1022,${top + 79}]`, package: 'com.android.systemui' }),
    extra,
  ].join('\n');
  const collapsed = [row(613, 'Telegram', 'Mở rộng'), row(900, 'Đến giờ thả lỏng', 'Mở rộng')].join('\n');
  const expanded = [row(613, 'Telegram', 'Mở rộng'), row(900, 'Đến giờ thả lỏng', 'Thu gọn', node({ text: 'Phát ngay', clickable: 'true', bounds: '[60,1100][300,1150]', package: 'com.android.systemui' }))].join('\n');

  const one = sessionWith([collapsed, collapsed, expanded]);
  assert.deepEqual(await one.session.system_expand_notification({ title: 'Đến giờ thả lỏng', until: 'Phát ngay', timeout: 50 }), { ok: true, found: true, expanded: true });
  assert.deepEqual(one.taps, [{ x: 995.5, y: 952.5 }], 'the button of its own row, not the first one in the shade');

  const two = sessionWith([expanded]);
  assert.deepEqual(await two.session.system_expand_notification({ title: 'Đến giờ thả lỏng', until: 'Phát ngay', timeout: 5 }), { ok: true, found: true, expanded: false });
  assert.deepEqual(two.taps, [], 'already expanded: a tap would collapse it');

  // A plan's @string/… is every translation at once.
  const four = sessionWith([collapsed, collapsed, expanded]);
  assert.equal((await four.session.system_expand_notification({ title: ['Time to unwind', 'Đến giờ thả lỏng'], until: ['Play now', 'Phát ngay'], timeout: 50 })).expanded, true);
  assert.deepEqual(four.taps, [{ x: 995.5, y: 952.5 }]);

  const three = sessionWith([collapsed]);
  assert.equal((await three.session.system_expand_notification({ title: 'Time to unwind', timeout: 5 })).ok, false);
});

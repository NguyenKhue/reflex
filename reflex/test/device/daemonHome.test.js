/**
 * daemonHome.test.js — reflex keeps its agent-device daemon in a state directory of its own, so
 * a newer daemon started by the agent-device CLI or MCP server cannot block a run.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const home = require('../../src/device/daemonHome');
const { doctor } = require('../../src/cli/doctor');

test('the state directory is reflex\'s own unless the caller chose one', () => {
  assert.equal(home.daemonStateDir({}), home.DEFAULT_DIR);
  assert.notEqual(home.DEFAULT_DIR, home.SHARED_DIR);
  assert.equal(home.daemonStateDir({ AGENT_DEVICE_STATE_DIR: '/x/shared' }), '/x/shared');
  assert.equal(home.daemonStateDir({ AGENT_DEVICE_STATE_DIR: '/x/shared', REFLEX_AGENT_DEVICE_STATE_DIR: '/x/reflex' }), '/x/reflex');
});

test('useOwnDaemon points this process (and the daemon it spawns) at that directory', () => {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-daemon-')), 'state');
  const env = { REFLEX_AGENT_DEVICE_STATE_DIR: dir };
  assert.equal(home.useOwnDaemon(env), dir);
  assert.equal(env.AGENT_DEVICE_STATE_DIR, dir);
  assert.ok(fs.existsSync(dir));
});

test('daemonAt reads the daemon a state directory records, and whether it still runs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-daemon-'));
  assert.equal(home.daemonAt(dir), null);
  fs.writeFileSync(path.join(dir, 'daemon.json'), JSON.stringify({ version: '0.21.47', pid: process.pid }));
  assert.deepEqual(home.daemonAt(dir), { version: '0.21.47', pid: process.pid, running: true });
  fs.writeFileSync(path.join(dir, 'daemon.json'), JSON.stringify({ version: '0.21.47', pid: 999999 }));
  assert.equal(home.daemonAt(dir).running, false);
});

test('compareVersions orders dotted versions numerically', () => {
  assert.equal(home.compareVersions('0.21.47', '0.21.20'), 1);
  assert.equal(home.compareVersions('0.21.20', '0.21.47'), -1);
  assert.equal(home.compareVersions('0.21.20', '0.21.20'), 0);
  assert.equal(home.compareVersions('1.0', '0.99.9'), 1);
});

async function doctorWithDaemon(version) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reflex-daemon-'));
  if (version) fs.writeFileSync(path.join(dir, 'daemon.json'), JSON.stringify({ version, pid: process.pid }));
  const saved = process.env.REFLEX_AGENT_DEVICE_STATE_DIR;
  process.env.REFLEX_AGENT_DEVICE_STATE_DIR = dir;
  try {
    return (await doctor({ platform: 'ios' })).checks.find((check) => check.name === 'agent-device daemon');
  } finally {
    if (saved === undefined) delete process.env.REFLEX_AGENT_DEVICE_STATE_DIR;
    else process.env.REFLEX_AGENT_DEVICE_STATE_DIR = saved;
  }
}

test('doctor fails only when reflex\'s own daemon is newer than its client', async () => {
  const newer = await doctorWithDaemon('99.0.0');
  assert.equal(newer.ok, false);
  assert.equal(newer.level, 'error');
  assert.match(newer.detail, /newer than reflex's agent-device/);
  assert.match(newer.hint, /kill \d+/);

  const same = await doctorWithDaemon(home.pinnedVersion() || '0.0.1');
  assert.equal(same.ok, true);
  assert.match(same.detail, /reflex's own daemon/);

  const none = await doctorWithDaemon(null);
  assert.equal(none.ok, true);
  assert.match(none.detail, /starts on the next run/);
});

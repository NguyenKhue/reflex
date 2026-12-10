/**
 * daemonHome.js — reflex runs its OWN agent-device daemon.
 *
 * agent-device keeps one daemon per state directory (`~/.agent-device` by default), and a client
 * refuses a daemon NEWER than itself ("refuseNewer"). Reflex pins agent-device in its package.json,
 * while the agent-device CLI and MCP server on the same machine are updated on their own: as soon
 * as one of those started a newer daemon in the shared directory, every reflex run failed until
 * somebody killed it (2026-12-10: reflex on 0.21.20, the MCP server on 0.21.47).
 *
 * A state directory of reflex's own means a daemon of reflex's own version, whatever else runs.
 * The directory is fixed (not per run) because `reflex resume` has to reach the daemon, and the
 * device session, that the stopped run left open. `REFLEX_AGENT_DEVICE_STATE_DIR` moves it;
 * an `AGENT_DEVICE_STATE_DIR` the caller exported on purpose is respected as it is.
 *
 * What this does not separate: the device. agent-device's device claims hold across daemons, so
 * while an agent-device CLI/MCP session holds a phone a reflex run on it fails with DEVICE_IN_USE
 * ("… has an ownership claim that could not be verified"): close that session first (observed on
 * SM-M215F, 2026-12-10, reflex 0.21.20 next to an MCP 0.21.47 session).
 */
/** agent-device's refusal when another session, of any daemon, holds the device. */
const DEVICE_BUSY = /(ownership claim that could not be verified|is owned by session|DEVICE_IN_USE)/i;
const DEVICE_BUSY_HINT = 'another agent-device session (the CLI or MCP server?) holds this device: close it (agent-device close) and run again';
const fs = require('fs');
const os = require('os');
const path = require('path');

const DEFAULT_DIR = path.join(os.homedir(), '.reflex', 'agent-device');
const SHARED_DIR = path.join(os.homedir(), '.agent-device');

function daemonStateDir(env = process.env) {
  return env.REFLEX_AGENT_DEVICE_STATE_DIR || env.AGENT_DEVICE_STATE_DIR || DEFAULT_DIR;
}

/**
 * Point this process (and the daemon it spawns, which inherits the environment) at reflex's state
 * directory. Called before the first agent-device client exists; idempotent.
 */
function useOwnDaemon(env = process.env) {
  const dir = daemonStateDir(env);
  env.AGENT_DEVICE_STATE_DIR = dir;
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** The version of agent-device reflex itself loads (its pinned dependency), or null. */
function pinnedVersion() {
  try {
    const file = path.join(__dirname, '..', '..', 'node_modules', 'agent-device', 'package.json');
    return JSON.parse(fs.readFileSync(file, 'utf8')).version || null;
  } catch (_) {
    return null;
  }
}

function alive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

/** The daemon recorded in a state directory: { version, pid, running } or null when there is none. */
function daemonAt(dir) {
  let info;
  try {
    info = JSON.parse(fs.readFileSync(path.join(dir, 'daemon.json'), 'utf8'));
  } catch (_) {
    return null;
  }
  const pid = Number(info.pid);
  return { version: info.version || null, pid: Number.isInteger(pid) ? pid : null, running: alive(pid) };
}

/** -1 / 0 / 1 for dotted versions; a missing part counts as 0. */
function compareVersions(a, b) {
  const parts = (value) => String(value || '').split('.').map((part) => Number.parseInt(part, 10) || 0);
  const [x, y] = [parts(a), parts(b)];
  for (let index = 0; index < Math.max(x.length, y.length); index += 1) {
    const diff = (x[index] || 0) - (y[index] || 0);
    if (diff) return diff > 0 ? 1 : -1;
  }
  return 0;
}

module.exports = { DEVICE_BUSY, DEVICE_BUSY_HINT, daemonStateDir, useOwnDaemon, pinnedVersion, daemonAt, compareVersions, DEFAULT_DIR, SHARED_DIR };

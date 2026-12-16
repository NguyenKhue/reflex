/**
 * suite.js — `reflex run <folder>`: every plan in a folder, one after another, and one table.
 *
 * What a hand-written batch script did around single runs, built in: the plans run in file-name
 * order on one device; one that ends in a runner error (a daemon that stopped answering, not a
 * verdict) gets reflex's daemon restarted before the next plan, so one wedged session does not
 * fail every plan after it; a plan that stops for the agent has its session closed, because the
 * next plan relaunches the app anyway. Every plan keeps its own report directory; the suite adds
 * `suite.json` and `suite.md` (the table, with the path to each plan's report and failure
 * screenshot) in its own. A device held by another agent-device session stops the suite: the plans
 * after it are listed as skipped instead of failing one by one; a device that dropped off adb is
 * waited for (90 s) before the next plan, and the suite stops when it does not come back.
 *
 * Output contract, as for a single run: one `REFLEX_JSON` line on stdout (the suite summary);
 * the per-plan markers are not printed, their summaries are in the suite's.
 */
const fs = require('fs');
const path = require('path');
const workspace = require('../util/workspace');
const { MARKER } = require('../util/markers');
const { runPlan, stamp, resolvePlanPath } = require('./run');
const home = require('../device/daemonHome');

const PLAN_FILE = /\.plan\.md$/;
const DAEMON_EXIT_WAIT_MS = 5000;
const DEVICE_WAIT_MS = 90000;
/** The device left adb (a loose cable): not the daemon's fault, and every next plan would fail in 0 s. */
const DEVICE_GONE = /(device '[^']*' not found|No Android device with serial|device offline|no devices\/emulators found)/i;

function log(message) {
  process.stderr.write(`[reflex] ${message}\n`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** `*.plan.md` under `dir`, depth first, in file-name order, as paths relative to it. */
function planFiles(dir) {
  const out = [];
  const walk = (at) => {
    const entries = fs.readdirSync(at, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const full = path.join(at, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (PLAN_FILE.test(entry.name)) out.push(path.relative(dir, full));
    }
  };
  walk(dir);
  return out;
}

/** The folder a `run` argument names, or null when it names a file (or nothing). */
function suiteDir(target) {
  if (!target) return null;
  const resolved = resolvePlanPath(target);
  try {
    return fs.statSync(resolved).isDirectory() ? resolved : null;
  } catch (_) {
    return null;
  }
}

/**
 * Stop reflex's own daemon (never the shared one: daemonHome keeps them apart) so the next plan
 * starts a fresh one. Best effort: a daemon that is already gone is the goal.
 */
async function restartOwnDaemon() {
  const daemon = home.daemonAt(home.daemonStateDir());
  if (!daemon || !daemon.running || !daemon.pid) return false;
  try {
    process.kill(daemon.pid, 'SIGTERM');
  } catch (_) {
    return false;
  }
  const end = Date.now() + DAEMON_EXIT_WAIT_MS;
  while (Date.now() < end && (home.daemonAt(home.daemonStateDir()) || {}).running) await sleep(200);
  return true;
}

/** Poll `adb devices` until `serial` (or any device) is listed again; false after `timeoutMs`. */
async function waitForAndroidDevice(serial, timeoutMs = DEVICE_WAIT_MS) {
  const { execFileSync } = require('child_process');
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const listed = execFileSync('adb', ['devices'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000 })
        .split('\n').slice(1).map((line) => line.trim().split(/\s+/)).filter((cols) => cols[1] === 'device').map((cols) => cols[0]);
      if (serial ? listed.includes(serial) : listed.length > 0) return true;
    } catch (_) { /* adb itself restarting */ }
    await sleep(2000);
  }
  return false;
}

/** The first failure screenshot a run left in its report directory, if any. */
function screenshotOf(reportDir) {
  try {
    const dir = path.join(reportDir, 'screenshots');
    const shot = fs.readdirSync(dir).filter((name) => name.endsWith('.png')).sort()[0];
    return shot ? path.join(dir, shot) : null;
  } catch (_) {
    return null;
  }
}

/** One table row from a run's summary: what failed, and where the evidence is. */
function rowOf(file, summary, durationMs) {
  const failedRow = (summary.rows || []).find((row) => row.status !== 'pass');
  const error = summary.error
    || (summary.errors && summary.errors.length ? summary.errors.join('; ') : null)
    || (failedRow && failedRow.error)
    || null;
  const reportDir = summary.reportDir || null;
  // A teardown that could not clean up is not part of any verdict, but the next plan meets its leftovers.
  const teardown = (summary.rows || []).flatMap((row) => row.warnings || []).find((text) => /^teardown /.test(text));
  return {
    plan: summary.plan || path.basename(file).replace(PLAN_FILE, ''),
    file,
    status: summary.status,
    runId: summary.runId || null,
    rows: summary.total ? `${summary.passed}/${summary.total}` : '',
    duration_ms: durationMs,
    error,
    report: summary.report_path || null,
    screenshot: reportDir && summary.status !== 'pass' ? screenshotOf(reportDir) : null,
    ...(summary.status === 'needs_agent' ? { note: 'the suite moved on: run this plan alone to resume from where it stops' } : {}),
    ...(teardown ? { teardown } : {}),
  };
}

const MARK = { pass: '✓', fail: '✗', blocked: '■', needs_agent: '?', error: '!', invalid: '✗', refused: '✗', skipped: '–' };

function seconds(ms) {
  return `${Math.round((Number(ms) || 0) / 1000)}s`;
}

function cell(text) {
  return String(text === null || text === undefined ? '' : text).replace(/\|/g, '\\|').replace(/\s+/g, ' ').slice(0, 160);
}

/** The table, as markdown: what `suite.md` holds and what the terminal shows. */
function tableOf(rows, root) {
  const rel = (file) => (file && root ? path.relative(root, file) : file || '');
  const lines = [
    '| | Plan | Status | Rows | Time | Why | Report | Screenshot |',
    '|---|---|---|---|---|---|---|---|',
  ];
  for (const row of rows) {
    lines.push(`| ${MARK[row.status] || '·'} | ${cell(row.plan)} | ${row.status} | ${row.rows} | ${seconds(row.duration_ms)} | ${cell([row.error || row.note, row.teardown].filter(Boolean).join(' · '))} | ${cell(rel(row.report))} | ${cell(rel(row.screenshot))} |`);
  }
  return lines.join('\n');
}

async function runSuite({
  dir, match, skip, platform, serial, udid, app, screenshots = 'fail', useJev = true, jevThreshold, learn = true,
  maxJevCalls = 30, actor = 'human', deps = {},
} = {}) {
  const startedAt = Date.now();
  const print = deps.print || ((line) => process.stdout.write(`${line}\n`));
  const resetDaemon = deps.resetDaemon || restartOwnDaemon;
  const waitForDevice = deps.waitForDevice || (() => waitForAndroidDevice(serial));
  const runOne = deps.runPlan || runPlan;
  let root = null;
  try { root = workspace.root(); } catch (_) { root = null; }

  // --skip a,b leaves out the plans whose file name contains any of them (a plan that needs what a device lacks).
  const skipped = String(skip || '').split(',').map((item) => item.trim()).filter(Boolean);
  const files = planFiles(dir)
    .filter((file) => !match || file.includes(match))
    .filter((file) => !skipped.some((item) => file.includes(item)));
  const suiteId = `suite_${path.basename(dir)}_${stamp(startedAt)}`;
  const reportDir = path.join(workspace.reportsDir(), suiteId);
  fs.mkdirSync(reportDir, { recursive: true });
  log(`suite ${suiteId} | ${files.length} plan(s) in ${root ? path.relative(root, dir) || '.' : dir}${match ? ` matching "${match}"` : ''}${skipped.length ? `, skipping "${skipped.join('", "')}"` : ''}`);

  // One device session for the whole suite: opening one costs ~6.6 s on SM-M215F (2026-12-10) before
  // the app is even launched, once per plan. Each run gets a view of it whose close() does nothing; a
  // run that errs or gets stuck drops it, so the next plan starts on a new session. Tests pass their own.
  let shared = null;
  let sharedKey = null;
  const dropShared = async () => {
    const old = shared;
    shared = null;
    sharedKey = null;
    if (old) {
      let closed = null;
      try { closed = await old.close(); } catch (_) { /* a dead session is gone already */ }
      // A session left open keeps its claim on the device: the next tool on it is refused (DEVICE_IN_USE).
      if (closed && closed.ok === false) log(`warning: device session ${suiteId} did not close (${closed.error}); close it with agent-device close --session ${suiteId}`);
    }
  };
  const openBackend = deps.openSharedBackend || ((options) => require('../core/builtins').createDefaultRegistry().create('device', 'agent-device', options));
  const createBackend = deps.createBackend || ((options) => {
    const key = JSON.stringify([options.platform, options.serial, options.udid, options.appId]);
    if (!shared || key !== sharedKey) {
      if (shared) dropShared();
      shared = openBackend({ ...options, session: suiteId });
      sharedKey = key;
    }
    const view = Object.create(shared);
    view.close = async () => {};
    return view;
  });

  const rows = [];
  for (const [index, file] of files.entries()) {
    log(`━━ ${index + 1}/${files.length} ${file} ━━`);
    const planStartedAt = Date.now();
    let summary;
    try {
      ({ summary } = await runOne({
        planPath: path.join(dir, file),
        platform, serial, udid, app, screenshots, useJev, jevThreshold, learn, maxJevCalls, actor,
        keepStuckSession: false,
        // The suite prints one marker of its own; each run's summary comes back in its return value.
        deps: { ...deps, createBackend, print: () => {} },
      }));
    } catch (error) {
      summary = { status: 'error', error: error.message || String(error) };
    }
    const row = rowOf(file, summary, Date.now() - planStartedAt);
    rows.push(row);
    if (row.status !== 'pass' && row.status !== 'fail') await dropShared();
    log(`${MARK[row.status] || '·'} ${row.plan}: ${row.status}${row.error ? ` — ${row.error}` : ''}`);
    const skipRest = (why) => {
      for (const rest of files.slice(index + 1)) {
        rows.push({ plan: path.basename(rest).replace(PLAN_FILE, ''), file: rest, status: 'skipped', runId: null, rows: '', duration_ms: 0, error: `not run: ${why}`, report: null, screenshot: null });
      }
    };
    // A device another session holds stays held: every later plan would fail the same way.
    if (summary.deviceBusy) {
      skipRest('the device is held by another session');
      log('stopping: the device is held by another agent-device session');
      break;
    }
    // A device that dropped off adb may come back (a loose cable): wait for it rather than fail the
    // rest in zero seconds each; a restarted daemon would not help.
    if (row.status === 'error' && DEVICE_GONE.test(row.error || '') && index < files.length - 1) {
      log('the device left adb: waiting for it to come back');
      if (await waitForDevice()) {
        log('the device is back: going on');
        continue;
      }
      skipRest('the device did not come back');
      log('stopping: the device did not come back');
      break;
    }
    // A verdict (fail, blocked, needs_agent) says nothing about the daemon; a runner error often
    // does ("Daemon request timed out"): the next plan gets a fresh daemon.
    if (row.status === 'error' && index < files.length - 1) {
      const restarted = await resetDaemon();
      log(restarted ? 'restarted reflex\'s agent-device daemon after the error' : 'no daemon of reflex\'s to restart');
    }
  }

  await dropShared();
  const count = (status) => rows.filter((row) => row.status === status).length;
  const summary = {
    suite: suiteId,
    dir,
    status: rows.length && rows.every((row) => row.status === 'pass') ? 'pass' : (rows.length ? 'fail' : 'empty'),
    total: rows.length,
    passed: count('pass'),
    failed: rows.length - count('pass'),
    duration_ms: Date.now() - startedAt,
    plans: rows,
    reportDir,
    summary_path: path.join(reportDir, 'suite.md'),
  };
  const table = tableOf(rows, root);
  fs.writeFileSync(path.join(reportDir, 'suite.json'), `${JSON.stringify(summary, null, 2)}\n`);
  fs.writeFileSync(summary.summary_path, `# ${suiteId}\n\n${summary.passed}/${summary.total} passed in ${seconds(summary.duration_ms)}\n\n${table}\n`);
  process.stderr.write(`\n${table}\n\n`);
  log(`${summary.passed}/${summary.total} passed — ${summary.summary_path}`);
  print(`${MARKER} ${JSON.stringify(summary)}`);
  return { summary, exitCode: summary.status === 'pass' ? 0 : 1 };
}

module.exports = { runSuite, suiteDir, planFiles, tableOf, restartOwnDaemon, DEVICE_GONE };

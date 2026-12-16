/**
 * suite.test.js — `reflex run <folder>`: every plan in order, one table, one marker; a runner error
 * restarts reflex's daemon before the next plan, a verdict does not.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const workspace = require('../../src/util/workspace');
const { runSuite, suiteDir, planFiles } = require('../../src/runner/suite');
const { runPlan } = require('../../src/runner/run');
const { createScreenDevice } = require('../fixtures/screens');

const FIXTURE = path.join(__dirname, '..', 'fixtures', 'workspace');
const SCREENS = {
  home: ['Acme Example', 'Đăng nhập', 'authState: LOGIN'],
  login: ['Đăng nhập Acme', { label: 'Số điện thoại', editable: true }, 'Tiếp tục'],
  password: ['Nhập mật khẩu'],
};
const MOVES = { home: { 'Đăng nhập': 'login' }, login: { 'Tiếp tục': 'password' } };
const plan = (name, verifyText) => `---
name: ${name}
app: example
goal: "Reach the password screen"
inputs:
  - { name: phone, required: true }
options: { legTimeoutMs: 5000, caseWaitMs: 250, stepTimeoutMs: 2000 }
flow:
  - { at: core/home, to: core/password }
verify:
  - { tool: assert_text, args: { text: "${verifyText}", exact: true, timeout: 5 } }
---
| id | phone |
|---|---|
| a | 0900000005 |
`;

let root;
let suite;
let out;

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'acme-suite-')));
  fs.cpSync(FIXTURE, root, { recursive: true });
  suite = path.join(root, 'plans', 'suite');
  fs.mkdirSync(path.join(suite, 'more'), { recursive: true });
  fs.writeFileSync(path.join(suite, 'b_fails.plan.md'), plan('suite_b', 'Không có ở đây'));
  fs.writeFileSync(path.join(suite, 'a_passes.plan.md'), plan('suite_a', 'Nhập mật khẩu'));
  fs.writeFileSync(path.join(suite, 'more', 'c_passes.plan.md'), plan('suite_c', 'Nhập mật khẩu'));
  fs.writeFileSync(path.join(suite, 'notes.md'), '# not a plan\n');
  workspace.reset();
  workspace.setOverride(root);
  out = '';
});

afterEach(() => workspace.reset());

/** Every plan gets a fresh device on Home; `runPlan` itself is the real one. */
function deps(extra = {}) {
  return {
    createBackend: () => {
      const backend = createScreenDevice({ screens: SCREENS, moves: MOVES, start: 'home' });
      return backend;
    },
    createJev: () => null,
    print: (line) => { out += `${line}\n`; },
    resetDaemon: async () => { throw new Error('a verdict must not restart the daemon'); },
    ...extra,
  };
}

const markers = () => out.split('\n').filter((line) => line.startsWith('REFLEX_JSON ')).map((line) => JSON.parse(line.slice(12)));

test('a folder is a suite; a plan file is not', () => {
  assert.equal(suiteDir('plans/suite'), suite);
  assert.equal(suiteDir('plans/suite/a_passes.plan.md'), null);
  assert.equal(suiteDir('plans/nowhere'), null);
  assert.deepEqual(planFiles(suite), ['a_passes.plan.md', 'b_fails.plan.md', path.join('more', 'c_passes.plan.md')]);
});

test('every plan runs in name order and the suite prints one marker with the table', async () => {
  const { summary, exitCode } = await runSuite({ dir: suite, screenshots: 'none', deps: deps() });

  assert.equal(exitCode, 1);
  assert.equal(summary.status, 'fail');
  assert.deepEqual(summary.plans.map((row) => [row.plan, row.status]), [['suite_a', 'pass'], ['suite_b', 'fail'], ['suite_c', 'pass']]);
  assert.match(summary.plans[1].error, /^verify/);
  assert.ok(summary.plans.every((row) => row.report && fs.existsSync(row.report)), 'each plan keeps its own report');
  const printed = markers();
  assert.equal(printed.length, 1, 'one marker for the whole suite');
  assert.equal(printed[0].suite, summary.suite);
  const table = fs.readFileSync(summary.summary_path, 'utf8');
  assert.match(table, /\| ✗ \| suite_b \| fail \|/);
  assert.match(table, /2\/3 passed/);
});

test('--match keeps only the plans whose path contains the text', async () => {
  const { summary, exitCode } = await runSuite({ dir: suite, match: 'passes', screenshots: 'none', deps: deps() });
  assert.equal(exitCode, 0);
  assert.deepEqual(summary.plans.map((row) => row.plan), ['suite_a', 'suite_c']);
});

test('--skip leaves out every plan whose path contains one of its comma-separated texts', async () => {
  const { summary } = await runSuite({ dir: suite, skip: 'c_, nothing', screenshots: 'none', deps: deps() });
  assert.deepEqual(summary.plans.map((row) => row.plan), ['suite_a', 'suite_b']);
  const both = await runSuite({ dir: suite, match: 'passes', skip: 'a_', screenshots: 'none', deps: deps() });
  assert.deepEqual(both.summary.plans.map((row) => row.plan), ['suite_c']);
});

test('a runner error restarts reflex\'s daemon before the next plan, and the suite goes on', async () => {
  let restarts = 0;
  const { summary } = await runSuite({
    dir: suite,
    screenshots: 'none',
    deps: deps({
      resetDaemon: async () => { restarts += 1; return true; },
      runPlan: async (args) => (args.planPath.endsWith('a_passes.plan.md')
        ? { summary: { status: 'error', plan: 'suite_a', error: 'Daemon request timed out' }, exitCode: 1 }
        : runPlan(args)),
    }),
  });

  assert.equal(restarts, 1);
  assert.deepEqual(summary.plans.map((row) => row.status), ['error', 'fail', 'pass']);
  assert.equal(summary.plans[0].error, 'Daemon request timed out');
});

test('a plan that stops for the agent has its session closed: the next plan relaunches anyway', async () => {
  let closed = 0;
  fs.writeFileSync(path.join(suite, 'a_passes.plan.md'), plan('suite_a', 'Nhập mật khẩu').replace('core/home, to: core/password', 'core/home, to: core/password, intent: "x"'));
  const screens = { ...SCREENS, home: ['Acme Example', 'Đăng nhập ngay', 'authState: LOGIN'] };
  const { summary } = await runSuite({
    dir: suite,
    match: 'a_passes',
    screenshots: 'none',
    deps: deps({
      createBackend: () => {
        const backend = createScreenDevice({ screens, moves: MOVES, start: 'home' });
        const close = backend.close.bind(backend);
        backend.close = async () => { closed += 1; return close(); };
        return backend;
      },
    }),
  });

  assert.equal(summary.plans[0].status, 'needs_agent');
  assert.match(summary.plans[0].note, /run this plan alone to resume/);
  assert.equal(closed, 1);
});

test('a device held by another session stops the suite: the rest is skipped, not failed', async () => {
  let restarts = 0;
  const { summary } = await runSuite({
    dir: suite,
    screenshots: 'none',
    deps: deps({
      resetDaemon: async () => { restarts += 1; return true; },
      runPlan: async () => ({ summary: { status: 'error', plan: 'suite_a', deviceBusy: true, error: 'SM M215F has an ownership claim that could not be verified.' }, exitCode: 1 }),
    }),
  });
  assert.deepEqual(summary.plans.map((row) => row.status), ['error', 'skipped', 'skipped']);
  assert.equal(restarts, 0, 'a held device is not the daemon\'s fault');
});

test('a device that drops off adb is waited for, not restarted around; the suite stops if it stays gone', async () => {
  const gone = { summary: { status: 'error', plan: 'x', error: "Android snapshot helper failed: adb: device 'R58N335663J' not found" }, exitCode: 1 };
  let waits = 0;
  const back = await runSuite({
    dir: suite,
    screenshots: 'none',
    deps: deps({
      waitForDevice: async () => { waits += 1; return true; },
      runPlan: async (args) => (args.planPath.endsWith('a_passes.plan.md') ? gone : runPlan(args)),
    }),
  });
  assert.equal(waits, 1);
  assert.deepEqual(back.summary.plans.map((row) => row.status), ['error', 'fail', 'pass']);

  const lost = await runSuite({
    dir: suite,
    screenshots: 'none',
    deps: deps({ waitForDevice: async () => false, runPlan: async () => gone }),
  });
  assert.deepEqual(lost.summary.plans.map((row) => row.status), ['error', 'skipped', 'skipped']);
  assert.match(lost.summary.plans[1].error, /did not come back/);
});

test('the plans of a suite share one device session; a stuck or erring plan drops it', async () => {
  const opened = [];
  const closed = [];
  const base = deps();
  delete base.createBackend;
  let calls = 0;
  const { summary } = await runSuite({
    dir: suite,
    screenshots: 'none',
    deps: {
      ...base,
      resetDaemon: async () => true,
      openSharedBackend: (options) => {
        const backend = createScreenDevice({ screens: SCREENS, moves: MOVES, start: 'home' });
        const close = backend.close.bind(backend);
        backend.close = async () => { closed.push(options.session); return close(); };
        opened.push(options.session);
        return backend;
      },
      // a passes, b errs, c passes: b drops the session, c opens a new one.
      runPlan: async (args) => {
        calls += 1;
        const backend = args.deps.createBackend({ platform: 'android', serial: 'S', appId: 'dev.example' });
        await backend.close();
        if (calls === 2) throw new Error('Daemon request timed out');
        return { summary: { status: 'pass', rows: [] } };
      },
    },
  });
  assert.deepEqual(summary.plans.map((row) => row.status), ['pass', 'error', 'pass']);
  assert.equal(opened.length, 2, 'a and b share one session, c gets a new one');
  assert.ok(opened.every((name) => name === summary.suite), 'named after the suite');
  assert.equal(closed.length, 2, 'closed once after the error and once at the end, never by a run');
});

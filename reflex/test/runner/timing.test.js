/** timing.test.js — backend calls are counted and timed per method, raw snapshots apart. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { timeBackend, describeTiming } = require('../../src/runner/timing');

test('counts and times every call, keeps raw snapshots apart, survives a throwing call', async () => {
  const backend = {
    async snapshot() { await new Promise((resolve) => setTimeout(resolve, 5)); return { nodes: [] }; },
    async press() { throw new Error('gone'); },
    meta() { return {}; },
  };
  const timing = timeBackend(backend);
  await backend.snapshot();
  await backend.snapshot({ raw: true });
  await assert.rejects(backend.press({}), /gone/);
  const report = timing.report();
  assert.equal(report.snapshot.calls, 1);
  assert.equal(report['snapshot(raw)'].calls, 1);
  assert.equal(report.press.calls, 1);
  assert.ok(report.snapshot.ms >= 4);
  assert.match(describeTiming(report), /snapshot 1× \d+\.\ds \(max \d+\.\ds\)/);
  assert.equal(typeof backend.meta, 'function');
});

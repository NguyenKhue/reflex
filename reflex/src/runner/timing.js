/**
 * timing.js — where a run's wall time goes on the device side.
 *
 * Every backend call (snapshot, press, swipe, scroll, open, …) is timed and counted, so a slow plan
 * says whether it waited on the device (snapshots, settles) or on itself. The totals land in the run
 * summary as `deviceTime` and in the run log as one line; they cost a Date.now() per call.
 */
const TIMED = ['open', 'resetApp', 'snapshot', 'press', 'fill', 'swipe', 'scroll', 'back', 'keyboard', 'screenshot', 'readLogcat'];

function timeBackend(backend) {
  const totals = new Map();
  for (const name of TIMED) {
    const original = backend[name];
    if (typeof original !== 'function') continue;
    backend[name] = async function timed(...args) {
      let key = name === 'snapshot' && args[0] && args[0].raw ? 'snapshot(raw)' : name;
      if (process.env.REFLEX_PROFILE_CALLERS && name === 'snapshot') {
        const frame = String(new Error().stack).split('\n').slice(2).find((line) => !line.includes('timing.js')) || '';
        key += ` ← ${(/at (?:async )?([\w.<>]+)/.exec(frame) || [])[1] || '?'} ${(/(\w+\.js:\d+)/.exec(frame) || [])[1] || ''}`;
      }
      const startedAt = Date.now();
      try {
        return await original.apply(this, args);
      } finally {
        const entry = totals.get(key) || { calls: 0, ms: 0, maxMs: 0 };
        const ms = Date.now() - startedAt;
        entry.calls += 1;
        entry.ms += ms;
        entry.maxMs = Math.max(entry.maxMs, ms);
        totals.set(key, entry);
      }
    };
  }
  return {
    /** -> { snapshot: { calls, ms, maxMs }, … }, slowest total first. */
    report() {
      return Object.fromEntries([...totals.entries()].sort((a, b) => b[1].ms - a[1].ms));
    },
  };
}

/** "snapshot 41× 62.3s (max 4.1s) · press 18× 21.0s …" */
function describeTiming(report) {
  return Object.entries(report)
    .map(([name, entry]) => `${name} ${entry.calls}× ${(entry.ms / 1000).toFixed(1)}s (max ${(entry.maxMs / 1000).toFixed(1)}s)`)
    .join(' · ');
}

module.exports = { timeBackend, describeTiming };

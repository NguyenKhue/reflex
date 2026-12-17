/**
 * seen.js — what each screen looked like the last times a run actually arrived on it, and what
 * `plan validate` learns from that before any device is touched.
 *
 * Two plan bugs only ever showed up mid-run (ClamTone on the M21, 2026-12):
 *  - two screens matched the same real screen (Listen and the player, Sleep and a night, Journal and
 *    the report), so a leg was driven from the wrong one until a `noneText` was added by hand;
 *  - a plan walked to a screen the app does not have ("Text size"), and validate could not tell.
 * Both are answerable from a few real snapshots per screen, so every arrival records one.
 *
 * The samples are a per-machine ledger like the case stats (`<workspace>/.agentic/seen.json`,
 * gitignored): screen texts change from run to run (timers, dates), which would rewrite committed
 * files on every run, and they may carry what the app shows about its user. Only public texts and
 * test ids are kept — never an editable field's value — and they pass through the run's redaction.
 */
const fs = require('fs');
const path = require('path');
const { visibleTexts, foldText } = require('../device/screenState');
const { identifyScreen } = require('./identify');
const { matchWhen, screenIndex } = require('./match');
const { candidateScreens } = require('./store');

const SEEN_FILE = path.join('.agentic', 'seen.json');
/** Distinct samples kept per screen, newest first. */
const MAX_SAMPLES = 5;
/** Texts kept per sample: enough to identify a screen, not a transcript of it. */
const MAX_TEXTS = 80;

function seenFileOf(workspaceRoot) {
  return path.join(workspaceRoot, SEEN_FILE);
}

/** A missing or unreadable ledger is an empty one. */
function readLedger(file) {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' && parsed.apps && typeof parsed.apps === 'object' ? parsed : { version: 1, apps: {} };
  } catch (_) {
    return { version: 1, apps: {} };
  }
}

/** The public texts and test ids of a snapshot, redacted: what a sample keeps. */
function sampleOf(snapshot, { redact = (text) => text } = {}) {
  const texts = visibleTexts(snapshot).map((text) => redact(text)).filter(Boolean).slice(0, MAX_TEXTS);
  const ids = [...new Set(((snapshot && snapshot.nodes) || []).map((node) => node.identifier).filter(Boolean).map(String))];
  return { texts, ids };
}

/** Same texts, same ids: the same sample, whatever order they came in. */
function sampleKey(sample) {
  return JSON.stringify([[...sample.texts].map(foldText).sort(), [...sample.ids].map(foldText).sort()]);
}

/**
 * Remember that `screenId` of `app` looked like `snapshot`. Newest first, at most MAX_SAMPLES distinct
 * ones; seeing the same screen again only refreshes its date. Never throws: a ledger that cannot be
 * written costs the next validate a check, not the run.
 */
function recordSeen(workspaceRoot, app, screenId, snapshot, { redact, now = new Date() } = {}) {
  try {
    const sample = sampleOf(snapshot, { redact });
    if (!sample.texts.length && !sample.ids.length) return false;
    const file = seenFileOf(workspaceRoot);
    const ledger = readLedger(file);
    const screens = ledger.apps[app] || (ledger.apps[app] = {});
    const key = sampleKey(sample);
    const kept = (screens[screenId] || []).filter((item) => sampleKey(item) !== key);
    screens[screenId] = [{ ...sample, at: now.toISOString() }, ...kept].slice(0, MAX_SAMPLES);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(ledger, null, 2)}\n`);
    fs.renameSync(tmp, file);
    return true;
  } catch (_) {
    return false;
  }
}

/** -> Map<screenId, sample[]> for one app (empty when this machine never ran it). */
function readSeen(workspaceRoot, app) {
  const screens = readLedger(seenFileOf(workspaceRoot)).apps[app] || {};
  return new Map(Object.entries(screens).filter(([, samples]) => Array.isArray(samples) && samples.length));
}

/** A sample as the snapshot shape identify reads: one node per text, one per test id. */
function asSnapshot(sample) {
  return {
    nodes: [
      ...(sample.texts || []).map((text) => ({ text })),
      ...(sample.ids || []).map((identifier) => ({ identifier })),
    ],
  };
}

/** The first of `texts` (an identify condition list) that this sample shows, for the message. */
function matchedText(sample, when) {
  const index = screenIndex(asSnapshot(sample));
  for (const key of ['allText', 'anyText']) {
    for (const text of ((when && when[key]) || []).flat()) {
      const wanted = foldText(text);
      if (index.texts.some((shown) => shown.includes(wanted))) return text;
    }
  }
  for (const id of (when && when.anyId) || []) if (index.ids.has(foldText(id))) return id;
  return null;
}

const day = (sample) => String(sample.at || '').slice(0, 10) || 'unknown date';

/**
 * Warnings for `plan` from the samples this machine recorded:
 *  - a screen a leg names that no run ever arrived on (its identify is unchecked, or the screen does
 *    not exist in the app);
 *  - a real sample of a leg's screen that, among the screens that leg considers, identifies as
 *    another screen, as a tie, or as nothing at all.
 * Warnings and not errors: the ledger is per machine, and a new screen is written before its first run.
 */
function checkSeen(plan, store, seen) {
  const warnings = [];
  if (!store || !seen) return warnings;
  const legs = [
    ...(plan.flow || []).map((leg, index) => ({ leg, label: `flow leg ${index + 1}` })),
    ...((plan.teardown && plan.teardown.flow) || []).map((leg, index) => ({ leg, label: `teardown leg ${index + 1}` })),
  ].filter(({ leg }) => leg && store.screens.has(leg.at) && store.screens.has(leg.to));
  if (!legs.length) return warnings;

  if (!seen.size) {
    warnings.push(`no screen of "${plan.app}" has been seen by a run on this machine yet: identify blocks are checked against real screens once a run has passed through them`);
    return warnings;
  }

  const unseen = new Set();
  for (const { leg } of legs) for (const id of [leg.at, leg.to]) if (!seen.has(id)) unseen.add(id);
  for (const id of unseen) {
    warnings.push(`screen "${id}" has never been reached by a run on this machine: check it exists in the app and that its identify matches it (run a plan through it, or reflex_screen_identify on the device)`);
  }

  const reported = new Set();
  for (const { leg, label } of legs) {
    const candidates = candidateScreens(store, leg);
    for (const id of new Set([leg.at, leg.to])) {
      for (const sample of seen.get(id) || []) {
        const { id: winner, ambiguous } = identifyScreen(asSnapshot(sample), store, candidates);
        if (winner === id) continue;
        let message;
        if (ambiguous.length) {
          message = `a real "${id}" screen (seen ${day(sample)}) is a tie between ${[...ambiguous].sort().join(', ')}: give "${id}" a more specific identify, or the others a noneText`;
        } else if (winner) {
          const why = matchedText(sample, store.screens.get(winner).identify);
          message = `a real "${id}" screen (seen ${day(sample)}) is identified as "${winner}"${why ? ` (it shows "${why}")` : ''}: add a noneText to "${winner}" or make "${id}"'s identify more specific`;
        } else if (!matchWhen(screenIndex(asSnapshot(sample)), store.screens.get(id).identify)) {
          message = `"${id}"'s identify no longer matches a real "${id}" screen (seen ${day(sample)}): the app's copy may have changed`;
        } else {
          continue;
        }
        const key = `${id}|${message.replace(/\(seen [^)]*\)/, '')}`;
        if (reported.has(key)) continue;
        reported.add(key);
        warnings.push(`${label} (${leg.at} → ${leg.to}): ${message}`);
      }
    }
  }
  return warnings;
}

module.exports = { recordSeen, readSeen, checkSeen, sampleOf, seenFileOf, MAX_SAMPLES };

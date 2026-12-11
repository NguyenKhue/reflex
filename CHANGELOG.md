# Changelog

All notable changes to reflex. Versions follow `docs/reflex/VERSIONING.md` (semver, `0.x` until the plugin contracts freeze).

## Unreleased

### Added
- **Licence: Apache-2.0** (`LICENSE`, `NOTICE`, `"license"` in `reflex/package.json`).
- **`teardown`** in a plan: legs that run after every row, whatever its verdict (a bare list, or `{ launch, flow }` with `launch` defaulting to `relaunch`). It runs after the failure screenshot and never changes the verdict: a teardown that cannot finish, or one of whose steps failed (an `at == to` cleanup leg "arrives" either way), is a warning in the run summary's row and in the suite table. A row that stops for the agent keeps its screen; the resumed run ends with the teardown (in a suite, which closes the stuck session and moves on, the teardown runs right away). A teardown leg that enters credentials makes the plan sensitive.
- **`reflex run <folder>`**: every `*.plan.md` in the folder (recursively, in file-name order), `--match` to filter, one pass/fail table with each plan's report and failure screenshot (`reports/suite_*/suite.md`, `suite.json`) and one `REFLEX_JSON` marker. A plan that ends in a runner error gets reflex's daemon restarted before the next one; a device that dropped off adb is waited for (90 s) instead, and the suite stops when it does not come back; a plan that stops for the agent has its session closed (the next plan relaunches the app).
- **Real screens behind `plan validate`**: every leg that arrives records what its screen showed (public texts and test ids, redacted, never a field's value; 5 distinct samples per screen) in `<workspace>/.agentic/seen.json`, a per-machine ledger like the case stats. `plan validate` then warns when a real snapshot of a leg's screen is identified as another screen, as a tie, or no longer matches its own identify (copy that changed), and names any screen no run on this machine ever reached (a screen the app does not have, or an unchecked identify). Warnings, not errors: the ledger is per machine and a new screen is written before its first run. `--no-learn` records nothing.
- **The app's own copy by key**: `reflex strings import <app> <dir>` reads every `values*/strings.xml` of an app checkout (Android resources or Compose Multiplatform `composeResources`, build output skipped) into `screens/<app>/_app/strings.yml`. Plans (`flow`, `teardown`, `verify`) and `identify` blocks write `"@string/<key>"` for the list of that string in every language, default first (spliced into a surrounding list), instead of spelling each language by hand. A key two modules define differently is kept as `<module>:<key>`; a format string, an unknown key or a missing `strings.yml` is a load error that names the fix. `normal.yml` and `exceptions.yml` keep plain texts, since the learner rewrites them. `screen capture` writes the reference for a text exactly one key owns. ClamTone's plans and screens use it (79 pairs).
- **`within: <test id>`** on `tap_text`, `tap_within` and `swipe_within`: only matches inside an element carrying that test id count (Compose's tag exposed with `testTagsAsResourceId`, or an Android view id `<package>:id/<tag>`), so a name shown both on a card and on a list row picks the row by its tag instead of an `index` that breaks when the layout changes. ClamTone tags its now-playing card (`listen_hero`) and its saved mix rows (`saved_mix`); the saved-mix plan uses `within: saved_mix` instead of `index: -1`.
- **Device settings put back after a run**: an Android run reads ten settings when its session opens (status-bar demo mode, stay-awake, screen timeout, font scale, the three animation scales, show touches, auto-rotate, the default keyboard) and, when it ends, restores each one that changed to the value it found; one that was unset is deleted again. The summary lists them (`deviceSettingsRestored`). Only real agent-device sessions; nothing else is touched.
- **`deviceTime` in every run**: each backend call (snapshot, press, swipe, scroll, open, …) is counted and timed; the summary carries the totals and the run log prints one line, so a slow plan shows whether it waited on the device or on reflex.
- **`teardown.when: not_pass`**: the teardown runs only after a row that did not pass, for a plan whose own flow already undoes what it made and checks it. ClamTone's saved-mix plan uses it: 151 s → 131 s.

### Fixed
- **A suite's plans share one device session** (named after the suite): opening one cost ~6.6 s per plan on SM-M215F before the app was even launched. Each run gets a view whose close() does nothing; a run that errs or gets stuck drops the session, so the next plan opens a new one, and the suite closes it at the end. ClamTone suite: 764 s → 621 s, 17/17 (1069 s at the start of this round of work).
- **Relaunching the app a session already opened goes through adb** (`am force-stop` + `am start -W` on its launcher activity): it returns at the first frame, 3.3 s for ClamTone on SM-M215F where the client's relaunch took 5.6-6.9 s. Any doubt (no launcher activity, a start that does not say `Status: ok`) falls back to the client. ClamTone suite: 22 opens, 144 s → 131 s.
- **A settle that never comes is no longer waited for**: after two settling actions in a row report `settled: false` (a UI with ambient motion; on SM-M215F agent-device got one capture in its 2 s budget), the backend stops asking for a settle and pauses 300 ms instead, trying a real settle again every eighth action.
- **A case whose steps all ran but left the screen unchanged runs once more** before it is blamed: the tap most likely landed while the previous screen was going away (ClamTone's Back while the Save sheet was closing). ClamTone suite: 873 s → 764 s, 17/17.
- **The screen a case landed on is not read again**: the wait after a case already took that snapshot, so the next turn of the leg reuses it (when under 1.5 s old) instead of taking another. ClamTone suite: 605 → 521 snapshots, 902 s → 873 s, 17/17. `REFLEX_PROFILE_CALLERS=1` splits the snapshot timing by caller.
- **A press waits at most 2 s for a quiet UI** (was the 8 s action timeout; `REFLEX_SETTLE_TIMEOUT_MS` or `settleTimeoutMs` overrides it). An app with ambient motion is never quiet: every press on ClamTone's Listen waited ~6 s for its wave to rest. The whole ClamTone suite on SM-M215F: 1069 s → 902 s, 17/17 both times.
- A best-effort adb command that fails (granting `POST_NOTIFICATIONS` on Android 12) no longer prints a Java stack trace into the run log.
- A screen read through the uiautomator fallback (a system window in front) is not recorded as a sample of the screen it arrived on: its tree is not the one identify blocks are written against. `workspace/AGENTS.md` now names reflex's snapshot as the one way to look at a screen.
- A leg whose own `steps` were swallowed by an overlay (the exception rule closed it, the app is still on `at`) runs those steps once more instead of falling through to the decider or `needs_agent`. Not for an `at == to` leg. Found on ClamTone: an AdMob debug overlay took the tap that opened the player.
- Reflex runs its **own agent-device daemon** in `~/.reflex/agent-device` (`REFLEX_AGENT_DEVICE_STATE_DIR` moves it): a newer daemon started by the agent-device CLI or MCP server in `~/.agent-device` no longer gets every run refused. `doctor` reports both daemons and fails only when reflex's own daemon is newer than its client. The device itself is still held by one session at a time (agent-device's claims hold across daemons): a run on a device another session holds fails with `DEVICE_IN_USE` and a hint, and a suite stops there, listing the rest as skipped.

### Changed

- `agent-device` pinned at 0.21.48 (was 0.21.20), the newest release on 2026-12-10. Reflex keeps its own daemon, so a different agent-device CLI or MCP server version (0.21.47 here) no longer blocks runs. Stop reflex's daemon before changing `node_modules`, not after: a running 0.21.20 daemon that loses its files mid-shutdown dies without clearing its record, and 0.21.48 then refuses the directory ("Daemon registration ownership could not be verified") until the dead daemon's `daemon.json`/`daemon.lock` are moved aside.
- Two changes 0.21.48 needs, found on the first live run (neither is in its release notes): a pinned ref is now spelled `@e12-s3` (the old `@e12~s3` is refused, so every tap failed), and a press waits for its target to stop moving and refuses one that never does — reflex then presses the centre of the node's box from the snapshot it just read (ClamTone's animated now-playing card). Measured on the M21 after the bump: the four `--match pa` plans took 41–52 s each (96–195 s on 0.21.20), the saved-mix plan 170 s (319 s).

## 0.5.0 — 2026-10-06 (Phases 1–6)

### Fixed
- The leg loop no longer wanders: it tries a one-hop case that does not go straight to the destination only when the known cases can still reach the destination from there. Before, a leg with no known route walked through unrelated tabs and stopped far from where it started (found on ClamTone).
- `doctor` no longer asks for an OTP token.

### Removed (Phase 6, decision D12 — a hard cut)
- Everything of the app this project was derived from: its knowledge, plans, reports, docs, the OTP service client (`otp:uat-api` is no longer registered; a run that needs an OTP passes an `otp` plugin), the legacy bin alias, manifest name, environment names, marker, state folder and pointer folder. Fixtures and examples use a fictional brand. A scanner rule keeps the old name out.


### Added
- **Plugin architecture** (Phase 1): contracts and a registry for `device`, `decider`, `account`, `otp`, `reporter`, `extractor`; Jev behind the `decider` contract; env-based account provider (`REFLEX_TEST_*`, `LEGACY_TEST_*` as fallback);
  OTP and report upload/chat as plugins; the tool is `reflex` (package `reflex-test`), with `old-tool` kept as an alias; marker `REFLEX_JSON` (the old `the old marker name` is still parsed).
- **Measure and protect learning** (Phase 2): run ledger (`.agentic/runs.jsonl`) and `reflex stats`; `reflex knowledge review`; popup-vs-error fixtures; error-looking dialogs are never learned as dismiss rules.
- **Second app and system windows** (Phase 3): `reflex app init`; the Android Settings app as a second, unrelated app; a `uiautomator` fallback for windows agent-device cannot see (share sheet, permission dialogs); `docs/reflex/ADD_AN_APP.md`.
- **Supervised recovery** (Phase 4): sensitive-leg analysis, the tool-enforced agent boundary (`--agent`, MCP), handoff documents, knowledge snapshot/diff/restore, `reflex supervise [approve|reject|status]`; `docs/reflex/SUPERVISION.md`.
- **Hygiene and versioning** (Phase 5): `reflex hygiene scan` with generic and per-project rules; `reflex version`; a contract version checked when a plugin declares one; plugin type declarations (`types/plugins.d.ts`) and `npm run typecheck`.

### Changed
- No internal host is a default in code any more: the OTP service URL and the report upload endpoint come from the environment or the manifest only; the HTML report header/footer and logo come from `report.brand` (neutral by default).
- The shared test account was removed from the workspace manifest; put your own in `.env`.
- Real-looking phone numbers in tests and old documents were replaced by obvious fakes.
- `agent-device` pinned at 0.21.20 (was 0.21.12).

### Deprecated (still working; removal is announced in a later minor release)
- `LEGACY_TEST_*` environment names, `LEGACY_PROJECT_DIR` / `LEGACY_JS_REPO` / `LEGACY_HOME`, the `old-tool` bin, `legacy.workspace.json`, the `the old marker name` marker, `~/.legacy/…`, the `legacy-state` state folder.

#!/bin/sh
# Seed one ended night for SL-03 (the morning summary) into a DEBUG ClamTone's own database, so the
# `sleep_morning` plan (plans/clamtone_seeded/) can run without touching the device clock. Usage: morning_night.sh <adb serial>
#
# The night starts at 02:00 today (the small hours count as a night) and ended at 06:00 after 60 minutes of
# sound; SL-03 shows from 04:00 to 14:59 on its morning. Every other sleep_session row is deleted, because the
# app summarises only the latest night. Debug builds only (run-as); test data only.
set -eu
SERIAL="${1:?usage: morning_night.sh <adb serial>}"
PKG=dev.lowtide.clamtone
ADB="adb -s $SERIAL"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

HOUR=$($ADB shell date +%H | tr -d '\r')
if [ "$HOUR" -lt 4 ] || [ "$HOUR" -gt 14 ]; then
  echo "SL-03 shows only from 04:00 to 14:59 device time (it is ${HOUR}h): run later" >&2
  exit 2
fi
TODAY=$($ADB shell date +%Y-%m-%d | tr -d '\r')
TZ_NAME=$($ADB shell getprop persist.sys.timezone | tr -d '\r')
START_MS=$(TZ="$TZ_NAME" python3 -c "import time,datetime as d;print(int(time.mktime(d.datetime.strptime('$TODAY 02:00','%Y-%m-%d %H:%M').timetuple())*1000))")
END_MS=$((START_MS + 4 * 3600 * 1000))

$ADB shell am force-stop $PKG
for f in clamtone.db clamtone.db-wal clamtone.db-shm; do
  $ADB exec-out run-as $PKG cat "databases/$f" > "$WORK/$f" 2>/dev/null || rm -f "$WORK/$f"
  [ -s "$WORK/$f" ] || rm -f "$WORK/$f"
done
[ -f "$WORK/clamtone.db" ] || { echo "no clamtone.db: open the app once first" >&2; exit 1; }

sqlite3 "$WORK/clamtone.db" >/dev/null <<SQL
DELETE FROM sleep_session;
INSERT INTO sleep_session (startedAtEpochMs, mixName, timerMinutes, fadeSeconds, fadeStartedAtEpochMs, endedAtEpochMs, listenedSeconds, endReason, summarySeen)
VALUES ($START_MS, 'Night rain', 240, 1200, $((END_MS - 1200 * 1000)), $END_MS, 3600, 'Timer', 0);
PRAGMA wal_checkpoint(TRUNCATE);
PRAGMA journal_mode=DELETE;
SQL

$ADB push "$WORK/clamtone.db" /data/local/tmp/clamtone.db >/dev/null
$ADB shell "run-as $PKG sh -c 'cat /data/local/tmp/clamtone.db > databases/clamtone.db && rm -f databases/clamtone.db-wal databases/clamtone.db-shm'"
$ADB shell rm -f /data/local/tmp/clamtone.db
echo "seeded: night $TODAY 02:00-06:00 ($TZ_NAME), 60 min, not summarised"

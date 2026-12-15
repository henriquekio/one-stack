#!/usr/bin/env bash
# Creates a temp run folder for ac-to-playwright and writes its playwright.config.ts.
# Prints the run folder path. All runner output (results, traces, reports, timing) stays inside it.
#
# Usage: new-run.sh --specs <abs spec dir> --base-url <origin> [--device "Pixel 7"] [--color-scheme dark|light]
#                   [--locale pt-BR] [--storage-state <abs file>] [--workers 2] [--record] [--dir <parent folder>]
# --record: video for every test and no traces (the visual-test workflow adds per-step screenshots with recorder.cjs).
# --dir:    create the run folder inside this folder instead of the system temp folder.
set -euo pipefail
SPECS="" BASE="" DEVICE="Desktop Chrome" SCHEME="light" LOCALE="en-US" STATE="" WORKERS=2 RECORD="" PARENT=""
while [ $# -gt 0 ]; do
  case "$1" in
    --specs) SPECS="$2";; --base-url) BASE="$2";; --device) DEVICE="$2";; --color-scheme) SCHEME="$2";;
    --locale) LOCALE="$2";; --storage-state) STATE="$2";; --workers) WORKERS="$2";;
    --dir) PARENT="$2";;
    --record) RECORD=1; shift; continue;;
    *) echo "unknown option $1" >&2; exit 2;;
  esac
  shift 2
done
[ -n "$SPECS" ] && [ -n "$BASE" ] || { echo "--specs and --base-url are required" >&2; exit 2; }
if [ -n "$PARENT" ]; then mkdir -p "$PARENT"; RUN=$(mktemp -d "$PARENT/run.XXXXXX"); else RUN=$(mktemp -d -t one-plugin-ac); fi
TRACE_LINES="    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',"
[ -n "$RECORD" ] && TRACE_LINES="    trace: 'off',
    screenshot: 'off',
    video: 'on',"
STATE_LINE=""
[ -n "$STATE" ] && STATE_LINE="    storageState: '$STATE',"
cat > "$RUN/playwright.config.ts" <<CFG
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '$SPECS',
  outputDir: '$RUN/test-results',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  workers: $WORKERS,
  reporter: [
    ['list'],
    ['json', { outputFile: '$RUN/results.json' }],
    ['html', { outputFolder: '$RUN/report', open: 'never' }],
  ],
  use: {
    ...devices['$DEVICE'],
    baseURL: '$BASE',
    colorScheme: '$SCHEME',
    locale: '$LOCALE',
$STATE_LINE
$TRACE_LINES
  },
});
CFG
echo "$RUN"

#!/usr/bin/env bash
# Creates a temp run folder for ac-to-playwright and writes its playwright.config.ts.
# Prints the run folder path. All runner output (results, traces, reports, timing) stays inside it.
#
# Usage: new-run.sh --specs <abs spec dir> --base-url <origin> [--device "Pixel 7"] [--color-scheme dark|light]
#                   [--locale pt-BR] [--storage-state <abs file>] [--workers 2]
set -euo pipefail
SPECS="" BASE="" DEVICE="Desktop Chrome" SCHEME="light" LOCALE="en-US" STATE="" WORKERS=2
while [ $# -gt 0 ]; do
  case "$1" in
    --specs) SPECS="$2";; --base-url) BASE="$2";; --device) DEVICE="$2";; --color-scheme) SCHEME="$2";;
    --locale) LOCALE="$2";; --storage-state) STATE="$2";; --workers) WORKERS="$2";;
    *) echo "unknown option $1" >&2; exit 2;;
  esac
  shift 2
done
[ -n "$SPECS" ] && [ -n "$BASE" ] || { echo "--specs and --base-url are required" >&2; exit 2; }
RUN=$(mktemp -d -t one-plugin-ac)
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
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
CFG
echo "$RUN"

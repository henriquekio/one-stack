#!/usr/bin/env bash
# Installs the plugin's Playwright runner into the plugin data folder.
# Runs on SessionStart; only does work when runner/package.json changed.
# Never downloads browsers (the skill asks the user first) and never fails the session.
set -u
ROOT="${CLAUDE_PLUGIN_ROOT:?}"
DATA="${CLAUDE_PLUGIN_DATA:?}"
SRC="$ROOT/runner/package.json"
DEST="$DATA/package.json"

command -v npm >/dev/null 2>&1 || exit 0
mkdir -p "$DATA"
if [ -f "$DEST" ] && cmp -s "$SRC" "$DEST" && [ -x "$DATA/node_modules/.bin/playwright" ]; then
  exit 0
fi
cp "$SRC" "$DEST"
npm install --prefix "$DATA" --no-audit --no-fund --silent >/dev/null 2>&1 || rm -f "$DEST"
exit 0

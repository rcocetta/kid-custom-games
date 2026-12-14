#!/usr/bin/env bash
# Run the checks. Usage: ./test.sh [--browser]   (SLOW=1 ./test.sh for the long CPU tests)
set -euo pipefail
cd "$(dirname "$0")"
node tests/lint.mjs
node --test '*/test/*.test.js'
if [[ " $* " == *" --browser "* ]]; then
  ./build.sh >/dev/null
  (cd tests/browser && npm ci --silent && node smoke.mjs)
fi

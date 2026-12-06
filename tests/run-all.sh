#!/bin/bash
# Run every Playwright test against a local server of the repo root.
# Usage: bash tests/run-all.sh [base-url]   (default http://127.0.0.1:8765/; start the server first)
cd "$(dirname "$0")/.." || exit 1
BASE="${1:-http://127.0.0.1:8765/}"
fail=0
for f in tests/*.js tests/regression/*.js; do
  out=$(timeout 900 node "$f" "$BASE" 2>&1); rc=$?
  p=$(printf '%s\n' "$out" | grep -cE '(^|\s)PASS ')
  fl=$(printf '%s\n' "$out" | grep -cE '(^|\s)FAIL ')
  echo "$f rc=$rc PASS=$p FAIL=$fl"
  if [ $rc -ne 0 ] || [ "$fl" -ne 0 ]; then fail=1; printf '%s\n' "$out" | grep -E '(^|\s)FAIL |Error' | head -5; fi
done
[ $fail -eq 0 ] && echo "RESULT: ALL PASS" || { echo "RESULT: FAILURES"; exit 1; }

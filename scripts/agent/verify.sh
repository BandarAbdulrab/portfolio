#!/usr/bin/env bash
# Single deterministic verification gate for Linux/macOS/CI
# (Gitleaks + Biome Lint + Astro/TS Typecheck + Vitest + Build + Playwright/Axe/CSP).
set -uo pipefail
export ASTRO_TELEMETRY_DISABLED=1

FAILED=0

run_check() {
  local label="$1"
  shift
  echo ""
  echo "=== [VERIFY] $label ==="
  if "$@"; then
    echo "[PASS] $label"
  else
    echo "[FAIL] $label"
    FAILED=1
  fi
}

if command -v gitleaks >/dev/null 2>&1; then
  run_check "Gitleaks Secret Scan" gitleaks detect --no-git --source . --redact
fi

if [ -f "package.json" ]; then
  RUNNER="npm"
  [ -f "pnpm-lock.yaml" ] && RUNNER="pnpm"
  [ -f "bun.lockb" ] && RUNNER="bun"

  if [ ! -d "node_modules" ]; then
    if [ "$RUNNER" = "pnpm" ]; then
      run_check "Install JS deps" pnpm install --frozen-lockfile
    elif [ -f "package-lock.json" ]; then
      run_check "Install JS deps" npm ci --ignore-scripts
    fi
  fi

  if grep -q '"lint"' package.json; then
    run_check "JS/TS Lint" "$RUNNER" run lint
  fi
  if grep -q '"typecheck"' package.json; then
    run_check "TypeScript & Astro Typecheck" "$RUNNER" run typecheck
  elif [ -f "tsconfig.json" ]; then
    run_check "tsc --noEmit" npx tsc --noEmit
  fi
  if grep -q '"test"' package.json; then
    run_check "Unit, Build, Dist & E2E Tests" "$RUNNER" test
  fi
  if [ -f "scripts/check-budgets.mjs" ] && grep -q '"check:budgets"' package.json; then
    run_check "Client JS Performance Budget" "$RUNNER" run check:budgets
  fi
fi

if [ "$FAILED" -ne 0 ]; then
  echo ""
  echo "[VERIFY FAILED] Fix failures above before merging."
  exit 1
fi

echo ""
echo "[VERIFY PASSED] All deterministic checks are green."
exit 0

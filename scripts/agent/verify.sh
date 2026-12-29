#!/usr/bin/env bash
# Single deterministic verification gate for Linux/macOS/CI (Secrets + Lint + Typecheck + Tests).
set -uo pipefail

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

  if [ "$RUNNER" = "pnpm" ]; then
    run_check "Install JS deps" pnpm install --frozen-lockfile
  elif [ -f "package-lock.json" ]; then
    run_check "Install JS deps" npm ci --ignore-scripts
  fi

  if grep -q '"lint"' package.json; then
    run_check "JS/TS Lint" "$RUNNER" run lint
  fi
  if grep -q '"typecheck"' package.json; then
    run_check "JS/TS Typecheck" "$RUNNER" run typecheck
  elif [ -f "tsconfig.json" ]; then
    run_check "tsc --noEmit" npx tsc --noEmit
  fi
  if grep -q '"test"' package.json; then
    run_check "JS/TS Tests" "$RUNNER" test
  fi
fi

if [ -f "pyproject.toml" ] || [ -f "requirements.txt" ]; then
  command -v ruff >/dev/null 2>&1 && run_check "Ruff Lint" ruff check .
  if command -v ty >/dev/null 2>&1; then
    run_check "Python Typecheck (ty)" ty check
  elif command -v pyright >/dev/null 2>&1; then
    run_check "Python Typecheck (pyright)" pyright
  fi
  command -v pytest >/dev/null 2>&1 && run_check "Pytest" pytest
fi

if [ -f "go.mod" ]; then
  command -v golangci-lint >/dev/null 2>&1 && run_check "golangci-lint" golangci-lint run
  run_check "Go Test" go test ./...
fi

if [ -f "Cargo.toml" ]; then
  run_check "Cargo Clippy" cargo clippy --all-targets -- -D warnings
  run_check "Cargo Test" cargo test
fi

if [ "$FAILED" -ne 0 ]; then
  echo ""
  echo "[VERIFY FAILED] Fix failures above before merging."
  exit 1
fi

echo ""
echo "[VERIFY PASSED] All deterministic checks are green."
exit 0

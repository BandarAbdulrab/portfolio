<#
.SYNOPSIS
    Single deterministic verification gate for Windows (Secrets + Lint + Typecheck + Tests).
    Auto-detects project stack (JS/TS, Python, Go, Rust, Flutter). Customize per project as needed.
#>
$ErrorActionPreference = "Stop"
$failed = $false

function Run-Check {
    param([string]$Label, [scriptblock]$Action)
    Write-Host "`n=== [VERIFY] $Label ===" -ForegroundColor Cyan
    & $Action
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] $Label (exit code $LASTEXITCODE)" -ForegroundColor Red
        $script:failed = $true
    } else {
        Write-Host "[PASS] $Label" -ForegroundColor Green
    }
}

# 1. Secret Scan (Gitleaks — free OSS, protects private & public repos)
if (Get-Command gitleaks -ErrorAction SilentlyContinue) {
    Run-Check "Gitleaks Secret Scan" { gitleaks protect --staged --redact }
} else {
    Write-Host "[INFO] gitleaks not installed (recommended: winget install Gitleaks.Gitleaks)" -ForegroundColor Yellow
}

# 2. JS / TS Project
if (Test-Path "package.json") {
    $pkg = Get-Content "package.json" -Raw | ConvertFrom-Json
    $runner = if (Test-Path "pnpm-lock.yaml") { "pnpm" } elseif (Test-Path "bun.lockb") { "bun" } else { "npm" }

    if ($pkg.scripts.lint) {
        Run-Check "JS/TS Lint ($runner run lint)" { & $runner run lint }
    } elseif (Get-Command biome -ErrorAction SilentlyContinue) {
        Run-Check "Biome Check" { biome check . }
    } elseif (Get-Command oxlint -ErrorAction SilentlyContinue) {
        Run-Check "Oxlint Check" { oxlint . }
    }

    if ($pkg.scripts.typecheck) {
        Run-Check "TypeScript Typecheck" { & $runner run typecheck }
    } elseif (Test-Path "tsconfig.json") {
        Run-Check "TypeScript tsc --noEmit" { npx tsc --noEmit }
    }

    if ($pkg.scripts.test) {
        Run-Check "JS/TS Tests ($runner test)" { & $runner test }
    }
}

# 3. Python Project
if ((Test-Path "pyproject.toml") -or (Test-Path "requirements.txt")) {
    if (Get-Command ruff -ErrorAction SilentlyContinue) {
        Run-Check "Ruff Lint" { ruff check . }
    }
    if (Get-Command ty -ErrorAction SilentlyContinue) {
        Run-Check "Python Typecheck (ty)" { ty check }
    } elseif (Get-Command pyright -ErrorAction SilentlyContinue) {
        Run-Check "Python Typecheck (pyright)" { pyright }
    }
    if (Get-Command pytest -ErrorAction SilentlyContinue) {
        Run-Check "Pytest Suite" { pytest }
    }
}

# 4. Go Project
if (Test-Path "go.mod") {
    if (Get-Command golangci-lint -ErrorAction SilentlyContinue) {
        Run-Check "golangci-lint" { golangci-lint run }
    }
    Run-Check "Go Test" { go test ./... }
}

# 5. Rust Project
if (Test-Path "Cargo.toml") {
    Run-Check "Cargo Clippy" { cargo clippy --all-targets -- -D warnings }
    Run-Check "Cargo Test" { cargo test }
}

# 6. Flutter / Dart Project
if (Test-Path "pubspec.yaml") {
    Run-Check "Flutter Analyze" { flutter analyze }
    Run-Check "Flutter Test" { flutter test }
}

if ($failed) {
    Write-Host "`n[VERIFY FAILED] Fix the failures above before committing." -ForegroundColor Red
    exit 1
}

Write-Host "`n[VERIFY PASSED] All deterministic checks are green." -ForegroundColor Green
exit 0

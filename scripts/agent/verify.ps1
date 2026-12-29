<#
.SYNOPSIS
    Single deterministic verification gate for Windows PowerShell 5.1+
    (Gitleaks + Biome Lint + Astro/TS Typecheck + Vitest + Build + Playwright/Axe/CSP).
#>
$ErrorActionPreference = "Continue"
$env:ASTRO_TELEMETRY_DISABLED = "1"
$failed = $false

function Run-Check {
    param(
        [Parameter(Mandatory = $true)][string]$Label,
        [Parameter(Mandatory = $true)][scriptblock]$Action
    )
    Write-Host "`n=== [VERIFY] $Label ===" -ForegroundColor Cyan
    $global:LASTEXITCODE = 0
    try {
        & $Action
        $exitCode = if ($null -eq $LASTEXITCODE) { 0 } else { [int]$LASTEXITCODE }
        if ($exitCode -ne 0) {
            Write-Host "[FAIL] $Label (exit code $exitCode)" -ForegroundColor Red
            $script:failed = $true
        } else {
            Write-Host "[PASS] $Label" -ForegroundColor Green
        }
    } catch {
        Write-Host "[FAIL] $Label ($($_.Exception.Message))" -ForegroundColor Red
        $script:failed = $true
    }
}

# 1. Secret Scan (Gitleaks — scans working tree without git dependency)
if (Get-Command gitleaks -ErrorAction SilentlyContinue) {
    Run-Check "Gitleaks Secret Scan" { gitleaks detect --no-git --source . --redact }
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
    }

    if ($pkg.scripts.typecheck) {
        Run-Check "TypeScript & Astro Typecheck" { & $runner run typecheck }
    } elseif (Test-Path "tsconfig.json") {
        Run-Check "TypeScript tsc --noEmit" { npx tsc --noEmit }
    }

    if ($pkg.scripts.test) {
        Run-Check "Unit, Build, Dist & E2E Tests ($runner test)" { & $runner test }
    }

    if ((Test-Path "scripts/check-budgets.mjs") -and $pkg.scripts."check:budgets") {
        Run-Check "Client JS Performance Budget" { & $runner run check:budgets }
    }
}

if ($failed) {
    Write-Host "`n[VERIFY FAILED] Fix the failures above before committing." -ForegroundColor Red
    exit 1
}

Write-Host "`n[VERIFY PASSED] All deterministic checks are green." -ForegroundColor Green
exit 0

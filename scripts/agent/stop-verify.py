#!/usr/bin/env python3
"""
Portable Antigravity Stop hook for bounded verification loops.
Checks `continuationActive` FIRST so it NEVER creates an infinite loop.
Only triggers one verification nudge if uncommitted code changes fail fast checks.
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path


def allow_stop() -> None:
    print(json.dumps({"decision": "stop"}))
    sys.exit(0)


def main() -> None:
    raw = sys.stdin.read().strip()
    if not raw:
        allow_stop()

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        allow_stop()

    # Circuit breaker: NEVER loop more than once per turn, and only on normal completion
    if data.get("continuationActive"):
        allow_stop()
    if data.get("terminationReason") not in (None, "", "NO_TOOL_CALL"):
        allow_stop()

    cwd = Path(data.get("cwd") or os.getcwd())

    # Only run verification if Git shows modified tracked source files
    if not shutil.which("git") or not (cwd / ".git").exists():
        allow_stop()

    try:
        st = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=str(cwd),
            capture_output=True,
            text=True,
            timeout=5,
        )
        dirty_lines = [l for l in st.stdout.splitlines() if l.strip()]
    except Exception:
        allow_stop()

    code_exts = (".ts", ".tsx", ".js", ".jsx", ".py", ".go", ".rs", ".dart", ".java", ".cs")
    has_code_edits = any(any(line.lower().endswith(ext) for ext in code_exts) for line in dirty_lines)
    if not has_code_edits:
        allow_stop()

    # Check if Gitleaks finds any staged/working-tree secrets (if installed)
    if shutil.which("gitleaks"):
        try:
            gl = subprocess.run(
                ["gitleaks", "detect", "--no-git", "--source", ".", "--redact"],
                cwd=str(cwd),
                capture_output=True,
                text=True,
                timeout=12,
            )
            if gl.returncode != 0:
                print(
                    json.dumps(
                        {
                            "decision": "continue",
                            "reason": "Gitleaks detected a potential secret in the working tree. Remove/redact it and move secrets into gitignored .env before finishing.",
                        }
                    )
                )
                sys.exit(0)
        except Exception:
            pass

    allow_stop()


if __name__ == "__main__":
    main()

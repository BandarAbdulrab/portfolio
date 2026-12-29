#!/usr/bin/env python3
"""
Portable PostToolUse fast-check script.
Runs sub-second language-specific linters (Biome, Oxlint, Ruff) on the just-edited file
and prints strictly empty JSON {} to stdout (keeping Antigravity protojson valid).
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path


def run_quiet(cmd: list[str], cwd: Path) -> None:
    try:
        subprocess.run(cmd, cwd=str(cwd), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=10)
    except Exception:
        pass


def main() -> None:
    raw = sys.stdin.read().strip()
    if not raw:
        print("{}")
        return

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        print("{}")
        return

    tool_call = data.get("toolCall") or {}
    tool_args = tool_call.get("args") or {}
    path_str = str(tool_args.get("Path") or tool_args.get("path") or "")
    cwd = Path(data.get("cwd") or os.getcwd())

    if path_str:
        p = Path(path_str)
        ext = p.suffix.lower()
        if ext in (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".css"):
            if shutil.which("biome"):
                run_quiet(["biome", "check", "--write", str(p)], cwd)
            elif shutil.which("oxlint"):
                run_quiet(["oxlint", "--fix", str(p)], cwd)
        elif ext == ".py":
            if shutil.which("ruff"):
                run_quiet(["ruff", "check", "--fix", str(p)], cwd)
                run_quiet(["ruff", "format", str(p)], cwd)

    print("{}")


if __name__ == "__main__":
    main()

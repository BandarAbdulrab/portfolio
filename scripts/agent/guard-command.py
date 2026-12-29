#!/usr/bin/env python3
"""
Portable PreToolUse guardrail script (Antigravity & Claude Code compatible).

Blocks:
1. Destructive shell commands (rm -rf /, git push --force, git reset --hard, --no-verify).
2. Secret exposure (reading/writing .env files other than .env.example, private keys).
3. Test tampering during TDD Green phase (when .local/.tdd_green_lock exists).
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path

DANGEROUS_CMD_PATTERNS = [
    (r"\brm\s+-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*\s+(/|~|\$HOME|\*|\.\.)", "Blocked destructive recursive delete."),
    (r"\bRemove-Item\b.*-Recurse.*-Force.*(\\|C:\\|/|~)", "Blocked destructive recursive Remove-Item."),
    (r"\bgit\s+push\b.*(--force|-f\b)", "Blocked force-push. Ask the user before rewriting remote Git history."),
    (r"\bgit\s+(commit|push)\b.*--no-verify", "Blocked --no-verify: deterministic pre-commit hooks must not be bypassed."),
    (r"\bgit\s+reset\s+--hard\b", "Blocked git reset --hard to protect uncommitted work."),
    (r"\b(cat|type|Get-Content|head|tail|more|less)\s+[^\n]*\.env(?!\.example)\b", "Blocked reading .env secret file directly."),
]

SECRET_PATH_RE = re.compile(r"(^|[\\/])(\.env(\.(?!example$)[^\\/]*)?|.*\.(pem|key|p12|pfx))$", re.IGNORECASE)
TEST_PATH_RE = re.compile(r"(^|[\\/])(tests?|__tests__|spec)([\\/]|$)|\.(test|spec)\.[a-z0-9]+$", re.IGNORECASE)


def emit(decision: str, reason: str, fmt: str) -> None:
    if fmt == "antigravity":
        payload = {"decision": decision}
        if reason:
            payload["reason"] = reason
        print(json.dumps(payload))
    else:
        # Generic / Claude-style fallback
        print(json.dumps({"permissionDecision": decision, "reason": reason}))
    sys.exit(0)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--format", choices=["antigravity", "claude"], default="antigravity")
    args = parser.parse_args()

    raw = sys.stdin.read().strip()
    if not raw:
        emit("allow", "", args.format)

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        emit("allow", "", args.format)

    tool_call = data.get("toolCall") or {}
    tool_name = (tool_call.get("name") or "").lower()
    tool_args = tool_call.get("args") or {}
    cwd = Path(data.get("cwd") or os.getcwd())

    # 1. Inspect shell commands
    if tool_name == "run_command":
        cmd = str(tool_args.get("CommandLine") or tool_args.get("command") or "")
        for pattern, msg in DANGEROUS_CMD_PATTERNS:
            if re.search(pattern, cmd, re.IGNORECASE):
                emit("deny", msg, args.format)
        # Prompt before remote git push (never auto-push silently)
        if re.search(r"\bgit\s+push\b", cmd, re.IGNORECASE):
            emit("ask", "Remote git push requires explicit user confirmation.", args.format)

    # 2. Inspect file edits / writes
    if tool_name in ("edit_file", "write_file"):
        path_str = str(tool_args.get("Path") or tool_args.get("path") or "")
        if path_str and SECRET_PATH_RE.search(path_str):
            emit("deny", f"Blocked modifying secret/credential file: {path_str}", args.format)

        # Enforce TDD Green-phase test lock when .local/.tdd_green_lock exists
        lock_file = cwd / ".local" / ".tdd_green_lock"
        if lock_file.exists() and path_str and TEST_PATH_RE.search(path_str):
            emit(
                "deny",
                "TDD Green Lock is active (.local/.tdd_green_lock). Do not modify test files to make tests pass—fix src/ instead, or ask the user to unlock.",
                args.format,
            )

        # Block newly injected .skip / pytest.mark.skip in edited content
        new_text = str(tool_args.get("Replacement") or tool_args.get("Content") or "")
        if not new_text and isinstance(tool_args.get("Edits"), list):
            new_text = "\n".join(str(e.get("Replacement") or "") for e in tool_args["Edits"])
        if path_str and TEST_PATH_RE.search(path_str):
            if re.search(r"\b(it|test|describe)\.skip\s*\(|@pytest\.mark\.skip\b|\bxit\s*\(", new_text):
                emit("deny", "Blocked skipping tests (.skip / pytest.mark.skip). Fix the failure instead.", args.format)

    emit("allow", "", args.format)


if __name__ == "__main__":
    main()

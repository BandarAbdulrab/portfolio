# Operational Runbook (`RUNBOOK.md`) — `<SERVICE_NAME>`

> Designed for high-stress 3 AM incident response: **Stop the bleeding first, diagnose root cause second.**

## 1. Service Health & Key URLs
- **Health Endpoint:** `https://<domain>/healthz`
- **Dashboards (OTel / Grafana):** `<URL>`
- **Error Tracking (Sentry / GlitchTip):** `<URL>`
- **Uptime / Status Page:** `<URL>`
- **Hosting / DB Console:** `<URL>`

## 2. Alert Playbook: High 5xx Error Rate / Latency Spike
### Step 1 — Detect & Confirm Blast Radius
- Check `/healthz` response and latest errors in Sentry/GlitchTip grouped by `release` SHA.
- Pivot into OTel traces by `trace_id` to isolate whether fault is in App, DB, Cache, or External API.

### Step 2 — Immediate Mitigation ("Stop the Bleeding")
1. **Recent deploy caused regression?** → Trigger instant rollback (Cloudflare Workers rollback / Blue-Green flip / `git revert` + CI) or flip the offending **Feature Flag** OFF.
2. **Database connection exhaustion?** → Verify PgBouncer pool saturation, shed non-critical background workers, or scale compute up.
3. **External LLM/API outage?** → Confirm circuit breaker / graceful fallback UI is active.

### Step 3 — Verify Recovery
- Confirm 5xx `< 0.5%` and `p95` latency back under SLO for 10 consecutive minutes.

### Step 4 — Blameless Postmortem (Within 48 Hours)
- Record UTC timeline, user impact, contributing causes, and **at least 1 permanent harness fix** (new regression test, lint rule, or alert) so the same incident cannot recur.

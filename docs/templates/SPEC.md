# Specification (`SPEC.md`) — `<PROJECT_NAME>`

- **Status:** Draft | Approved | Living
- **Scale Tier:** Tier 1 (Micro) | Tier 2 (Indie MVP) | Tier 3 (Production)
- **Last Verified Commit:** `<sha>`

## 1. Problem & Goal
- **Core User Pain (1 sentence):**
- **Target Users:**
- **Success Metric (Measurable):**

## 2. Scope (V1 NOW vs. V2 LATER vs. Non-Goals)
### V1 Core Actions (Max 3–5)
1.
2.
3.

### V2 Expected Extensions (Do NOT build yet; avoid blocking)
-

### Explicit Non-Goals (DO NOT BUILD — Prevents Gold-Plating)
-

## 3. Data-First Design (`Entities → Relationships → Permissions`)
### Entities & Relationships
```mermaid
erDiagram
    USER ||--o{ ITEM : owns
    USER {
        uuid id PK
        string email UK
        timestamp created_at
    }
    ITEM {
        uuid id PK
        uuid owner_id FK
        string title
        timestamp created_at
    }
```

### Permissions & Row-Level Security (RBAC / RLS)
| Entity | Create | Read | Update | Delete | RLS Rule |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `users` | Public signup | Owner only | Owner only (non-quota cols) | Owner (erasure flow) | `id = current_user_id` |
| `items` | Auth user | Owner only | Owner only | Owner only | `owner_id = current_user_id` |

## 4. Quantified Non-Functional Requirements (NFRs)
- **Scale & Budget:** `<e.g., 1,000 concurrent users; $0/mo serverless>`
- **Latency:** `<e.g., p95 < 250ms, p99 < 600ms>`
- **Availability & Resilience:** `<e.g., 99.9%, graceful offline/error fallback>`
- **Security & Compliance:** `<BFF HttpOnly auth, FORCE RLS, Hosted Checkout SAQ A, Umami cookie-free analytics>`
- **Observability:** `<Structured JSON logs (no PII), OTel traces, Sentry/GlitchTip>`

## 5. Acceptance Criteria (Given / When / Then)
- [ ] **AC-1:** Given ..., when ..., then ...
- [ ] **AC-2:** Given ..., when ..., then ...

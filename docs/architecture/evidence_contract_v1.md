# Evidence Contract v1 — GXEON Due Diligence

**Status:** CONTRACT MAPPED / END-TO-END LINEAGE NOT YET IMPLEMENTABLE  
**Reviewed:** 2026-11-28  
**Principle:** IDs are returned only when persisted and linked to real records. Never fabricate a payment, receipt, or settlement ID.

## 1. Canonical registries

**Execution project:** Supabase `Gxeon` (`wgiwfzbsanqhnwjgptzi`), schema `public`.

**Financial project:** Supabase `xpex-evidence-portfolio` (`hklixvnakprhejtdghns`), schema `gxeon_radar`.

## 2. Required identifier reconciliation

| Contract field | Existing source | Status | Notes |
|---|---|---|---|
| `execution_id` | `public.gxeon_tasks.id` | FOUND | UUID primary key; `task_key` is optional unique external key. |
| `evidence_id` | `public.gxeon_execution_evidence.id` | FOUND | UUID primary key; `task_id` FK points to `gxeon_tasks.id`; `sha256` nullable; `verified` defaults false. |
| `audit_event_id` | `public.gxeon_audit_events.id` | FOUND | UUID primary key; `resource_type/resource_id` are free-form and not FK-constrained. |
| `payment_id` | No canonical row/table in selected financial schema | MISSING | `stripe_session_id`, fiat `reference`, and chain `tx_hash` are provider references, not a common payment ID. |
| `receipt_id` | `gxeon_radar.cash_fiat_receipts` / `cash_base_receipts` | PARTIAL | Both are keyed by `mission_id`; neither has a receipt UUID. Base natural evidence includes `tx_hash + log_index`; fiat includes `method + reference`. |
| `settlement_id` | `gxeon_radar.settlements.id` | FOUND | Bigint primary key, but row is linked to `opportunities.id`, not to a mission, task, or receipt. Current row is `unverified`. |

## 3. Existing relationship graph

```text
Gxeon.public.gxeon_tasks.id
        |
        | FK task_id
        v
Gxeon.public.gxeon_execution_evidence.id

Gxeon.public.gxeon_audit_events.id
        |
        | resource_type + resource_id (convention only; no FK)
        v
Execution / evidence resource

xpex-evidence-portfolio.gxeon_radar.cash_missions.id
        |                         |
        | FK mission_id           | FK mission_id
        v                         v
cash_fiat_receipts          cash_base_receipts

xpex-evidence-portfolio.gxeon_radar.opportunities.id
        |                         |
        | FK opportunity_id       | FK opportunity_id
        v                         v
execution_evidence           settlements
```

The two financial subgraphs are not joined to each other or to the Gxeon execution registry. A cross-project foreign key cannot be declared in the current Supabase arrangement; the application must enforce a durable, auditable correlation contract after an approved schema/permission plan.

## 4. Required logical v1 envelope

The public API response may expose the following fields, but null/absent values must remain explicit until the corresponding durable record exists:

```json
{
  "execution_id": "UUID from gxeon_tasks.id",
  "evidence_id": "UUID from gxeon_execution_evidence.id",
  "payment_id": null,
  "receipt_id": null,
  "settlement_id": null,
  "lineage_status": "PARTIAL",
  "evidence": []
}
```

Do not issue synthetic IDs such as `exe_...`, `ev_...`, or `rcp_...` as if they were database records.

## 5. Minimum persistence sequence

**Idempotency reuse:** `gxeon_tasks.task_key` is already unique. The preferred no-new-table design is to derive a stable task key from the customer API-key identity plus the caller's Idempotency-Key (store only a keyed digest), and store a canonical request hash in `gxeon_tasks.input`. Same key + same request hash returns the same task; same key + different request hash returns HTTP 409. Validate this behavior against the actual DB before activation. Do not add `idempotency_keys` unless this reuse path is proven insufficient.

1. Create one `gxeon_tasks` row for the analysis request; its UUID becomes `execution_id`.
2. Collect read-only provider evidence and compute findings only from observed facts.
3. Persist one or more `gxeon_execution_evidence` rows with `task_id = execution_id`, canonical source URI, payload, and SHA-256 of the exact canonical payload bytes. Mark `verified=true` only after hash and source validation.
4. Write `gxeon_audit_events` with `resource_type='due_diligence_execution'`, `resource_id=execution_id`, and structured outcome details.
5. Resolve payment identity in the financial source before attempting a receipt write. Current schema does not provide a normalized payment record.
6. Insert/reuse the correct existing receipt row only after provider/chain confirmation. Existing receipt tables are keyed by mission, so the mission relationship must be resolved first.
7. Link a verified settlement to the same commercial mission/execution via a reconciled opportunity mapping. Current settlement schema does not support this complete link.
8. Return a complete contract only after every ID is backed by a read-after-write verification.

## 6. Security and persistence blockers

Current Supabase advisors report RLS enabled with **no policies** on all five Gxeon public tables and on the financial tables in `gxeon_radar`. RLS being enabled without policies is not an approved access model. No policies, grants, DDL, or production data were changed.

The Gxeon project reports no migration history through the Supabase migration registry. The financial project has seven migrations recorded.

Before writes are enabled, approve:
- service-to-service access model and least-privilege policies;
- private schema / Data API exposure decisions;
- idempotency persistence location and unique constraints;
- cross-system correlation key semantics;
- retention and payload redaction policy.

## 7. Acceptance tests

- [ ] Duplicate request with same API key + idempotency key returns the same persisted execution and does not duplicate billing.
- [ ] Different request body with reused idempotency key returns conflict.
- [ ] Every evidence row references the persisted execution task.
- [ ] Every audit event references the same execution via the agreed resource convention.
- [ ] Payment provider reference resolves to one canonical payment identity.
- [ ] Receipt is validated and tied to the same mission/payment.
- [ ] Settlement is verified and tied to the same receipt/mission.
- [ ] Read-after-write confirms all IDs.
- [ ] RLS policies and service role permissions pass security review.

**Gate:** Execution/evidence registries can be reused now in design. Full paid execution remains blocked until payment, receipt, and settlement lineage is made durable and testable.

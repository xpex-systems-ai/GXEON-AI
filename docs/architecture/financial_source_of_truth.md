# Financial Source of Truth — GXEON Due Diligence

**Status:** DECISION RECORDED / FINANCIAL LINEAGE PARTIAL  
**Reviewed:** 2026-11-28  
**Scope:** Read-only reconciliation of existing Supabase projects and existing application code. No schema, data, credential, or deployment changes were made.

## 1. Canonical system decision

The canonical financial operations database for the first GXEON paid capability is:

- **Supabase project:** `xpex-evidence-portfolio`
- **Project ref:** `hklixvnakprhejtdghns`
- **Schema:** `gxeon_radar`
- **Status:** `ACTIVE_HEALTHY`
- **Region:** `sa-east-1`

This decision reuses the existing Cash Engine records. It does **not** mean every financial domain is already represented or that the end-to-end ledger is complete.

The `Gxeon` project (`wgiwfzbsanqhnwjgptzi`) is the canonical execution/evidence registry, not the financial source of truth.

## 2. Financial ownership map

| Lifecycle stage | Canonical existing object | Current role | Status / limitation |
|---|---|---|---|
| Commercial mission | `gxeon_radar.cash_missions` | Customer, scope, amount, currency, payment term, mission lifecycle | FOUND; one row in `prospect` |
| Payment intent/session | `cash_missions.stripe_session_id`, `brl_method`, `payment_term` | Partial payment initiation metadata | PARTIAL; not a normalized payment record |
| Payment | No canonical payments table | Payment event/attempt identity | MISSING |
| Fiat receipt | `gxeon_radar.cash_fiat_receipts` | Verified PIX/Stripe receipt metadata, keyed by `mission_id` | FOUND; zero rows |
| Base receipt | `gxeon_radar.cash_base_receipts` | On-chain receipt metadata, keyed by `mission_id` | FOUND; zero rows |
| Receipt verification event | `gxeon_radar.cash_mission_events` | Lifecycle events including `pix_confirmed`, `stripe_confirmed`, `proof`, `settled` | FOUND; current data contains only one `registered` event |
| Settlement | `gxeon_radar.settlements` | On-chain settlement metadata and verification status | FOUND; one row, `unverified` |
| Opportunity/payment signal | `gxeon_radar.opportunities` | Discovery and payment-state signals | FOUND; three rows, including one `buyer_reported_paid` and two `escrowed`; these are not confirmed revenue |
| Financial ledger | No canonical ledger table in this schema | Double-entry accounting / balance movements | MISSING in this project/schema |

## 3. Important relationship gap

The current foreign keys show:

- `cash_base_receipts.mission_id → cash_missions.id`
- `cash_fiat_receipts.mission_id → cash_missions.id`
- `cash_mission_events.mission_id → cash_missions.id`
- `settlements.opportunity_id → opportunities.id`
- `execution_evidence.opportunity_id → opportunities.id`

There is **no declared foreign key** connecting `cash_missions` to `opportunities`, nor connecting financial receipts/settlements to `gxeon_tasks` or `gxeon_execution_evidence`.

Consequently, the current schema cannot prove one continuous chain from an execution task to a payment, receipt, and settlement. Do not infer a join from similar timestamps, names, or amounts.

## 4. Payment runtime outside the canonical database

The `xpex-systems-ai/GXEON-AI` repository contains code-level financial runtime artifacts (`global_transactions`, `payment_attempts`, `actor_wallets`, `financial_ledger`, `payment_webhook_events`, Mercado Pago adapters). They are **not** accepted as canonical production financial records:

- The legacy `gxeon-prod` Supabase project is inactive.
- The Railway service `GXEON-AI / gxeon i.a` has a latest deployment marked `FAILED` (2026-04-30).
- The current Railway configuration points to repository `xpex-systems-ai/GXEON-AI`, branch `main`, root `/`, start command `node server/index.js`; this is not proof that `artifacts/api-server` is deployed.
- Credential variable names alone do not prove working payment credentials. Secret values were not read.

These artifacts may be reconciled later, but they do not supersede `xpex-evidence-portfolio.gxeon_radar`.

## 5. Revenue recognition rule

For GXEON operational reporting:

1. `buyer_reported_paid` is a claim/signal, not a verified payment.
2. A payment is not confirmed until its provider or chain reference is independently validated.
3. A receipt is not settled merely because a receipt row exists.
4. Revenue is counted only after a valid receipt is linked to the relevant commercial mission and the settlement state is independently verified under the agreed settlement policy.

Current audited counts:

| Object | Count / status |
|---|---:|
| `cash_missions` | 1 prospect |
| `cash_mission_events` | 1 registered |
| `cash_fiat_receipts` | 0 |
| `cash_base_receipts` | 0 |
| `execution_evidence` | 1 pending |
| `settlements` | 1 unverified |
| `opportunities` | 3 (1 buyer_reported_paid, 2 escrowed) |

**Verified revenue in this database snapshot: none.** This is a statement about the audited records, not a claim that no external test payment has ever occurred.

## 6. Gate status

- [x] Canonical financial project and schema selected.
- [x] Existing receipt and settlement tables identified.
- [ ] Canonical payment identifier and payment-attempt record resolved.
- [ ] Mission ↔ opportunity ↔ execution relationship resolved.
- [ ] Receipt ↔ settlement relationship resolved.
- [ ] Ledger/revenue recognition source resolved.
- [ ] RLS policies and service access model reviewed and approved.

**Decision:** Reuse `xpex-evidence-portfolio.gxeon_radar` as the financial operations source, but keep production billing and paid execution blocked until the missing payment and lineage contracts are reconciled. No parallel financial tables or databases are authorized.

# Schema Merge Matrix — GXEON Due Diligence

**Status:** REUSE PLAN / NO DATABASE WRITES  
**Reviewed:** 2026-11-28

| Domain | Existing system | Existing object | Decision | Reason / action |
|---|---|---|---|---|
| Execution | Supabase `Gxeon` / `public` | `gxeon_tasks` | REUSE | UUID primary key and status/input/result fields provide the execution registry. |
| Agents | Supabase `Gxeon` / `public` | `gxeon_agents` | REUSE | Existing assignment relation from tasks. |
| Evidence | Supabase `Gxeon` / `public` | `gxeon_execution_evidence` | REUSE + ALTER CONTRACT | Task FK exists; hash is nullable and verified defaults false. Extend semantics in application first; no new table. |
| Audit | Supabase `Gxeon` / `public` | `gxeon_audit_events` | REUSE + STANDARDIZE | Resource reference is text-only; standardize resource_type/resource_id and event vocabulary. |
| Commercial missions | Supabase `xpex-evidence-portfolio.gxeon_radar` | `cash_missions`, `cash_mission_events` | REUSE | Existing commercial lifecycle and event stream. |
| Cash receipts | Same | `cash_fiat_receipts`, `cash_base_receipts` | REUSE | Existing provider-specific receipt tables; no generic receipts table. |
| Settlements | Same | `settlements` | REUSE + ALTER CONTRACT | Existing settlement rows link to opportunities; missing direct mission/receipt lineage. |
| Opportunities | Same | `opportunities` | REUSE | Existing opportunity discovery/payment state. Not a verified payment ledger. |
| Payments | Same | No normalized payment table | VALIDATE / BLOCK | Payment ID is missing. Do not repurpose provider reference or invent a new parallel table. |
| Idempotency | Supabase `Gxeon.public.gxeon_tasks` | Unique `task_key` + JSONB `input` | REUSE / VALIDATE | Use a stable keyed digest as `task_key` and store request hash in `input`; verify conflict/replay semantics. Avoid a new `idempotency_keys` table unless proven necessary. |
| API keys | Existing `cash_operator_keys` is operator-scoped | `cash_operator_keys` | VALIDATE / CUSTOMER REGISTRY MISSING | Its operator_email/FK semantics do not represent customer/plan/status. Do not overload it; a minimal customer API-key registry is still required before multi-tenant paid access. |
| Financial ledger | Legacy repository code only; no active canonical table proven | `financial_ledger` in code/schema artifact | VALIDATE | Legacy runtime is not production-proven; no new ledger. |
| Provider adapters | Existing API server | GitHub/Railway/Supabase read-only clients and normalizers | REUSE | Call existing snapshots; do not fork connector implementations. |
| Due Diligence UI | Existing GXEON dashboard | `/ops/due-diligence` | REUSE | Page is already present on feature branch/PR #464. |

## Database security observations

- `Gxeon`: five public tables have RLS enabled but no policies; zero migration entries were returned.
- `xpex-evidence-portfolio.gxeon_radar`: nine core tables have RLS enabled but no policies; seven migrations are recorded.
- Financial project security advisors also report three anonymous-callable SECURITY DEFINER functions in the public schema related to evidence image/read/write. These are pre-existing findings and were not changed in this operation.

RLS enabled without policies can block all normal access while still leaving service-role access privileged. The intended server-only access path and least-privilege grants must be validated before persistence is activated.

## Merge decision

**No schema merge or database migration is approved in this sprint.** Reuse the existing tables and read-only adapters, implement application-level correlation only after the canonical relationship semantics are approved, and preserve the existing production data. A later minimal migration may be proposed only if a gap cannot be resolved using current schema and it passes G0.7.1 review.

# GXEON API Command Center — Preview Runbook

## Purpose

Deploy the existing GXEON dashboard and Express API together in the existing Vercel project, for Preview only. This is a controlled integration; it does not activate customer execution, persistence, scoring, billing, or production traffic.

## Existing assets reused

- Vercel project: `gxeon-ai-api-server` (existing project; no new project created).
- Repository: `xpex-systems-ai/GXEON-AI`.
- Branch: `feat/gxeon-due-diligence-mvp`.
- Dashboard: `artifacts/gxeon-dashboard`.
- Express API: `artifacts/api-server`.
- Serverless entrypoint: `artifacts/api-server/src/serverless.ts`.
- Vercel bridge: `api/[...path].js`.

## Build and routing

The root `vercel.json` build command first bundles the API server with the existing esbuild script, then builds the Vite dashboard. The esbuild script emits both the existing long-running `index.mjs` runtime and a separate `serverless.mjs` entrypoint. The serverless entrypoint exports the existing Express app without calling `listen()` or running startup autorunners.

The Vercel catch-all function dynamically imports the compiled `serverless.mjs`. Express mounts Due Diligence routes both at root and under `/api`, so the Preview API contract is available under `/api` while existing internal routers retain their established `/api` prefix.

## Preview smoke checklist

1. Confirm deployment source branch and commit SHA.
2. Confirm Vercel build completed with API bundle and dashboard output.
3. Open `/ops/api-command-center`.
4. Call `GET /api/healthz`; expect JSON with `status: "ok"` and readiness still `BLOCKED`.
5. Call `GET /api/v1/due-diligence/status`; expect explicit blockers.
6. Confirm the API Command Center classifies HTTP+JSON reachability separately from operational readiness.
7. Confirm `POST /api/v1/due-diligence/analyze` remains fail-closed until customer authorization, persistence, RLS and financial lineage gates pass.

## Security boundaries

- No production deployment is authorized by this runbook.
- No Supabase credentials or service-role secrets are added to the frontend.
- No database migrations, RLS policy changes, payments, receipts or settlements are created.
- API status probes are GET-only.
- A 2xx/JSON response is transport evidence only; it does not prove persistence, security, paid execution or revenue.

## Current blocker at handoff

Vercel rejected a Preview deployment creation request with HTTP 402 `api-deployments-free-per-day` and `retryAfter: 86400` (more than 100 deployment API requests in the current 24-hour window). This is an account quota limit, not a code-build result. The latest code therefore has not yet received a new Vercel Preview build or smoke test. Do not retry deployment creation until the quota window resets or Vercel resolves the account limit.

The existing Vercel project build settings and root `vercel.json` have been aligned to build the API bundle and dashboard. The Preview project remains SSO-protected. No Production deployment was created.

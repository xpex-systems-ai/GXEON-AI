import { Router, type IRouter } from "express";

const router: IRouter = Router();

const blockers = [
  "G0.7.1 financial source of truth is not yet approved",
  "Canonical execution/evidence contract is not yet implemented",
  "GitHub, Railway and Supabase analyzer adapters are not yet wired to this product endpoint",
  "Durable idempotency and report persistence are not yet configured",
  "Billing and receipt linkage remain disabled",
];

router.get("/v1/due-diligence/status", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    service: "GXEON Due Diligence API",
    readiness: "BLOCKED",
    mode: "PREVIEW_ONLY",
    scoring: "DISABLED",
    persistence: "NOT_CONFIGURED",
    billing: "DISABLED",
    blockers,
  });
});

router.post("/v1/due-diligence/analyze", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const configuredKey = process.env.DUE_DILIGENCE_API_KEY;
  const authorization = req.header("authorization") ?? "";
  const idempotencyKey = req.header("idempotency-key") ?? "";

  if (!configuredKey) {
    res.status(503).json({ success: false, code: "API_NOT_CONFIGURED", message: "Due Diligence API is not activated. No analysis, score, execution, evidence or receipt was created." });
    return;
  }
  if (authorization !== `Bearer ${configuredKey}`) {
    res.status(401).json({ success: false, code: "UNAUTHORIZED", message: "A valid GXEON API key is required." });
    return;
  }
  if (!idempotencyKey || idempotencyKey.length > 200) {
    res.status(400).json({ success: false, code: "IDEMPOTENCY_KEY_REQUIRED", message: "Provide a valid Idempotency-Key header." });
    return;
  }

  const body = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
  if (typeof body.target_name !== "string" || !body.target_name.trim() ||
      typeof body.target_type !== "string" || !Array.isArray(body.providers) ||
      !body.providers.every((provider) => typeof provider === "string")) {
    res.status(400).json({ success: false, code: "INVALID_REQUEST", message: "target_name, target_type and providers[] are required." });
    return;
  }

  res.status(503).json({
    success: false,
    code: "ANALYZER_NOT_READY",
    message: "Authentication and request validation passed, but evidence adapters and durable execution storage are not ready. No score or financial receipt was fabricated.",
    readiness: "BLOCKED",
    blockers,
  });
});

export default router;

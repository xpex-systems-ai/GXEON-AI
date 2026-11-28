import { Router, type IRouter } from "express";

const router: IRouter = Router();
const blockers = [
  "Canonical payment identity is missing from xpex-evidence-portfolio.gxeon_radar",
  "Existing receipt and settlement rows do not share a verified execution-to-mission lineage",
  "Gxeon registry tables have RLS enabled but no policies; the server access model is not approved",
  "Durable persistence credentials for the Gxeon project are not configured on the API deployment",
  "Provider connectors currently inspect configured GXEON assets; customer-scoped OAuth/authorization is not implemented",
  "Vercel preview for the API project did not serve the Express API route during smoke verification",
];

router.get("/healthz", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ status: "ok", service: "GXEON API Gateway", readiness: "BLOCKED" });
});

router.get("/health", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    service: "GXEON Due Diligence API",
    status: "online",
    readiness: "BLOCKED",
    mode: "PREVIEW_ONLY",
    scoring: "NOT_ACTIVATED",
    persistence: "NOT_CONFIGURED",
    billing: "DISABLED",
    timestamp: new Date().toISOString(),
  });
});

router.get("/v1/due-diligence/status", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    service: "GXEON Due Diligence API",
    readiness: "BLOCKED",
    mode: "PREVIEW_ONLY",
    scoring: "NOT_ACTIVATED",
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
    message: "Authentication and request validation passed, but customer-scoped provider authorization, canonical persistence and financial lineage are not ready. No score, execution, evidence, payment, receipt or settlement was fabricated.",
    readiness: "BLOCKED",
    blockers,
  });
});

router.get("/v1/reports/:execution_id", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(503).json({
    success: false,
    code: "REPORT_PERSISTENCE_NOT_READY",
    message: "Reports are unavailable until execution and evidence persistence are enabled.",
  });
});

router.get("/v1/receipts/:receipt_id", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(503).json({
    success: false,
    code: "RECEIPT_LINEAGE_NOT_READY",
    message: "Receipt lookup is unavailable until a verified payment-to-receipt relationship exists.",
  });
});

export default router;

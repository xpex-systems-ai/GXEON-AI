// Vercel catch-all bridge to the existing Express app bundle.
// Strip the Vercel /api prefix so existing Express routes remain canonical.
export default async function handler(req, res) {
  const originalUrl = req.url || "/";
  req.url = originalUrl.replace(/^\/api(?=\/|$)/, "") || "/";
  const { default: app } = await import("../artifacts/api-server/dist/serverless.mjs");
  return app(req, res);
}

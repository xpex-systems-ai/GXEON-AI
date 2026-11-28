// Vercel catch-all bridge to the existing Express app bundle.
// Express mounts the existing public and internal routers under /api.
export default async function handler(req, res) {
  const { default: app } = await import("../artifacts/api-server/dist/serverless.mjs");
  return app(req, res);
}

import app from "../artifacts/api-server/src/app";

// Vercel Node Function bridge: serves the existing Express API from the
// monorepo without creating a second backend or duplicating route handlers.
export default app;

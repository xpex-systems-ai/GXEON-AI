import app from "./app";

// Vercel/serverless entrypoint. Unlike index.ts, this module does not call
// app.listen() or run startup autorunners; the platform owns the HTTP server.
export default app;

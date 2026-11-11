import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { healthRouter } from "./routes/health";
import { shootoffRouter } from "./routes/shootoff";
import { scoresRouter } from "./routes/scores";
import { viewerRouter } from "./routes/viewer";
import { adminRouter } from "./routes/admin";

const app = new Hono();

// Global Middleware
app.use("*", logger());
app.use(
  "*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "x-event-slug", "x-socket-secret"],
  })
);

// Health Check
app.route("/", healthRouter);

// Core Modules
app.route("/admin", adminRouter);
app.route("/scores", scoresRouter);
app.route("/scores", viewerRouter);

// 404 Fallback
app.notFound((c) => {
  return c.json(
    {
      success: false,
      message: `Endpoint tidak ditemukan: ${c.req.method} ${c.req.url}`,
    },
    404
  );
});

// Error Handler
app.onError((err, c) => {
  console.error("🔥 [API Error]:", err);
  return c.json(
    {
      success: false,
      message: err.message || "Terjadi kesalahan internal server",
    },
    500
  );
});

const PORT = Number(process.env.PORT || 7350);

console.log(`
╔══════════════════════════════════════════════════════════════╗
║  🚀 SANGSAKALA TOURNAMENT API GATEWAY v3.0.0 (Bun + Hono)    ║
║  📡 Listening on: http://localhost:${PORT}                    ║
║  🎯 Core Engine: @sangsakala/engine (7 Polymorphic Targets)  ║
║  🗄️ Database: sangsakala_v3 (Isolated Dev/Test Engine)       ║
╚══════════════════════════════════════════════════════════════╝
`);

export default {
  port: PORT,
  fetch: app.fetch,
};

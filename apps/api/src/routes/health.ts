import { Hono } from "hono";
import { db, sql } from "@sangsakala/database";

export const healthRouter = new Hono();

const startTime = Date.now();

healthRouter.get("/health", async (c) => {
  try {
    // Verifikasi konektivitas ke database PostgreSQL sangsakala_v3
    const result = await db.execute(sql`SELECT current_database(), current_user, NOW() as server_time;`);
    const dbInfo = (result as any)[0] || {};

    return c.json({
      status: "ok",
      service: "@sangsakala/api",
      version: "3.0.0",
      runtime: "bun",
      framework: "hono",
      port: Number(process.env.PORT || 7350),
      database: dbInfo.current_database || "sangsakala_v3",
      dbUser: dbInfo.current_user || "sangsakala",
      serverTime: dbInfo.server_time || new Date().toISOString(),
      uptimeSeconds: Math.floor((Date.now() - startTime) / 1000),
      engine: "@sangsakala/engine (universal 7-target)",
    });
  } catch (error: any) {
    return c.json(
      {
        status: "error",
        service: "@sangsakala/api",
        version: "3.0.0",
        message: error.message,
        timestamp: new Date().toISOString(),
      },
      500
    );
  }
});

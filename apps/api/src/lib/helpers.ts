import { db, events, appSettings, eq } from "@sangsakala/database";
import type { Context } from "hono";

export const DEFAULT_EVENT_SLUG = "indonesia-horsebow-competition-2026";

export function isUUID(str: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

export async function getActiveEventSlug(): Promise<string> {
  try {
    const setting = await db.query.appSettings.findFirst({
      where: eq(appSettings.key, "active_event_slug"),
    });
    if (setting && setting.value) {
      const val = typeof setting.value === "string" ? setting.value : (setting.value as any).slug || String(setting.value);
      return val.replace(/"/g, "").trim();
    }
  } catch {
    // fallback
  }
  return DEFAULT_EVENT_SLUG;
}

export async function getActiveEvent() {
  const slug = await getActiveEventSlug();
  const event = await db.query.events.findFirst({
    where: eq(events.slug, slug),
  });
  if (event) return event;
  return await db.query.events.findFirst({
    where: eq(events.slug, DEFAULT_EVENT_SLUG),
  });
}

/**
 * Host Sensing & Tenant Context Resolver
 */
export async function resolveTenantEvent(c: Context) {
  const eventParam =
    c.req.query("event") ||
    c.req.query("eventSlug") ||
    c.req.header("x-event-slug");
  const reqHost = c.req.header("x-forwarded-host") || c.req.header("host") || "";
  const reqReferer = c.req.header("referer") || "";

  let resolvedSlug = eventParam;
  if (!resolvedSlug && (reqHost || reqReferer)) {
    const targetStr = `${reqHost} ${reqReferer}`.toLowerCase();
    if (targetStr.includes("selekcab") || targetStr.includes("scoring-day") || targetStr.includes("sdsg")) {
      resolvedSlug = "scoring-day-selekcab-garut-2026";
    } else if (targetStr.includes("indonesia-horsebow-competition") || targetStr.includes("ihc")) {
      resolvedSlug = "indonesia-horsebow-competition-2026";
    }
  }

  let event = null;
  if (resolvedSlug && resolvedSlug !== "ALL") {
    const isEvUuid = isUUID(resolvedSlug);
    event = await db.query.events.findFirst({
      where: isEvUuid ? eq(events.id, resolvedSlug) : eq(events.slug, resolvedSlug.trim()),
    });
  }

  if (!event) {
    event = await getActiveEvent();
  }
  return event;
}

/**
 * Dispatch Realtime Cache Invalidation & Socket Broadcast
 */
export function notifyViewerRealtime(categorySlug?: string | null) {
  const socketUrl = process.env.SOCKET_URL || "http://localhost:3002";
  fetch(`${socketUrl}/clear-cache`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-socket-secret": process.env.SOCKET_SECRET || "SANGSAKALA_SECRET",
    },
    body: JSON.stringify({ kategori: categorySlug || "ALL" }),
  }).catch(() => {});
}

import { Hono } from "hono";
import { shootoffRouter } from "./shootoff";
import { db, eventCategories, events, eq } from "@sangsakala/database";

export const adminRouter = new Hono();

adminRouter.route("/", shootoffRouter);

adminRouter.get("/categories", async (c) => {
  try {
    const list = await db.query.eventCategories.findMany();
    return c.json({ success: true, categories: list });
  } catch (error: any) {
    return c.json({ success: false, message: error.message }, 500);
  }
});

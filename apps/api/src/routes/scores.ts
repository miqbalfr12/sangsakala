import { Hono } from "hono";
import {
  db,
  scoreRecords,
  rankings,
  eventCategories,
  participants,
  eq,
  and,
} from "@sangsakala/database";
import { targetFaceRegistry } from "@sangsakala/engine";
import { notifyViewerRealtime } from "../lib/helpers";

export const scoresRouter = new Hono();

scoresRouter.post("/input", async (c) => {
  try {
    const body = await c.req.json();
    const { participantId, categoryId, rambahan, arrows, tahap = "KUALIFIKASI" } = body;

    if (!participantId || !categoryId || !rambahan || !Array.isArray(arrows)) {
      return c.json({ success: false, message: "Parameter tidak lengkap" }, 400);
    }

    const category = await db.query.eventCategories.findFirst({
      where: eq(eventCategories.id, categoryId),
    });

    if (!category) {
      return c.json({ success: false, message: "Kategori tidak ditemukan" }, 404);
    }

    const strategy = targetFaceRegistry.get(category.targetFaceType);
    let rambahanTotal = 0;
    const parsedArrows: string[] = [];

    for (const raw of arrows) {
      const parsed = strategy.parseArrow(raw);
      rambahanTotal += parsed.val;
      parsedArrows.push(String(raw).trim().toUpperCase());
    }

    // Upsert score record
    const existingRec = await db.query.scoreRecords.findFirst({
      where: and(
        eq(scoreRecords.participantId, participantId),
        eq(scoreRecords.categoryId, categoryId),
        eq(scoreRecords.rambahan, Number(rambahan)),
        eq(scoreRecords.tahap, tahap)
      ),
    });

    if (existingRec) {
      await db
        .update(scoreRecords)
        .set({
          arrows: parsedArrows,
          total: rambahanTotal,
          updatedAt: new Date(),
        })
        .where(eq(scoreRecords.id, existingRec.id));
    } else {
      await db.insert(scoreRecords).values({
        participantId,
        categoryId,
        rambahan: Number(rambahan),
        tahap,
        arrows: parsedArrows,
        total: rambahanTotal,
      });
    }

    // Hitung ulang akumulasi skor peserta
    const allUserRecords = await db.query.scoreRecords.findMany({
      where: and(
        eq(scoreRecords.participantId, participantId),
        eq(scoreRecords.categoryId, categoryId),
        eq(scoreRecords.tahap, tahap)
      ),
    });

    let totalSkor = 0;
    let jmlPlus = 0;
    let jml6 = 0;
    let jml5 = 0;

    for (const rec of allUserRecords) {
      const arr = (rec.arrows as string[]) || [];
      for (const a of arr) {
        const p = strategy.parseArrow(a);
        totalSkor += p.val;
        jmlPlus += p.jmlPlus;
        jml6 += p.jml6;
        jml5 += p.jml5;
      }
    }

    const existingRank = await db.query.rankings.findFirst({
      where: and(
        eq(rankings.participantId, participantId),
        eq(rankings.categoryId, categoryId),
        eq(rankings.tahap, tahap)
      ),
    });

    if (existingRank) {
      await db
        .update(rankings)
        .set({
          totalSkor,
          jmlPlus,
          jml6,
          jml5,
          updatedAt: new Date(),
        })
        .where(eq(rankings.id, existingRank.id));
    } else {
      await db.insert(rankings).values({
        participantId,
        categoryId,
        tahap,
        totalSkor,
        jmlPlus,
        jml6,
        jml5,
        rank: 999,
      });
    }

    notifyViewerRealtime(category.slug);

    return c.json({
      success: true,
      message: "Skor rambahan berhasil disimpan",
      rambahanTotal,
      cumulative: { totalSkor, jmlPlus, jml6, jml5 },
    });
  } catch (error: any) {
    return c.json({ success: false, message: error.message }, 500);
  }
});

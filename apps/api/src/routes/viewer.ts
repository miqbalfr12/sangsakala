import { Hono } from "hono";
import {
  db,
  events,
  eventCategories,
  participants,
  participantCategories,
  scoreRecords,
  rankings,
  eq,
  and,
  asc,
} from "@sangsakala/database";
import { targetFaceRegistry } from "@sangsakala/engine";
import { SingleFlight } from "../lib/singleFlight";
import { isUUID, resolveTenantEvent } from "../lib/helpers";

const viewerSingleFlight = new SingleFlight<any>();
const viewerCache = new Map<string, { timestamp: number; data: any }>();
const VIEWER_CACHE_TTL = 3000; // 3 detik micro-cache

export const viewerRouter = new Hono();

viewerRouter.get("/viewer/:categorySlug", async (c) => {
  try {
    const categorySlug = c.req.param("categorySlug");
    const slugKey = categorySlug.toLowerCase().trim();

    const targetEvent = await resolveTenantEvent(c);
    const finalEventSlug = targetEvent?.slug || "default";
    const cacheKey = `${finalEventSlug}:${slugKey}`;

    const cached = viewerCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < VIEWER_CACHE_TTL) {
      return c.json(cached.data);
    }

    const responseData = await viewerSingleFlight.do(cacheKey, async () => {
      const freshCached = viewerCache.get(cacheKey);
      if (freshCached && Date.now() - freshCached.timestamp < VIEWER_CACHE_TTL) {
        return freshCached.data;
      }

      const isUuid = isUUID(categorySlug);
      let category = null;

      if (isUuid) {
        category = await db.query.eventCategories.findFirst({
          where: eq(eventCategories.id, categorySlug),
        });
      } else {
        if (targetEvent) {
          category = await db.query.eventCategories.findFirst({
            where: and(eq(eventCategories.slug, slugKey), eq(eventCategories.eventId, targetEvent.id)),
          });
        }
        if (!category) {
          category = await db.query.eventCategories.findFirst({
            where: eq(eventCategories.slug, slugKey),
          });
        }
      }

      if (!category) {
        return { success: false, message: "Kategori tidak ditemukan", data: [] };
      }

      const strategy = targetFaceRegistry.get(category.targetFaceType);
      const tieBreakerCols = strategy.getTieBreakerColumns();

      // Query peserta kategori
      const pCats = await db.query.participantCategories.findMany({
        where: eq(participantCategories.categoryId, category.id),
      });

      const allParts = await db.query.participants.findMany();
      const partMap = new Map(allParts.map((p) => [p.id, p]));

      // Query rankings
      const catRankings = await db.query.rankings.findMany({
        where: and(eq(rankings.categoryId, category.id), eq(rankings.tahap, "KUALIFIKASI")),
        orderBy: [asc(rankings.rank)],
      });
      const rankMap = new Map(catRankings.map((r) => [r.participantId, r]));

      // Query score records
      const allRecords = await db.query.scoreRecords.findMany({
        where: eq(scoreRecords.categoryId, category.id),
      });
      const recordMap = new Map<string, any[]>();
      for (const rec of allRecords) {
        const list = recordMap.get(rec.participantId) || [];
        list.push(rec);
        recordMap.set(rec.participantId, list);
      }

      const maxRambahan = category.maxRambahan || 6;
      const list = pCats.map((pc, idx) => {
        const p = partMap.get(pc.participantId);
        const r = rankMap.get(pc.participantId);
        const pRecords = recordMap.get(pc.participantId) || [];
        const pRecMap = new Map(pRecords.map((rec) => [rec.rambahan, rec]));

        const rambahanData = [];
        for (let num = 1; num <= maxRambahan; num++) {
          const rec = pRecMap.get(num);
          rambahanData.push({
            nomor: num,
            arrows: rec ? (rec.arrows as string[]) : [],
            totalRambahan: rec ? rec.total : "-",
          });
        }

        const hasRank = Boolean(r && r.totalSkor !== null);
        const rankDisplay = hasRank
          ? r!.needsShootoff
            ? "SO"
            : r!.rank
              ? r!.rank.toString()
              : "-"
          : "-";

        return {
          participantId: pc.participantId,
          uniqueId: p?.uniqueId || "",
          noUrut: idx + 1,
          gelombang: pc.gelombangKual || "-",
          bantalan: pc.bantalanKual || "-",
          nama: p?.name || "-",
          kontingen: p?.kontingen || "-",
          totalSkor: hasRank ? r!.totalSkor : "-",
          jmlPlus: hasRank ? r!.jmlPlus ?? 0 : 0,
          jml6: hasRank ? r!.jml6 ?? 0 : 0,
          jml5: hasRank ? r!.jml5 ?? 0 : 0,
          rank: rankDisplay,
          numericRank: hasRank && r!.rank ? r!.rank : 999999,
          numericSkor: hasRank ? r!.totalSkor || 0 : -1,
          rambahanData,
          shootoffScore: r && r.isShootoffDone ? r.shootoffScore : null,
          shootoffClosest: r && r.isShootoffDone ? Boolean(r.shootoffClosest) : false,
          isShootoffDone: r ? Boolean(r.isShootoffDone) : false,
          needsShootoff: r ? Boolean(r.needsShootoff) : false,
        };
      });

      list.sort((a, b) => {
        if (a.numericRank !== b.numericRank) return a.numericRank - b.numericRank;
        if (a.numericSkor !== b.numericSkor) return b.numericSkor - a.numericSkor;
        return a.nama.localeCompare(b.nama);
      });

      const payload = {
        success: true,
        category: {
          id: category.id,
          name: category.name,
          slug: category.slug,
          targetFaceType: category.targetFaceType,
          maxRambahan,
          arrowsPerRambahan: category.arrowsPerRambahan || 6,
          tieBreakerColumns: tieBreakerCols,
        },
        participants: list,
        totalParticipants: list.length,
      };

      viewerCache.set(cacheKey, { timestamp: Date.now(), data: payload });
      return payload;
    });

    return c.json(responseData);
  } catch (error: any) {
    return c.json({ success: false, message: error.message }, 500);
  }
});

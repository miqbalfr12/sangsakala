import { Hono } from "hono";
import {
  db,
  events,
  eventCategories,
  participants,
  rankings,
  aduanMatches,
  activityLogs,
  eq,
  and,
  asc,
} from "@sangsakala/database";
import {
  resolveTiedGroupRankings,
  parseNumericShootoff,
  evaluateAduanShootoff,
  getBracketAdvancementRoute,
} from "@sangsakala/engine";
import { isUUID, notifyViewerRealtime } from "../lib/helpers";

export const shootoffRouter = new Hono();

// ==========================================
// 1. GET /admin/rankings/shootoffs/:categoryId - Daftar atlet seri yang butuh Shoot-Off
// ==========================================
shootoffRouter.get("/rankings/shootoffs/:categoryId", async (c) => {
  try {
    const categoryId = c.req.param("categoryId");
    const tahap = c.req.query("tahap") || "KUALIFIKASI";

    const allParts = await db.query.participants.findMany();
    const partMap = new Map(allParts.map((p) => [p.id, p]));

    if (tahap === "ADUAN") {
      const category = await db.query.eventCategories.findFirst({
        where: isUUID(categoryId)
          ? eq(eventCategories.id, categoryId)
          : eq(eventCategories.slug, categoryId),
      });
      const actualCatId = category ? category.id : categoryId;
      const roundFilter = c.req.query("round") || "";
      const allMatches = await db.query.aduanMatches.findMany({
        where: eq(aduanMatches.categoryId, actualCatId),
        orderBy: [asc(aduanMatches.matchNumber)],
      });

      let filtered = allMatches;
      if (roundFilter) {
        const roundLower = roundFilter.toLowerCase();
        filtered = allMatches.filter((m) => {
          const mRound = (m.round || "").toLowerCase();
          if (roundLower === "r16") return mRound.includes("1/8") || mRound.includes("16");
          if (roundLower === "r8") return mRound.includes("perempat") || mRound.includes("8 besar") || mRound.includes("quarter");
          if (roundLower === "r4") return mRound.includes("semi");
          if (roundLower === "final") return mRound.includes("final") || mRound.includes("juara");
          return true;
        });
      }

      const tiedMatches = filtered
        .filter((m) => {
          if (!m.participantAId || !m.participantBId) return false;
          // Sudah pernah di-SO
          if (m.shootoffScoreA || m.shootoffScoreB) return true;
          // Kondisi seri dari input score terbaru (otomatis jadi PENDING dengan skor seri)
          if (m.scoreA !== null && m.scoreB !== null && m.scoreA === m.scoreB && !m.winnerId) return true;
          return false;
        })
        .map((m) => {
          const pA = m.participantAId ? partMap.get(m.participantAId) : null;
          const pB = m.participantBId ? partMap.get(m.participantBId) : null;
          return {
            matchId: m.id,
            matchNumber: m.matchNumber,
            round: m.round,
            bantalan: m.bantalan,
            gelombang: m.gelombang,
            participantA: pA
              ? { id: pA.id, name: pA.name, uniqueId: pA.uniqueId, kontingen: pA.kontingen }
              : null,
            participantB: pB
              ? { id: pB.id, name: pB.name, uniqueId: pB.uniqueId, kontingen: pB.kontingen }
              : null,
            scoreA: m.scoreA,
            scoreB: m.scoreB,
            shootoffScoreA: m.shootoffScoreA,
            shootoffScoreB: m.shootoffScoreB,
            shootoffClosest: m.shootoffClosest,
            winnerId: m.winnerId,
            status: m.status,
          };
        });

      return c.json({
        success: true,
        tahap: "ADUAN",
        tiedMatches,
        totalTiedMatches: tiedMatches.length,
      });
    }

    // Untuk KUALIFIKASI / ELIMINASI (Multi-Peserta)
    const catRankings = await db.query.rankings.findMany({
      where: and(eq(rankings.categoryId, categoryId), eq(rankings.tahap, tahap)),
      orderBy: [asc(rankings.rank)],
    });

    // Kelompokkan atlet yang memiliki totalSkor, jmlPlus, jml6, jml5 identik
    const tiedGroups: any[] = [];
    let currentGroup: any[] = [];

    for (let i = 0; i < catRankings.length; i++) {
      const r = catRankings[i]!;
      const next = i < catRankings.length - 1 ? catRankings[i + 1] : null;

      const p = partMap.get(r.participantId);
      const item = {
        ...r,
        participantName: p?.name || "-",
        uniqueId: p?.uniqueId || "-",
        kontingen: p?.kontingen || "-",
      };

      currentGroup.push(item);

      const isSameAsNext =
        next &&
        next.totalSkor === r.totalSkor &&
        next.jmlPlus === r.jmlPlus &&
        next.jml6 === r.jml6 &&
        next.jml5 === r.jml5;

      if (!isSameAsNext) {
        if (currentGroup.length > 1) {
          tiedGroups.push([...currentGroup]);
        }
        currentGroup = [];
      }
    }

    return c.json({
      success: true,
      tiedGroups,
      totalTiedGroups: tiedGroups.length,
    });
  } catch (error: any) {
    return c.json({ success: false, message: error.message }, 500);
  }
});

// ==========================================
// 2. POST /admin/rankings/shootoff - Simpan Hasil Shoot-Off & Kunci Posisi Rank Definitif
// ==========================================
shootoffRouter.post("/rankings/shootoff", async (c) => {
  try {
    const body = await c.req.json();
    const {
      categoryId,
      tahap = "KUALIFIKASI",
      items, // untuk KUALIFIKASI / ELIMINASI (Array atlet dengan skor panah SO)
      matchId, // untuk ADUAN
      shootoffScoreA, // untuk ADUAN
      shootoffScoreB, // untuk ADUAN
      shootoffClosest, // untuk ADUAN ('A' | 'B')
      winnerId: manualWinnerId, // untuk ADUAN (opsional jika ingin override)
      notes = "",
    } = body;

    if (!categoryId) {
      return c.json({ success: false, message: "Parameter tidak lengkap (categoryId wajib)" }, 400);
    }

    const category = await db.query.eventCategories.findFirst({
      where: isUUID(categoryId)
        ? eq(eventCategories.id, categoryId)
        : eq(eventCategories.slug, categoryId),
    });
    const slug = category?.slug || categoryId;
    const targetFaceType = category?.targetFaceType || "RING_6";

    // 🏹 A. CABANG ADUAN (Head-to-Head 1-on-1)
    if (tahap === "ADUAN") {
      if (!matchId) {
        return c.json({ success: false, message: "Parameter matchId wajib untuk Aduan" }, 400);
      }

      const match = await db.query.aduanMatches.findFirst({
        where: eq(aduanMatches.id, matchId),
      });

      if (!match) {
        return c.json({ success: false, message: "Match aduan tidak ditemukan" }, 404);
      }

      // Evaluasi pemenang via @sangsakala/engine
      let definitiveWinnerId = manualWinnerId;
      if (!definitiveWinnerId) {
        const soResult = evaluateAduanShootoff({
          scoreA: shootoffScoreA || "0",
          scoreB: shootoffScoreB || "0",
          shootoffClosest: shootoffClosest || null,
          targetFaceType,
        });

        if (soResult.winner === "A") {
          definitiveWinnerId = match.participantAId;
        } else if (soResult.winner === "B") {
          definitiveWinnerId = match.participantBId;
        }
      }

      if (!definitiveWinnerId) {
        return c.json(
          {
            success: false,
            message: "Tidak dapat menentukan pemenang (skor seri memerlukan penentuan panah terdekat / closest)",
          },
          400
        );
      }

      await db
        .update(aduanMatches)
        .set({
          shootoffScoreA: String(shootoffScoreA || ""),
          shootoffScoreB: String(shootoffScoreB || ""),
          shootoffClosest: shootoffClosest || null,
          winnerId: definitiveWinnerId,
          status: "DONE",
        })
        .where(eq(aduanMatches.id, matchId));

      await db.insert(activityLogs).values({
        action: "record_shootoff",
        userName: "Admin",
        detail: {
          categoryId,
          tahap,
          matchId,
          winnerId: definitiveWinnerId,
          shootoffScoreA,
          shootoffScoreB,
          shootoffClosest,
        },
      });

      // Picu invalidasi cache & socket
      notifyViewerRealtime(slug);

      return c.json({
        success: true,
        message: "Hasil Shoot-Off Aduan berhasil disimpan.",
        winnerId: definitiveWinnerId,
      });
    }

    // 🎯 B. CABANG KUALIFIKASI & ELIMINASI (Multi-Peserta)
    if (!items || !Array.isArray(items) || items.length === 0) {
      return c.json({ success: false, message: "Parameter items array wajib dan tidak boleh kosong" }, 400);
    }

    // Hitung peringkat definitif grup via @sangsakala/engine
    const minRank = Math.min(...items.map((i: any) => Number(i.rank || 1)));
    const engineResolution = resolveTiedGroupRankings(
      minRank,
      items.map((item: any) => ({
        participantId: item.participantId,
        shootoffScore: item.score || item.shootoffScore || "0",
        isClosest: Boolean(item.isClosest),
      })),
      targetFaceType
    );

    // Map hasil resolusi engine atau pertahankan override rank dari request jika disediakan
    const rankMap = new Map(
      engineResolution.resolvedRankings.map((r) => [r.participantId, r.rank])
    );

    for (const item of items) {
      const pId = item.participantId;
      // Gunakan ranking dari engine jika tidak di-override manual
      const newRank = item.rank !== undefined ? Number(item.rank) : rankMap.get(pId) || 1;
      const score = String(item.score || item.shootoffScore || "0");
      const isClosest = Boolean(item.isClosest);

      const rankRec = await db.query.rankings.findFirst({
        where: and(
          eq(rankings.categoryId, categoryId),
          eq(rankings.tahap, tahap),
          eq(rankings.participantId, pId)
        ),
      });

      if (rankRec) {
        await db
          .update(rankings)
          .set({
            rank: newRank,
            shootoffScore: score,
            shootoffClosest: isClosest,
            shootoffNotes: notes,
            isShootoffDone: true,
            isShootoffWinner: false,
            needsShootoff: false,
          })
          .where(eq(rankings.id, rankRec.id));
      }
    }

    await db.insert(activityLogs).values({
      action: "record_shootoff",
      userName: "Admin",
      detail: {
        categoryId,
        tahap,
        itemsCount: items.length,
        hasRemainingTie: engineResolution.hasRemainingTie,
      },
    });

    notifyViewerRealtime(slug);

    return c.json({
      success: true,
      message: `Hasil Shoot-Off ${tahap === "ELIMINASI" ? "Eliminasi" : "Kualifikasi"} berhasil disimpan. Peringkat definitif diperbarui.`,
      resolvedRankings: engineResolution.resolvedRankings,
      hasRemainingTie: engineResolution.hasRemainingTie,
    });
  } catch (error: any) {
    return c.json({ success: false, message: error.message }, 500);
  }
});

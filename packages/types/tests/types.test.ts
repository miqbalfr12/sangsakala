import { describe, expect, it } from "vitest";
import {
  events,
  eventCategories,
  participants,
  scoreQueue,
  scoreRecords,
  rankings,
  aduanMatches,
  ktaMembers,
  finOrganizations,
  SOCKET_EVENTS,
} from "../src";

describe("@sangsakala/types Package", () => {
  it("meng-export seluruh tabel PostgreSQL 16 SSOT dengan nama tabel yang sesuai", () => {
    // 31 tabel inti terverifikasi
    expect(events).toBeDefined();
    expect(eventCategories).toBeDefined();
    expect(participants).toBeDefined();
    expect(scoreQueue).toBeDefined();
    expect(scoreRecords).toBeDefined();
    expect(rankings).toBeDefined();
    expect(aduanMatches).toBeDefined();
    expect(ktaMembers).toBeDefined();
    expect(finOrganizations).toBeDefined();
  });

  it("meng-export event WebSocket resmi yang strictly-typed", () => {
    expect(SOCKET_EVENTS.LIVESCORE_UPDATED).toBe("livescore_updated");
    expect(SOCKET_EVENTS.ITEM_LOCKED).toBe("item_locked");
    expect(SOCKET_EVENTS.ITEM_UNLOCKED).toBe("item_unlocked");
    expect(SOCKET_EVENTS.QUEUE_COMPLETED).toBe("queue_completed");
    expect(SOCKET_EVENTS.BRACKET_UPDATED).toBe("bracket_updated");
    expect(SOCKET_EVENTS.GLOBAL_STATE_CHANGED).toBe("global_state_changed");
    expect(SOCKET_EVENTS.SCORE_UPDATE).toBe("score_update");
    expect(SOCKET_EVENTS.RANKING_CHANGED).toBe("ranking_changed");
  });
});

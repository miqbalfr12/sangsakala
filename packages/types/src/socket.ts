/**
 * Nama-nama event resmi WebSocket pada ekosistem Sangsakala
 * Mengacu pada RECODE_MASTER_PLAN.md §6.2
 */
export const SOCKET_EVENTS = {
  // Live Scoreboard
  LIVESCORE_UPDATED: "livescore_updated",
  RANKING_CHANGED: "ranking_changed",

  // Queue Mutex Locking (Runner & Data Entry)
  ITEM_LOCKED: "item_locked",
  ITEM_UNLOCKED: "item_unlocked",
  QUEUE_COMPLETED: "queue_completed",

  // Aduan Bracket
  BRACKET_UPDATED: "bracket_updated",
  MATCH_FINALIZED: "match_finalized",

  // Global Tournament State
  GLOBAL_STATE_CHANGED: "global_state_changed",
  STAGE_LOCK_CHANGED: "stage_lock_changed",

  // Scoring Mutation
  SCORE_UPDATE: "score_update",
} as const;

export type SocketEventName = typeof SOCKET_EVENTS[keyof typeof SOCKET_EVENTS];

export interface LiveScoreUpdatedPayload {
  eventId: string;
  categoryId: string;
  tahap: string;
  timestamp: number;
}

export interface ItemLockPayload {
  queueId: string;
  panitiaName: string;
  uniqueKey: string;
  kategori?: string;
}

export interface ItemUnlockPayload {
  queueId: string;
  panitiaName?: string;
  uniqueKey: string;
  kategori?: string;
}

export interface QueueCompletedPayload {
  queueId: string;
  panitiaName: string;
  uniqueKey: string;
  kategori?: string;
  reason?: "DONE" | "BLUR" | "SKIPPED";
}

export interface BracketUpdatedPayload {
  eventId: string;
  categoryId: string;
  matchNumber: number;
  winnerId?: string;
  round?: string;
}

export interface GlobalStateChangedPayload {
  eventId: string;
  activeGelombang?: number;
  activeRambahan?: number;
  stage?: string;
}

export interface ScoreUpdatePayload {
  eventId: string;
  categoryId: string;
  participantId: string;
  rambahanNumber: number;
  total: number;
  scores: string[];
}

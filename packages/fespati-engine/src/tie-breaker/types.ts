import { ScoreMetrics, TargetFaceType } from "../target-faces/types";

export interface ParticipantScoreRecord {
  participantId: string;
  name?: string;
  metrics: ScoreMetrics;
}

export interface TiedParticipantGroup {
  startIndex: number;
  expectedRankStart: number;
  expectedRankEnd: number;
  participants: ParticipantScoreRecord[];
}

export interface ShootoffAduanInput {
  scoreA: string | number;
  scoreB: string | number;
  shootoffClosest?: "A" | "B" | null;
  targetFaceType?: TargetFaceType | string | null;
}

export interface ShootoffAduanResult {
  winner: "A" | "B" | "TIED";
  scoreA: number;
  scoreB: number;
  isClosestWin: boolean;
  reason: string;
}

export interface MultiParticipantShootoffInput {
  participantId: string;
  shootoffScore: string | number;
  isClosest?: boolean;
}

export interface ResolvedRankItem {
  participantId: string;
  rank: number;
  shootoffScore: string;
  isClosest: boolean;
}

export interface MultiParticipantShootoffResult {
  resolvedRankings: ResolvedRankItem[];
  hasRemainingTie: boolean;
  unresolvedParticipantIds: string[];
}

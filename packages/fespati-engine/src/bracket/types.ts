export type SupportedBaganSize = 2 | 4 | 8 | 16 | 32 | 64;

export interface SeedingPairing {
  matchNumber: number;
  seedA: number;
  seedB: number;
}

export interface BracketAdvancementRoute {
  winnerTarget?: {
    matchNumber: number;
    slot: "A" | "B";
  };
  loserTarget?: {
    matchNumber: number;
    slot: "A" | "B";
  };
}

export interface ByeMatchEvaluation {
  isBye: boolean;
  winnerParticipantId?: string;
  hasOpponent: boolean;
  reason: string;
}

export interface PodiumPlaces {
  goldWinnerId: string;
  silverWinnerId: string;
  bronzeWinnerId?: string;
  fourthPlaceId?: string;
}

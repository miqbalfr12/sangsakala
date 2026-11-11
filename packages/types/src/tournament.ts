export type TournamentStage = "KUALIFIKASI" | "ELIMINASI" | "ADUAN";

export type TargetFaceType =
  | "RING_6"
  | "RING_5"
  | "MEGA_MENDUNG"
  | "BANDULAN"
  | "RING_PUTA"
  | "PUTA"
  | "ZHAMBY";

export type GenderType = "L" | "P" | "All";

export type PaymentStatus = "PENDING" | "PAID" | "VERIFIED" | "REJECTED" | "REFUNDED";

export type KtaRequirement = "REQUIRED" | "HYBRID" | "NOT_REQUIRED";

export type PaymentMethod = "PAYMENT_GATEWAY" | "HYBRID" | "MANUAL";

export interface CategorySummary {
  id: string;
  slug: string;
  name: string;
  targetFaceType: TargetFaceType;
  isOfficial: boolean;
  isExhibition?: boolean;
  price: number;
  gender: GenderType;
  maxAge?: number | null;
}

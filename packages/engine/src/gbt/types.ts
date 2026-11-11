export interface GbtSlot {
  gelombang: number;
  bantalan: number;
  target: string;
  label: string; // misal "1-10A"
}

export interface GbtPackingConfig {
  startGelombang?: number;
  startBantalan?: number;
  maxBantalan?: number;
  targetPerBantalan?: number;
}

export interface ParticipantGbtRecord {
  id: string;
  name?: string | null;
  isGbtKualManual?: boolean;
  gelombangKual?: number | null;
  bantalanKual?: number | null;
  targetKual?: string | null;
  gbtKualLabel?: string | null;
  paymentSeq?: number | null;
  paymentVerifiedAt?: string | Date | null;
  createdAt?: string | Date | null;
}

export interface PackedGbtResult {
  participantId: string;
  slot: GbtSlot | null;
  isManualPreserved: boolean;
  isOfficialExempt: boolean;
}

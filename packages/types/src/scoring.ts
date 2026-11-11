export interface QueueItem {
  id?: string;
  queueId?: string;
  "ID Peserta": string;
  "Nama Peserta": string;
  Kategori: string;
  Tahapan: string;
  "URL Foto"?: string;
  fileName?: string;
  runnerName?: string;
  dataEntryName?: string;
  status?: "PENDING" | "DONE" | "BLUR";
  isDirectCorrection?: boolean;
  scores?: string[];
}

export interface RambahanDisplayData {
  rambahanNumber: number;
  scores: string[];
  total: number;
  isFilled: boolean;
  photoUrl?: string | null;
}

export interface ScoreSubmissionPayload {
  pin: string;
  queueId: string;
  participantId: string;
  categoryId: string;
  tahap: string;
  rambahans: {
    rambahan: number;
    scores: string[];
  }[];
  dataEntryName: string;
}

export interface ShootoffSubmissionPayload {
  pin: string;
  categoryId: string;
  participantId: string;
  tahap: string;
  shootoffScore: string | number;
  shootoffClosest?: boolean;
  shootoffNotes?: string;
}

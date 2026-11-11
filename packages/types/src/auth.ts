export interface UserTokenPayload {
  userId: string;
  name: string;
  role: string;
  eventId?: string | null;
  orgId?: string | null;
}

export type PanitiaRole = "SUPERADMIN" | "ADMIN_EVENT" | "RUNNER" | "DATA_ENTRY";

/**
 * 6-Role RBAC untuk Sistem Keuangan Sangsakala
 * Mengacu pada RECODE_MASTER_PLAN.md §6.2
 */
export type FinanceRole =
  | "platform_admin"
  | "org_admin"
  | "approver"
  | "treasurer"
  | "applicant"
  | "auditor";

export interface PinAuthResult {
  authorized: boolean;
  userName: string;
  role: string;
  isCached?: boolean;
}

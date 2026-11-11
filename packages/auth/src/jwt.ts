import jwt, { type SignOptions } from "jsonwebtoken";
import { UserTokenPayload } from "@sangsakala/types";

export const DEFAULT_JWT_SECRET =
  process.env.JWT_SECRET || "sangsakala-super-secret-jwt-key-2026-fespati";
export const DEFAULT_ACCESS_TOKEN_EXPIRY = "4h";

/**
 * Membuat JWT Access Token baru untuk user/panitia
 */
export function signAccessToken(
  payload: UserTokenPayload,
  secret: string = DEFAULT_JWT_SECRET,
  expiresIn: string = DEFAULT_ACCESS_TOKEN_EXPIRY
): string {
  const { ...cleanPayload } = payload;
  const options: SignOptions = {
    expiresIn: expiresIn as SignOptions["expiresIn"],
  };
  return jwt.sign(cleanPayload, secret, options);
}

/**
 * Verifikasi integritas token dan ekstrak UserTokenPayload
 */
export function verifyAccessToken(
  token: string,
  secret: string = DEFAULT_JWT_SECRET
): UserTokenPayload | null {
  try {
    return jwt.verify(token, secret) as UserTokenPayload;
  } catch {
    return null;
  }
}

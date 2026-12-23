import crypto from "node:crypto";
import type { AdminRole } from "@/types/cricket";

export const SESSION_COOKIE_NAME = "npl_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function isEnvAuthConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_SUPER_PASSWORD?.trim() ||
      process.env.ADMIN_SCORER_PASSWORD?.trim()
  );
}

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    `${process.env.ADMIN_SUPER_PASSWORD ?? ""}:${process.env.ADMIN_SCORER_PASSWORD ?? ""}:npl_local_fallback`
  );
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyEnvPassword(password: string): AdminRole | null {
  const superPass = process.env.ADMIN_SUPER_PASSWORD?.trim();
  const scorerPass = process.env.ADMIN_SCORER_PASSWORD?.trim();
  if (superPass && safeEqual(password, superPass)) return "super_admin";
  if (scorerPass && safeEqual(password, scorerPass)) return "live_scorer";
  return null;
}

export function createSessionToken(role: AdminRole): string {
  const payload = Buffer.from(
    JSON.stringify({ role, exp: Date.now() + SESSION_TTL_MS })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): { role: AdminRole } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");

  if (!safeEqual(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { role?: AdminRole; exp?: number };
    if (!decoded.role || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    if (decoded.role !== "super_admin" && decoded.role !== "live_scorer") {
      return null;
    }
    return { role: decoded.role };
  } catch {
    return null;
  }
}

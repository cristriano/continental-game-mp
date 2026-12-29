// Security primitives (B3/B4) — node:crypto only, no new dependencies.

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_KEYLEN = 64;

// B3: password hashing with a per-password random salt.
// Stored format: "salt:hash" (both hex). The plaintext is never stored.
export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(String(password), salt, SCRYPT_KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

// B3: constant-time verification against a stored "salt:hash".
export function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const sep = stored.indexOf(":");
  if (sep <= 0) return false;
  const salt = stored.slice(0, sep);
  const hash = stored.slice(sep + 1);
  if (!salt || !hash) return false;
  const candidate = scryptSync(String(password ?? ""), salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

// B4: constant-time token comparison (seatToken, inviteToken).
// Length mismatch fails without comparing contents; equal-length strings are
// compared with timingSafeEqual.
export function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

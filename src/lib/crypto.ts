import crypto from "crypto";
import { getEnv } from "@/lib/env";

export function hashWithPepper(rawValue: string): string {
  const pepper = getEnv().KIOSK_TOKEN_PEPPER;
  return crypto.createHash("sha256").update(`${rawValue}:${pepper}`).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function generateStudentQrToken(studentCode: string, version: number): {
  rawToken: string;
  tokenHash: string;
} {
  const nonce = crypto.randomBytes(12).toString("base64url");
  const payload = `BK:${studentCode}:V${version}:${nonce}`;
  const sig = crypto
    .createHmac("sha256", getEnv().KIOSK_TOKEN_PEPPER)
    .update(payload)
    .digest("base64url")
    .slice(0, 16);
  const rawToken = `${payload}.${sig}`;
  return { rawToken, tokenHash: hashWithPepper(rawToken) };
}

export async function hashPin(pin: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(pin, salt, 32, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `${salt}:${derived.toString("hex")}`;
}

export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(pin, salt, 32, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return safeEqualHex(derived.toString("hex"), expectedHex);
}

export function computeHmacSha256(rawBody: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function verifyHmacSignature(
  rawBody: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) return false;
  const cleanSig = signature.replace(/^sha256=/, "").trim();
  const expected = computeHmacSha256(rawBody, secret);
  return safeEqualHex(cleanSig, expected);
}

import crypto from "crypto";

/**
 * AES-256-GCM helpers for encrypting PaysafeCard PINs at rest.
 *
 * Env var required: PAYSAFE_PIN_ENCRYPTION_KEY
 *   A 32-byte key, hex-encoded (64 hex characters). Generate one with:
 *     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
 *   Keep this out of source control (.env.local / hosting provider secrets
 *   only). If you ever rotate it, old PINs encrypted under the previous
 *   key become undecryptable — decrypt and re-encrypt them first if you
 *   need to rotate.
 *
 * This protects PINs at rest in the database. It is NOT a substitute for
 * verifying the voucher with PaysafeCard — see app/api/paysafecard/route.ts
 * and app/admin/page.tsx for where that human verification step happens.
 */

function getKey(): Buffer {
  const hex = process.env.PAYSAFE_PIN_ENCRYPTION_KEY;
  if (!hex || hex.length !== 64) {
    throw new Error(
      "PAYSAFE_PIN_ENCRYPTION_KEY must be set to a 64-character hex string (32 bytes)."
    );
  }
  return Buffer.from(hex, "hex");
}

/** Returns "iv:authTag:ciphertext", all hex-encoded, joined with ':'. */
export function encryptPin(plainPin: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(12); // standard IV size for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plainPin, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString("hex"), authTag.toString("hex"), ciphertext.toString("hex")].join(":");
}

export function decryptPin(packed: string): string {
  const key = getKey();
  const [ivHex, tagHex, dataHex] = packed.split(":");
  if (!ivHex || !tagHex || !dataHex) {
    throw new Error("Malformed encrypted PIN value.");
  }
  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(tagHex, "hex");
  const ciphertext = Buffer.from(dataHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString("utf8");
}

/** 16-digit PaysafeCard PIN check — adjust if your vouchers differ. */
export function isValidPinFormat(pin: string): boolean {
  return /^\d{16}$/.test(pin);
}

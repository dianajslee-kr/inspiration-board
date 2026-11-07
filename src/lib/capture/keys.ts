// Capture keys let the iPhone Shortcut / bookmarklet save without a browser sign-in.
// We store only a fingerprint (hash) of the key, never the key itself.
import { createHash, randomBytes } from "crypto";

export function newCaptureKey() {
  return "ibk_" + randomBytes(24).toString("base64url");
}

export function hashKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

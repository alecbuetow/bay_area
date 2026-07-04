import crypto from "crypto";

// One-way hash so raw IPs are never stored or published. Same IP always
// produces the same hash (needed for dedup), but the hash can't be reversed
// back to the IP without the salt, which stays server-side only.
export function hashIp(ip) {
  const salt = process.env.IP_HASH_SALT;
  if (!salt) throw new Error("IP_HASH_SALT is not set");
  return crypto.createHash("sha256").update(ip + salt).digest("hex");
}

// Works both on Vercel (which sets x-forwarded-for) and locally.
export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

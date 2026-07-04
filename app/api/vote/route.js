import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { hashIp, getClientIp } from "@/lib/hash";

const AGE_BUCKETS = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"];

export async function POST(request) {
  const body = await request.json();
  const { regionId, regionName, inBayArea, sessionId, city, ageBucket } = body;

  if (!regionId || !regionName || typeof inBayArea !== "boolean" || !sessionId) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (ageBucket && !AGE_BUCKETS.includes(ageBucket)) {
    return NextResponse.json({ error: "Invalid age bucket" }, { status: 400 });
  }

  const ip = getClientIp(request);
  const ipHash = hashIp(ip);
  const pool = getPool();

  // Upsert: same region + ip_hash overwrites the previous vote instead of
  // rejecting it, so people can change their mind without stacking rows.
  await pool.query(
    `INSERT INTO votes (region_id, region_name, in_bay_area, ip_hash, session_id, city, age_bucket)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (region_id, ip_hash)
     DO UPDATE SET in_bay_area = EXCLUDED.in_bay_area,
                    session_id = EXCLUDED.session_id,
                    city = EXCLUDED.city,
                    age_bucket = EXCLUDED.age_bucket,
                    created_at = now()`,
    [regionId, regionName, inBayArea, ipHash, sessionId, city || null, ageBucket || null]
  );

  return NextResponse.json({ ok: true });
}

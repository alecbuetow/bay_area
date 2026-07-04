import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function GET() {
  const pool = getPool();
  const { rows } = await pool.query(
    `SELECT
       region_id,
       region_name,
       COUNT(*) FILTER (WHERE in_bay_area) AS yes_votes,
       COUNT(*) FILTER (WHERE NOT in_bay_area) AS no_votes
     FROM votes
     GROUP BY region_id, region_name`
  );

  // Shape as a lookup keyed by region_id so the map can join it directly
  // against GeoJSON feature properties.
  const results = {};
  for (const row of rows) {
    const yes = Number(row.yes_votes);
    const no = Number(row.no_votes);
    results[row.region_id] = {
      name: row.region_name,
      yes,
      no,
      total: yes + no,
      pctYes: yes + no > 0 ? yes / (yes + no) : null,
    };
  }

  return NextResponse.json(results);
}

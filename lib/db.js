import { Pool } from "pg";

// Reused across warm serverless invocations. Vercel + most managed Postgres
// providers (Neon, Supabase, Vercel Postgres) support this pattern fine.
let pool;

export function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL?.includes("localhost")
        ? false
        : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return pool;
}

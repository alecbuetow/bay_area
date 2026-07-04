-- Run this once against your Postgres database before deploying.

CREATE TABLE IF NOT EXISTS votes (
  id            SERIAL PRIMARY KEY,
  region_id     TEXT NOT NULL,       -- GEOID from TIGER Places (stable id per city)
  region_name   TEXT NOT NULL,       -- human-readable city name, denormalized for convenience
  in_bay_area   BOOLEAN NOT NULL,    -- true = yes, false = no
  ip_hash       TEXT NOT NULL,       -- sha256(ip + salt), never store raw IP
  session_id    TEXT NOT NULL,       -- client-generated UUID, stored in a cookie
  city          TEXT,                -- optional self-reported city (kept exact here, bucketed on export)
  age_bucket    TEXT,                -- optional self-reported age range, e.g. "25-34"
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- One vote per region per IP. Re-voting updates the existing row (see ON CONFLICT in the API route)
  -- instead of creating duplicates, so people can change their mind.
  CONSTRAINT one_vote_per_ip_per_region UNIQUE (region_id, ip_hash)
);

CREATE INDEX IF NOT EXISTS idx_votes_region ON votes (region_id);

-- View used for the public/open-sourced export: drops session_id, rounds timestamp to the day,
-- and leaves city/age as-is here (bucket further in your export script per the earlier privacy plan).
CREATE OR REPLACE VIEW votes_public AS
SELECT
  region_id,
  region_name,
  in_bay_area,
  ip_hash,
  city,
  age_bucket,
  date_trunc('day', created_at) AS vote_date
FROM votes;

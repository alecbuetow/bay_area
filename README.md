# Bay Area Poll

Next.js + Leaflet + Postgres. Click a city, vote yes/no on whether it's the Bay Area.

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL and IP_HASH_SALT
```

Generate a real salt:

```bash
openssl rand -hex 32
```

Create the schema against your Postgres instance:

```bash
psql "$DATABASE_URL" -f schema.sql
```

Convert your TIGER shapefile and drop the result into `public/geo/` — see
`scripts/convert-shapefile.md`.

```bash
npm run dev
```

## Deploying

1. Push to GitHub, import the repo into Vercel.
2. Add a Postgres database (Vercel Postgres, Neon, or Supabase all work) and
   copy its connection string into the Vercel project's environment variables
   as `DATABASE_URL`.
3. Add `IP_HASH_SALT` as an env var too — generate it once, never commit it,
   never rotate it (rotating breaks dedup for anyone who already voted).
4. Run `schema.sql` against the production database once, same as local.
5. Deploy.

## Publishing the open dataset

Query `votes_public` (defined in `schema.sql`) rather than `votes` directly —
it already excludes `session_id` and rounds timestamps to the day. Before
publishing, additionally:

- Bucket `city` to county/metro level if you want tighter anonymity than
  exact self-reported city.
- Confirm no single row is unique across `(region_id, city, age_bucket,
  vote_date)` — if something is, coarsen further until it isn't.

A simple export:

```bash
psql "$DATABASE_URL" -c "\copy votes_public TO 'votes_export.csv' CSV HEADER"
```

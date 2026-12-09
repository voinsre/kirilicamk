// Creates (or updates) the engagement tables in one Postgres schema. Safe to run again.
//   node scripts/engage/migrate.mjs kmk_dev     (local development and previews)
//   node scripts/engage/migrate.mjs kmk         (production)
// Reads DATABASE_URL_UNPOOLED (or DATABASE_URL) from the environment, else from .env.local.
import { neon } from '@neondatabase/serverless';
import { existsSync } from 'node:fs';

const schema = process.argv[2];
if (!schema || !/^[a-z_][a-z0-9_]{0,30}$/.test(schema)) {
  console.error('usage: node scripts/engage/migrate.mjs <schema>   (lowercase letters, digits, underscore)');
  process.exit(1);
}
if (!process.env.DATABASE_URL && existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL is not set'); process.exit(1); }

const sql = neon(url);
const s = `"${schema}"`;
const steps = [
  `CREATE SCHEMA IF NOT EXISTS ${s}`,

  // one row per item: the numbers the site shows
  `CREATE TABLE IF NOT EXISTS ${s}.item_stats (
     kind text NOT NULL CHECK (kind IN ('font','motion')),
     item_id text NOT NULL,
     likes integer NOT NULL DEFAULT 0,
     downloads integer NOT NULL DEFAULT 0,
     comments integer NOT NULL DEFAULT 0,
     PRIMARY KEY (kind, item_id)
   )`,

  // one row per visitor per item
  `CREATE TABLE IF NOT EXISTS ${s}.likes (
     kind text NOT NULL,
     item_id text NOT NULL,
     visitor_id text NOT NULL,
     ip_hash text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (kind, item_id, visitor_id)
   )`,

  `CREATE TABLE IF NOT EXISTS ${s}.comments (
     id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     kind text NOT NULL CHECK (kind IN ('font','motion')),
     item_id text NOT NULL,
     name text NOT NULL,
     body text NOT NULL,
     lang text NOT NULL,
     status text NOT NULL CHECK (status IN ('published','held','deleted')),
     reason text,
     created_at timestamptz NOT NULL DEFAULT now(),
     report_count integer NOT NULL DEFAULT 0,
     approved boolean NOT NULL DEFAULT false,
     notified_at timestamptz,
     body_hash text NOT NULL,
     visitor_id text NOT NULL,
     ip_hash text NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS comments_item ON ${s}.comments (kind, item_id, status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS comments_status ON ${s}.comments (status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS comments_hash ON ${s}.comments (body_hash, created_at)`,

  // one report per visitor and per address for each comment
  `CREATE TABLE IF NOT EXISTS ${s}.reports (
     comment_id bigint NOT NULL REFERENCES ${s}.comments(id) ON DELETE CASCADE,
     visitor_id text NOT NULL,
     ip_hash text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (comment_id, ip_hash)
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS reports_visitor ON ${s}.reports (comment_id, visitor_id)`,

  // rate-limit and dedupe events; old rows are pruned by the app
  `CREATE TABLE IF NOT EXISTS ${s}.rate_events (
     id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     action text NOT NULL,
     key text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS rate_events_lookup ON ${s}.rate_events (action, key, created_at)`,
  `CREATE INDEX IF NOT EXISTS rate_events_age ON ${s}.rate_events (created_at)`,
];

for (const text of steps) await sql.query(text);
const tables = await sql.query(
  `SELECT table_name FROM information_schema.tables WHERE table_schema = $1 ORDER BY table_name`, [schema]);
console.log(`${schema}: ${tables.map((t) => t.table_name).join(', ')}`);

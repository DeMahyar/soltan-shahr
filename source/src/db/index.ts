import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// The game is offline-first: the database only powers optional cloud backups.
// Nothing here may throw at import time, so builds succeed without any environment variable.
const globalForDb = globalThis as typeof globalThis & { __arenaNextJsPostgresqlPool?: Pool };

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  globalForDb.__arenaNextJsPostgresqlPool ??= new Pool({ connectionString: url });
  return drizzle(globalForDb.__arenaNextJsPostgresqlPool);
}

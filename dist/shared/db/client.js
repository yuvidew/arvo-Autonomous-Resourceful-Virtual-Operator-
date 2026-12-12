// Creates the shared Drizzle database client (node-postgres over Neon's pooled connection).
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { requireEnv } from '../config/env.js';
import * as schema from './schema/index.js';
/** Connections per process when DATABASE_POOL_MAX is not set. */
const DEFAULT_POOL_MAX = 5;
const pool = new Pool({
    connectionString: requireEnv('DATABASE_URL'),
    // Trigger.dev tasks should set DATABASE_POOL_MAX=1 (one connection per run); the web server can use more
    max: Number(process.env.DATABASE_POOL_MAX ?? DEFAULT_POOL_MAX)
});
// An idle connection can error asynchronously; without a handler that crashes the process
pool.on('error', (err) => console.error('pg pool error', err.message));
/** Drizzle client. Uses the pooled DATABASE_URL; schema pushes use the unpooled URL (see drizzle.config.ts). */
export const db = drizzle({ client: pool, schema });

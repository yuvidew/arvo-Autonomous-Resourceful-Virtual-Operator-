// Creates the shared Drizzle database client (node-postgres over Neon's pooled connection).
import { drizzle } from 'drizzle-orm/node-postgres';
import { requireEnv } from '../config/env.js';
import * as schema from './schema/index.js';
/** Drizzle client. Uses the pooled DATABASE_URL; migrations use the unpooled URL (see drizzle.config.ts). */
export const db = drizzle(requireEnv('DATABASE_URL'), { schema });

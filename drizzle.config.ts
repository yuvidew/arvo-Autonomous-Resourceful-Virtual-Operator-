// Drizzle Kit configuration: where the schema lives and where migrations are written.
import { defineConfig } from 'drizzle-kit'

// Load .env for local runs (drizzle-kit does not read it on its own)
try {
  process.loadEnvFile()
} catch {
  // No .env file present: rely on the existing process environment
}

export default defineConfig({
  schema: './src/shared/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    // Neon recommends the direct (non-pooled) URL for migrations
    url: process.env.DATABASE_URL_UNPOOLED!,
  },
})

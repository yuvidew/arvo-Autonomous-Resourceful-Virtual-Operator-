// Initializes Sentry; preloaded with `node --import` so it runs before any other module is imported.
import * as Sentry from '@sentry/node';
/** Fraction of requests traced in production (100% in development). */
const PRODUCTION_TRACES_SAMPLE_RATE = 0.1;
// Load .env for local runs; in production the platform provides real env vars.
// Needed here because this file runs before src/shared/config/env.ts.
try {
    process.loadEnvFile();
}
catch {
    // No .env file present: rely on the existing process environment
}
const isDevelopment = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === undefined;
// Without a DSN the SDK stays disabled, so local runs without Sentry still work
Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.RAILWAY_ENVIRONMENT_NAME ?? process.env.NODE_ENV ?? 'development',
    // Railway exposes the deployed commit; ties issues to the release that introduced them
    release: process.env.SENTRY_RELEASE ?? process.env.RAILWAY_GIT_COMMIT_SHA,
    tracesSampleRate: isDevelopment ? 1.0 : PRODUCTION_TRACES_SAMPLE_RATE,
    // Capture local variable values in stack frames
    includeLocalVariables: true
});

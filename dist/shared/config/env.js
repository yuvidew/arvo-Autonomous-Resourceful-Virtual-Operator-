// Loads and exposes environment configuration used across modules.
// Load .env for local runs; in production the platform provides real env vars
try {
    process.loadEnvFile();
}
catch {
    // No .env file present: rely on the existing process environment
}
/**
 * Reads a required environment variable.
 * @param name - The variable name.
 * @returns The variable's value.
 * @throws If the variable is missing or empty.
 */
export const requireEnv = (name) => {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
};

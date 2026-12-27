import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.string().default('5000').transform((value) => Number(value)),
  CLIENT_ORIGIN: z.string().url().optional().nullable(),
  API_BASE_URL: z.string().url().optional().nullable(),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  SESSION_SECRET: z.string().min(16, 'SESSION_SECRET must be at least 16 characters'),
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  CORS_ORIGIN: z.string().optional().nullable(),
});

let parsed = null;

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

export function loadConfig(env = process.env) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => ` - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new ConfigError(`Missing or invalid required environment variables:\n${details}`);
  }
  parsed = result.data;
  return parsed;
}

export function getConfig() {
  if (!parsed) {
    parsed = loadConfig();
  }
  return parsed;
}

export function resetConfig() {
  parsed = null;
}

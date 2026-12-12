const path = require('path');
const dotenv = require('dotenv');

// Twelve-Factor III (Config): load environment variables from .env at startup
// Source: https://github.com/motdotla/dotenv#usage
dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });

/**
 * Parse a TCP port environment variable (1-65535) with a safe fallback.
 */
function parsePort(value, fallback) {
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid environment variable PORT: expected integer 1-65535, got "${value}"`);
  }
  return parsed;
}

/**
 * Parse comma-separated CORS origins from environment configuration.
 * Production requires explicit origin(s) and disallows wildcard '*'.
 */
function parseCorsOrigins(value, isProduction) {
  if (!value || value.trim() === '') {
    if (isProduction) {
      throw new Error('CORS_ORIGIN must be explicitly configured in production');
    }
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  if (value.trim() === '*') {
    if (isProduction) {
      throw new Error('Wildcard CORS_ORIGIN (*) is not allowed in production');
    }
    return '*';
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Load and freeze backend configuration from environment variables.
 */
function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';
  const rawDbPath = env.DB_PATH || './database.sqlite';
  const dbPath = path.isAbsolute(rawDbPath)
    ? rawDbPath
    : path.resolve(__dirname, rawDbPath);

  return Object.freeze({
    nodeEnv,
    isProduction,
    host: env.HOST || '127.0.0.1',
    port: parsePort(env.PORT, 3000),
    dbPath,
    dbVerbose: String(env.DB_VERBOSE).toLowerCase() === 'true',
    corsOrigins: parseCorsOrigins(env.CORS_ORIGIN, isProduction),
    loadConfig,
  });
}

const config = loadConfig();

module.exports = config;

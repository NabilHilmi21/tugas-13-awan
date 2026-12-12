// Twelve-Factor III (Config): centralize runtime configuration from import.meta.env
// Source: https://vite.dev/guide/env-and-mode

const MIN_POLL_INTERVAL_MS = 1000

function parsePollInterval(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed <= 0) return fallback
  return Math.max(parsed, MIN_POLL_INTERVAL_MS)
}

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  appTitle: import.meta.env.VITE_APP_TITLE || 'Task Management',
  appSubtitle: import.meta.env.VITE_APP_SUBTITLE || 'Tugas Cloud Computing',
  pollIntervalMs: parsePollInterval(import.meta.env.VITE_POLL_INTERVAL_MS, 3000),
} as const

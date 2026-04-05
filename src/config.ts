const DEFAULT_BASE_URL = "https://connpass.com/api/v2";
const DEFAULT_TIMEOUT_MS = 30000;
const DEFAULT_LOG_LEVEL = "info" as const;
const VALID_LOG_LEVELS = ["debug", "info", "error"] as const;

export interface ServerConfig {
  readonly apiKey: string | undefined;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  readonly logLevel: "debug" | "info" | "error";
}

function parseTimeoutMs(value: string | undefined): number {
  if (value === undefined) return DEFAULT_TIMEOUT_MS;
  const parsed = parseInt(value, 10);
  if (isNaN(parsed) || parsed <= 0) return DEFAULT_TIMEOUT_MS;
  return parsed;
}

function parseBaseUrl(value: string | undefined): string {
  if (!value) return DEFAULT_BASE_URL;
  return value.replace(/\/$/, "");
}

function parseLogLevel(value: string | undefined): "debug" | "info" | "error" {
  if (value !== undefined && (VALID_LOG_LEVELS as readonly string[]).includes(value)) {
    return value as "debug" | "info" | "error";
  }
  return DEFAULT_LOG_LEVEL;
}

export function getConfig(): ServerConfig {
  const apiKey = process.env.CONNPASS_API_KEY;

  if (!apiKey) {
    console.error(
      "警告: 環境変数CONNPASS_API_KEYが設定されていません。APIリクエストは失敗します。",
    );
  }

  return Object.freeze({
    apiKey,
    baseUrl: parseBaseUrl(process.env.CONNPASS_BASE_URL),
    timeoutMs: parseTimeoutMs(process.env.CONNPASS_TIMEOUT_MS),
    logLevel: parseLogLevel(process.env.LOG_LEVEL),
  });
}

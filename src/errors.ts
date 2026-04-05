export class ConnpassApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number | null,
    public readonly isNetworkError: boolean = false,
    public readonly isTimeoutError: boolean = false,
  ) {
    super(message);
    this.name = "ConnpassApiError";
  }
}

export function isRateLimitError(error: unknown): error is ConnpassApiError {
  return error instanceof ConnpassApiError && error.statusCode === 429;
}

export function isAuthError(error: unknown): error is ConnpassApiError {
  return error instanceof ConnpassApiError && error.statusCode === 401;
}

export function isServerError(error: unknown): error is ConnpassApiError {
  return (
    error instanceof ConnpassApiError &&
    error.statusCode !== null &&
    error.statusCode >= 500
  );
}

export function isNetworkError(error: unknown): error is ConnpassApiError {
  return error instanceof ConnpassApiError && error.isNetworkError;
}

export function isNotFoundError(error: unknown): error is ConnpassApiError {
  return error instanceof ConnpassApiError && error.statusCode === 404;
}

export function isTimeoutError(error: unknown): error is ConnpassApiError {
  return error instanceof ConnpassApiError && error.isTimeoutError;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ConnpassApiError) {
    console.error(error);
  }

  if (isAuthError(error)) {
    return "APIキーが無効です。環境変数CONNPASS_API_KEYに正しいAPIキーを設定してください。";
  }
  if (isRateLimitError(error)) {
    return "connpass APIのレート制限に達しました。少し時間を置いてから再度お試しください。";
  }
  if (isServerError(error)) {
    return "connpass APIが一時的に利用できません。しばらくしてから再度お試しください。";
  }
  if (isTimeoutError(error)) {
    return "connpass APIへのリクエストがタイムアウトしました。しばらくしてから再度お試しください。";
  }
  if (isNetworkError(error)) {
    return "connpass APIへの接続に失敗しました。ネットワーク接続を確認してください。";
  }
  if (error instanceof Error) {
    return `予期しないエラーが発生しました: ${error.message}`;
  }
  return "予期しないエラーが発生しました。";
}

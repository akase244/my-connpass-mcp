import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  ConnpassApiError,
  isRateLimitError,
  isAuthError,
  isServerError,
  isNetworkError,
  isTimeoutError,
  getErrorMessage,
} from "../src/errors.js";

describe("ConnpassApiError", () => {
  it("デフォルトでisTimeoutErrorはfalse", () => {
    const error = new ConnpassApiError("テストエラー", null);
    expect(error.isTimeoutError).toBe(false);
  });

  it("isTimeoutError=trueを設定できる", () => {
    const error = new ConnpassApiError("タイムアウト", null, false, true);
    expect(error.isTimeoutError).toBe(true);
  });

  it("isNetworkError=trueとisTimeoutError=falseを個別に設定できる", () => {
    const error = new ConnpassApiError("ネットワークエラー", null, true, false);
    expect(error.isNetworkError).toBe(true);
    expect(error.isTimeoutError).toBe(false);
  });

  it("isNetworkError=falseとisTimeoutError=trueを個別に設定できる", () => {
    const error = new ConnpassApiError("タイムアウト", null, false, true);
    expect(error.isNetworkError).toBe(false);
    expect(error.isTimeoutError).toBe(true);
  });

  it("nameが'ConnpassApiError'である", () => {
    const error = new ConnpassApiError("エラー", 500);
    expect(error.name).toBe("ConnpassApiError");
  });
});

describe("isTimeoutError", () => {
  it("isTimeoutError=trueのConnpassApiErrorに対してtrueを返す", () => {
    const error = new ConnpassApiError("タイムアウト", null, false, true);
    expect(isTimeoutError(error)).toBe(true);
  });

  it("isTimeoutError=falseのConnpassApiErrorに対してfalseを返す", () => {
    const error = new ConnpassApiError("ネットワークエラー", null, true, false);
    expect(isTimeoutError(error)).toBe(false);
  });

  it("通常のErrorオブジェクトに対してfalseを返す", () => {
    const error = new Error("通常エラー");
    expect(isTimeoutError(error)).toBe(false);
  });

  it("undefinedに対してfalseを返す", () => {
    expect(isTimeoutError(undefined)).toBe(false);
  });
});

describe("getErrorMessage - タイムアウトエラー", () => {
  it("タイムアウトエラー時に適切な日本語メッセージを返す", () => {
    const error = new ConnpassApiError("タイムアウト", null, false, true);
    const message = getErrorMessage(error);
    expect(message).toContain("タイムアウト");
    expect(message).not.toContain("予期しない");
  });
});

describe("getErrorMessage - スタックトレースのログ記録", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("エラー発生時にconsole.errorでスタックトレースを記録する", () => {
    const error = new ConnpassApiError("テストエラー", 500);
    getErrorMessage(error);
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it("タイムアウトエラー時もconsole.errorでスタックトレースを記録する", () => {
    const error = new ConnpassApiError("タイムアウト", null, false, true);
    getErrorMessage(error);
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it("認証エラー時もconsole.errorでスタックトレースを記録する", () => {
    const error = new ConnpassApiError("認証エラー", 401);
    getErrorMessage(error);
    expect(console.error).toHaveBeenCalledWith(error);
  });
});

describe("既存のエラー判定関数の回帰テスト", () => {
  it("isAuthError: 401エラーに対してtrueを返す", () => {
    const error = new ConnpassApiError("認証エラー", 401);
    expect(isAuthError(error)).toBe(true);
  });

  it("isRateLimitError: 429エラーに対してtrueを返す", () => {
    const error = new ConnpassApiError("レート制限", 429);
    expect(isRateLimitError(error)).toBe(true);
  });

  it("isServerError: 500エラーに対してtrueを返す", () => {
    const error = new ConnpassApiError("サーバーエラー", 500);
    expect(isServerError(error)).toBe(true);
  });

  it("isNetworkError: isNetworkError=trueのエラーに対してtrueを返す", () => {
    const error = new ConnpassApiError("ネットワークエラー", null, true);
    expect(isNetworkError(error)).toBe(true);
  });
});

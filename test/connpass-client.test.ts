import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from "vitest";
import { searchEvents } from "../src/connpass-client.js";
import { ConnpassApiError } from "../src/errors.js";

// vi.resetModules()を使用しないテスト: staticインポートのsearchEventsを使用
// 環境変数はbeforeAllで固定
const makeOkResponse = (data: unknown) =>
  new Response(JSON.stringify(data), { status: 200 });

const makeErrorResponse = (status: number, statusText: string) =>
  new Response(null, { status, statusText });

describe("connpass-client - HTTPエラー処理", () => {
  beforeAll(() => {
    process.env.CONNPASS_API_KEY = "test-api-key";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("401レスポンスでConnpassApiError(statusCode=401)をthrowする", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(makeErrorResponse(401, "Unauthorized")));
    await expect(searchEvents({})).rejects.toSatisfy((e: unknown) => {
      return e instanceof ConnpassApiError && e.statusCode === 401;
    });
  });

  it("429レスポンスでConnpassApiError(statusCode=429)をthrowする", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(makeErrorResponse(429, "Too Many Requests")));
    await expect(searchEvents({})).rejects.toSatisfy((e: unknown) => {
      return e instanceof ConnpassApiError && e.statusCode === 429;
    });
  });

  it("500レスポンスでConnpassApiError(statusCode=500)をthrowする", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(makeErrorResponse(500, "Internal Server Error")));
    await expect(searchEvents({})).rejects.toSatisfy((e: unknown) => {
      return e instanceof ConnpassApiError && e.statusCode === 500;
    });
  });

  it("正常レスポンスでitemsとページネーション情報を返す", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        makeOkResponse({
          events: [{ id: 1, title: "テストイベント" }],
          results_returned: 1,
          results_available: 1,
          results_start: 1,
        }),
      ),
    );
    const result = await searchEvents({});
    expect(result.items).toHaveLength(1);
    expect(result.results_returned).toBe(1);
    expect(result.results_available).toBe(1);
  });

  it("APIキーをX-API-Keyヘッダーに設定してリクエストする", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      makeOkResponse({ events: [], results_returned: 0, results_available: 0, results_start: 1 }),
    );
    vi.stubGlobal("fetch", mockFetch);
    await searchEvents({});
    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect((options.headers as Record<string, string>)["X-API-Key"]).toBe("test-api-key");
  });

  it("fetchにAbortSignalを渡してタイムアウトを設定する", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      makeOkResponse({ events: [], results_returned: 0, results_available: 0, results_start: 1 }),
    );
    vi.stubGlobal("fetch", mockFetch);
    await searchEvents({});
    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("AbortErrorが発生した場合、isTimeoutError=trueのConnpassApiErrorをthrowする", async () => {
    const abortError = new DOMException("The operation was aborted", "AbortError");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortError));
    await expect(searchEvents({})).rejects.toSatisfy((e: unknown) => {
      return e instanceof ConnpassApiError && e.isTimeoutError === true && e.isNetworkError === false;
    });
  });

  it("AbortError以外のネットワークエラーは、isNetworkError=trueのConnpassApiErrorをthrowする", async () => {
    const networkError = new TypeError("Failed to fetch");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(networkError));
    await expect(searchEvents({})).rejects.toSatisfy((e: unknown) => {
      return e instanceof ConnpassApiError && e.isNetworkError === true && e.isTimeoutError === false;
    });
  });
});

// vi.resetModulesを使用するテスト: 環境変数による設定変更を検証
describe("connpass-client - 設定管理統合（環境変数）", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.CONNPASS_API_KEY = "test-api-key";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.CONNPASS_API_KEY;
    delete process.env.CONNPASS_BASE_URL;
    delete process.env.CONNPASS_TIMEOUT_MS;
  });

  it("環境変数CONNPASS_BASE_URLをベースURLとして使用する", async () => {
    process.env.CONNPASS_BASE_URL = "https://custom.example.com/api/v2";
    const mockFetch = vi.fn().mockResolvedValue(
      makeOkResponse({ events: [], results_returned: 0, results_available: 0, results_start: 1 }),
    );
    vi.stubGlobal("fetch", mockFetch);

    const { searchEvents: search } = await import("../src/connpass-client.js");
    await search({});

    const [url] = mockFetch.mock.calls[0] as [string];
    expect(url).toContain("https://custom.example.com/api/v2");
  });

  it("デフォルトのベースURLはhttps://connpass.com/api/v2", async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      makeOkResponse({ events: [], results_returned: 0, results_available: 0, results_start: 1 }),
    );
    vi.stubGlobal("fetch", mockFetch);

    const { searchEvents: search } = await import("../src/connpass-client.js");
    await search({});

    const [url] = mockFetch.mock.calls[0] as [string];
    expect(url).toContain("https://connpass.com/api/v2");
  });
});

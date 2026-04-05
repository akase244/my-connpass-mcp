/**
 * タスク5.2: 全ツールのエラーシナリオをエンドツーエンドで検証する
 * ツールハンドラー → クライアント → エラー処理 → MCPレスポンスの全フローを検証する
 */
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from "vitest";

beforeAll(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

// ──────────────────────────────────────────────────────────────────────────────
// 要件6.1: 認証エラー（401）のE2E検証
// ──────────────────────────────────────────────────────────────────────────────
describe("E2E: 認証エラーシナリオ (要件6.1)", () => {
  beforeEach(() => {
    process.env.CONNPASS_API_KEY = "invalid-api-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 401, statusText: "Unauthorized" })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.CONNPASS_API_KEY;
  });

  it("search_events: 401エラー時にAPIキー無効メッセージを返す", async () => {
    const { handleSearchEvents } = await import("../src/tools/search-events.js");
    const result = await handleSearchEvents({ keyword: ["テスト"] });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("APIキー");
  });

  it("get_event: 401エラー時にAPIキー無効メッセージを返す", async () => {
    const { handleGetEvent } = await import("../src/tools/get-event.js");
    const result = await handleGetEvent({ event_id: 12345 });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("APIキー");
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 要件6.2・6.3: タイムアウトエラーのE2E検証
// ──────────────────────────────────────────────────────────────────────────────
describe("E2E: タイムアウトエラーシナリオ (要件6.2, 6.3)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.CONNPASS_API_KEY = "test-api-key";
    // AbortErrorをthrowするfetchをモック
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("The operation was aborted", "AbortError")),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete process.env.CONNPASS_API_KEY;
    delete process.env.CONNPASS_TIMEOUT_MS;
  });

  it("search_events: タイムアウト発生時にタイムアウトエラーメッセージを返す", async () => {
    const { handleSearchEvents } = await import("../src/tools/search-events.js");
    const result = await handleSearchEvents({});

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("タイムアウト");
  });

  it("get_event: タイムアウト発生時にタイムアウトエラーメッセージを返す", async () => {
    const { handleGetEvent } = await import("../src/tools/get-event.js");
    const result = await handleGetEvent({ event_id: 12345 });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("タイムアウト");
  });

  it("サーバーはタイムアウトエラー後も継続稼働する（例外が上位に伝播しない）", async () => {
    const { handleSearchEvents } = await import("../src/tools/search-events.js");
    // 連続してエラーが起きてもハンドラーが例外をthrowしないことを確認
    const result1 = await handleSearchEvents({});
    const result2 = await handleSearchEvents({});

    expect(result1.isError).toBe(true);
    expect(result2.isError).toBe(true);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 要件3.3: イベント未検出エラーのE2E検証
// ──────────────────────────────────────────────────────────────────────────────
describe("E2E: イベント未検出シナリオ (要件3.3)", () => {
  beforeEach(() => {
    process.env.CONNPASS_API_KEY = "test-api-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            events: [],
            results_returned: 0,
            results_available: 0,
            results_start: 1,
          }),
          { status: 200 },
        ),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.CONNPASS_API_KEY;
  });

  it("get_event: 存在しないIDでエラーメッセージを返す", async () => {
    const { handleGetEvent } = await import("../src/tools/get-event.js");
    const result = await handleGetEvent({ event_id: 99999 });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("99999");
  });

  it("get_event: isError=trueが返り、サーバーは継続稼働する", async () => {
    const { handleGetEvent } = await import("../src/tools/get-event.js");
    const result = await handleGetEvent({ event_id: 99999 });

    // isError: trueでMCPエラーレスポンスを返すが、例外はthrowしない
    expect(result.isError).toBe(true);
    expect(result.content).toHaveLength(1);
    expect(result.content[0].type).toBe("text");
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 要件8.2・8.3: 日付フォーマットエラーのE2E検証
// ──────────────────────────────────────────────────────────────────────────────
describe("E2E: 日付フォーマットバリデーションシナリオ (要件8.2, 8.3)", () => {
  it("search_events: ハイフン区切りymパラメータ（YYYY-MM）がバリデーションエラーになる", async () => {
    const { searchEventsSchema } = await import("../src/tools/search-events.js");
    const result = searchEventsSchema.safeParse({ ym: ["2026-04"] });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain("yyyymm形式");
    }
  });

  it("search_events: ハイフン区切りymdパラメータ（YYYY-MM-DD）がバリデーションエラーになる", async () => {
    const { searchEventsSchema } = await import("../src/tools/search-events.js");
    const result = searchEventsSchema.safeParse({ ymd: ["2026-04-01"] });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain("yyyymmdd形式");
    }
  });

  it("search_events: 有効なymパラメータ（YYYYMM）がバリデーションを通過する", async () => {
    const { searchEventsSchema } = await import("../src/tools/search-events.js");
    const result = searchEventsSchema.safeParse({ ym: ["202604"] });

    expect(result.success).toBe(true);
  });

  it("search_events: 有効なymdパラメータ（YYYYMMDD）がバリデーションを通過する", async () => {
    const { searchEventsSchema } = await import("../src/tools/search-events.js");
    const result = searchEventsSchema.safeParse({ ymd: ["20260401"] });

    expect(result.success).toBe(true);
  });

  it("get_event: event_idに0を渡すとZodバリデーションエラーになる", async () => {
    const { getEventSchema } = await import("../src/tools/get-event.js");
    const result = getEventSchema.safeParse({ event_id: 0 });

    expect(result.success).toBe(false);
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// 要件6.4: レート制限エラーのE2E検証
// ──────────────────────────────────────────────────────────────────────────────
describe("E2E: レート制限エラーシナリオ (要件6.4)", () => {
  beforeEach(() => {
    process.env.CONNPASS_API_KEY = "test-api-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 429, statusText: "Too Many Requests" })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.CONNPASS_API_KEY;
  });

  it("search_events: 429エラー時にレート制限メッセージを返す", async () => {
    const { handleSearchEvents } = await import("../src/tools/search-events.js");
    const result = await handleSearchEvents({});

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("レート制限");
  });
});

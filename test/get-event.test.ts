import { describe, it, expect, vi, afterEach } from "vitest";
import { handleGetEvent, getEventSchema } from "../src/tools/get-event.js";

// connpass-clientをモック
vi.mock("../src/connpass-client.js", () => ({
  searchEvents: vi.fn(),
}));

// console.errorをモック（getErrorMessageのログ出力を抑制）
vi.spyOn(console, "error").mockImplementation(() => {});

import { searchEvents } from "../src/connpass-client.js";

const mockSearchEvents = vi.mocked(searchEvents);

const makeEvent = (overrides = {}) => ({
  id: 12345,
  title: "テストイベント",
  catch: "キャッチコピー",
  description: "イベントの詳細説明",
  url: "https://test.connpass.com/event/12345/",
  image_url: null,
  hash_tag: "testmcp",
  started_at: "2026-04-01T19:00:00+09:00",
  ended_at: "2026-04-01T21:00:00+09:00",
  limit: 30,
  event_type: "participation" as const,
  open_status: "open" as const,
  group: { id: 100, subdomain: "testgroup", title: "テストグループ", url: "https://testgroup.connpass.com/" },
  address: "東京都渋谷区",
  place: "テスト会場",
  lat: "35.658",
  lon: "139.700",
  owner_id: 1,
  owner_nickname: "testowner",
  owner_display_name: "テストオーナー",
  accepted: 20,
  waiting: 5,
  updated_at: "2026-03-08T00:00:00+09:00",
  ...overrides,
});

describe("getEventSchema", () => {
  it("正の整数のevent_idを受け付ける", () => {
    const result = getEventSchema.safeParse({ event_id: 123 });
    expect(result.success).toBe(true);
  });

  it("event_idが0の場合はバリデーションエラー", () => {
    const result = getEventSchema.safeParse({ event_id: 0 });
    expect(result.success).toBe(false);
  });

  it("event_idが負の値の場合はバリデーションエラー", () => {
    const result = getEventSchema.safeParse({ event_id: -1 });
    expect(result.success).toBe(false);
  });

  it("event_idが小数の場合はバリデーションエラー", () => {
    const result = getEventSchema.safeParse({ event_id: 1.5 });
    expect(result.success).toBe(false);
  });

  it("event_idが未指定の場合はバリデーションエラー", () => {
    const result = getEventSchema.safeParse({});
    expect(result.success).toBe(false);
  });
});

describe("handleGetEvent", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("有効なevent_idでイベント詳細テキストを返す", async () => {
    mockSearchEvents.mockResolvedValue({
      items: [makeEvent()],
      results_returned: 1,
      results_available: 1,
      results_start: 1,
    });

    const result = await handleGetEvent({ event_id: 12345 });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain("テストイベント");
    expect(result.isError).toBeUndefined();
  });

  it("イベント詳細にタイトル・日時・場所・参加者数・URL等が含まれる", async () => {
    mockSearchEvents.mockResolvedValue({
      items: [makeEvent()],
      results_returned: 1,
      results_available: 1,
      results_start: 1,
    });

    const result = await handleGetEvent({ event_id: 12345 });
    const text = result.content[0].text;

    expect(text).toContain("テストイベント");
    expect(text).toContain("テスト会場");
    expect(text).toContain("https://test.connpass.com/event/12345/");
    expect(text).toContain("20");   // accepted
    expect(text).toContain("testowner");  // owner_nickname
  });

  it("イベントが見つからない場合にisError:trueとエラーメッセージを返す", async () => {
    mockSearchEvents.mockResolvedValue({
      items: [],
      results_returned: 0,
      results_available: 0,
      results_start: 1,
    });

    const result = await handleGetEvent({ event_id: 99999 });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("99999");
  });

  it("APIエラー時にisError:trueとエラーメッセージを返す", async () => {
    const { ConnpassApiError } = await import("../src/errors.js");
    mockSearchEvents.mockRejectedValue(new ConnpassApiError("Server Error", 500));

    const result = await handleGetEvent({ event_id: 12345 });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBeTruthy();
  });

  it("searchEventsをevent_idパラメータ付きで呼び出す", async () => {
    mockSearchEvents.mockResolvedValue({
      items: [makeEvent()],
      results_returned: 1,
      results_available: 1,
      results_start: 1,
    });

    await handleGetEvent({ event_id: 12345 });

    expect(mockSearchEvents).toHaveBeenCalledWith(
      expect.objectContaining({ event_id: ["12345"] }),
    );
  });
});

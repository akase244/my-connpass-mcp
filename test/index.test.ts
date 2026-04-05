import { describe, it, expect, vi, beforeAll } from "vitest";

const mockTool = vi.fn();
const mockConnect = vi.fn().mockResolvedValue(undefined);

vi.mock("@modelcontextprotocol/sdk/server/mcp.js", () => ({
  McpServer: vi.fn().mockImplementation(() => ({
    tool: mockTool,
    connect: mockConnect,
  })),
}));

vi.mock("@modelcontextprotocol/sdk/server/stdio.js", () => ({
  StdioServerTransport: vi.fn().mockImplementation(() => ({})),
}));

// connpass-clientをモックしてAPIコールを防ぐ
vi.mock("../src/connpass-client.js", () => ({
  searchEvents: vi.fn(),
  getUserAttendedEvents: vi.fn(),
  getUserPresenterEvents: vi.fn(),
  getUserInfo: vi.fn(),
  getUserGroups: vi.fn(),
  searchGroups: vi.fn(),
  getEventPresentations: vi.fn(),
}));

describe("index - MCPサーバー初期化", () => {
  beforeAll(async () => {
    process.env.CONNPASS_API_KEY = "test-api-key";
    vi.spyOn(console, "error").mockImplementation(() => {});
    await import("../src/index.js");
  });

  it("全8ツールが登録される（既存7ツール＋新規get_event）", () => {
    expect(mockTool).toHaveBeenCalledTimes(8);
  });

  it("get_eventツールが登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("get_event");
  });

  it("既存ツール（search_events）が引き続き登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("search_events");
  });

  it("既存ツール（search_groups）が引き続き登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("search_groups");
  });

  it("既存ツール（get_user_info）が引き続き登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("get_user_info");
  });

  it("既存ツール（get_user_attended_events）が引き続き登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("get_user_attended_events");
  });

  it("既存ツール（get_user_presenter_events）が引き続き登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("get_user_presenter_events");
  });

  it("既存ツール（get_user_groups）が引き続き登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("get_user_groups");
  });

  it("既存ツール（get_event_presentations）が引き続き登録される", () => {
    const toolNames = mockTool.mock.calls.map((call) => call[0] as string);
    expect(toolNames).toContain("get_event_presentations");
  });

  it("server.connectが呼び出される（stdio transport接続）", () => {
    expect(mockConnect).toHaveBeenCalledOnce();
  });
});

describe("index - APIキー警告処理", () => {
  it("index.tsがprocess.env.CONNPASS_API_KEYを直接チェックしていない", async () => {
    // config.ts経由で警告が行われることを確認（index.tsから直接チェックを排除）
    // index.tsのソースコードにprocess.env.CONNPASS_API_KEYが含まれないことを検証
    const { readFileSync } = await import("fs");
    const indexSource = readFileSync(
      new URL("../src/index.ts", import.meta.url),
      "utf-8",
    );
    expect(indexSource).not.toContain("process.env.CONNPASS_API_KEY");
  });
});

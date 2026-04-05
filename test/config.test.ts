import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

describe("getConfig", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.CONNPASS_API_KEY;
    delete process.env.CONNPASS_TIMEOUT_MS;
    delete process.env.CONNPASS_BASE_URL;
    delete process.env.LOG_LEVEL;
  });

  it("APIキーが設定されている場合、apiKeyを返す", async () => {
    process.env.CONNPASS_API_KEY = "test-api-key";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.apiKey).toBe("test-api-key");
  });

  it("APIキーが未設定の場合、apiKeyはundefinedを返す", async () => {
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.apiKey).toBeUndefined();
  });

  it("APIキーが未設定の場合、stderrへ警告を出力する", async () => {
    const { getConfig } = await import("../src/config.js");
    getConfig();
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("CONNPASS_API_KEY"),
    );
  });

  it("APIキーが設定されている場合、stderrへ警告を出力しない", async () => {
    process.env.CONNPASS_API_KEY = "test-api-key";
    const { getConfig } = await import("../src/config.js");
    getConfig();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("デフォルトのbaseUrlはhttps://connpass.com/api/v2", async () => {
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.baseUrl).toBe("https://connpass.com/api/v2");
  });

  it("CONNPASS_BASE_URLで上書きできる", async () => {
    process.env.CONNPASS_BASE_URL = "https://example.com/api/v2";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.baseUrl).toBe("https://example.com/api/v2");
  });

  it("baseUrlの末尾スラッシュは除去される", async () => {
    process.env.CONNPASS_BASE_URL = "https://example.com/api/v2/";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.baseUrl).toBe("https://example.com/api/v2");
  });

  it("CONNPASS_BASE_URLが空文字の場合はデフォルト値を使用する", async () => {
    process.env.CONNPASS_BASE_URL = "";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.baseUrl).toBe("https://connpass.com/api/v2");
  });

  it("デフォルトのtimeoutMsは30000", async () => {
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.timeoutMs).toBe(30000);
  });

  it("CONNPASS_TIMEOUT_MSで上書きできる", async () => {
    process.env.CONNPASS_TIMEOUT_MS = "10000";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.timeoutMs).toBe(10000);
  });

  it("CONNPASS_TIMEOUT_MSが非数値の場合はデフォルト30000を使用する", async () => {
    process.env.CONNPASS_TIMEOUT_MS = "invalid";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.timeoutMs).toBe(30000);
  });

  it("CONNPASS_TIMEOUT_MSが0の場合はデフォルト30000を使用する", async () => {
    process.env.CONNPASS_TIMEOUT_MS = "0";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.timeoutMs).toBe(30000);
  });

  it("CONNPASS_TIMEOUT_MSが負の値の場合はデフォルト30000を使用する", async () => {
    process.env.CONNPASS_TIMEOUT_MS = "-1000";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.timeoutMs).toBe(30000);
  });

  it("デフォルトのlogLevelは'info'", async () => {
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.logLevel).toBe("info");
  });

  it("LOG_LEVEL=debugに設定できる", async () => {
    process.env.LOG_LEVEL = "debug";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.logLevel).toBe("debug");
  });

  it("LOG_LEVEL=errorに設定できる", async () => {
    process.env.LOG_LEVEL = "error";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.logLevel).toBe("error");
  });

  it("LOG_LEVELに無効な値が設定された場合はデフォルト'info'を使用する", async () => {
    process.env.LOG_LEVEL = "verbose";
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(config.logLevel).toBe("info");
  });

  it("返却値はイミュータブルである（baseUrlを変更しようとするとエラー）", async () => {
    const { getConfig } = await import("../src/config.js");
    const config = getConfig();
    expect(() => {
      (config as Record<string, unknown>)["baseUrl"] = "changed";
    }).toThrow();
  });
});

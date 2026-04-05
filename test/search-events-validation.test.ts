import { describe, it, expect } from "vitest";
import { searchEventsSchema } from "../src/tools/search-events.js";

describe("searchEventsSchema - ymパラメータバリデーション", () => {
  it("有効な6桁数字（YYYYMM形式）を受け付ける", () => {
    const result = searchEventsSchema.safeParse({ ym: ["202604"] });
    expect(result.success).toBe(true);
  });

  it("ハイフン区切りの日付形式（YYYY-MM）を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ym: ["2026-04"] });
    expect(result.success).toBe(false);
  });

  it("5桁の数字を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ym: ["20264"] });
    expect(result.success).toBe(false);
  });

  it("7桁の数字を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ym: ["2026040"] });
    expect(result.success).toBe(false);
  });

  it("アルファベットを含む値を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ym: ["2026ab"] });
    expect(result.success).toBe(false);
  });
});

describe("searchEventsSchema - ymdパラメータバリデーション", () => {
  it("有効な8桁数字（YYYYMMDD形式）を受け付ける", () => {
    const result = searchEventsSchema.safeParse({ ymd: ["20260401"] });
    expect(result.success).toBe(true);
  });

  it("ハイフン区切りの日付形式（YYYY-MM-DD）を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ymd: ["2026-04-01"] });
    expect(result.success).toBe(false);
  });

  it("7桁の数字を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ymd: ["2026040"] });
    expect(result.success).toBe(false);
  });

  it("9桁の数字を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ymd: ["202604011"] });
    expect(result.success).toBe(false);
  });

  it("アルファベットを含む値を拒否する", () => {
    const result = searchEventsSchema.safeParse({ ymd: ["2026abcd"] });
    expect(result.success).toBe(false);
  });
});

import { z } from "zod";
import { getUserPresenterEvents } from "../connpass-client.js";
import { getErrorMessage, isNotFoundError } from "../errors.js";
import { formatEventList } from "../formatter.js";

export const getUserPresenterEventsSchema = z.object({
  nickname: z.string().describe("connpassのニックネーム"),
  ym: z.array(z.string().regex(/^\d{6}$/, "年月はyyyymm形式の6桁数字で指定してください（例: 202603）")).optional().describe("年月（yyyymm形式）で絞り込み"),
  ymd: z.array(z.string().regex(/^\d{8}$/, "年月日はyyyymmdd形式の8桁数字で指定してください（例: 20260301）")).optional().describe("年月日（yyyymmdd形式）で絞り込み"),
  start: z.number().optional().describe("開始位置（デフォルト:1）"),
  count: z.number().min(1).max(100).optional().describe("取得件数（1-100、デフォルト:10）"),
});

export const getUserPresenterEventsDescription = "指定したconnpassユーザーが発表したイベント一覧を取得する";

export async function handleGetUserPresenterEvents(
  args: z.infer<typeof getUserPresenterEventsSchema>,
) {
  try {
    const params: Record<string, string | string[]> = {};
    if (args.ym) params.ym = args.ym;
    if (args.ymd) params.ymd = args.ymd;
    if (args.start !== undefined) params.start = String(args.start);
    if (args.count !== undefined) params.count = String(args.count);

    const response = await getUserPresenterEvents(args.nickname, params);
    if (response.items.length === 0) {
      return {
        content: [{ type: "text" as const, text: `「${args.nickname}」の発表イベントが見つかりませんでした。ユーザーが存在しないか、指定条件に合う発表イベントがありません。` }],
      };
    }
    return { content: [{ type: "text" as const, text: formatEventList(response) }] };
  } catch (error) {
    const message = isNotFoundError(error)
      ? `ユーザー「${args.nickname}」が見つかりませんでした。`
      : getErrorMessage(error);
    return {
      content: [{ type: "text" as const, text: message }],
      isError: true,
    };
  }
}

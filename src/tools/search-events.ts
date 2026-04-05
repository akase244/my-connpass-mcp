import { z } from "zod";
import { searchEvents } from "../connpass-client.js";
import { getErrorMessage } from "../errors.js";
import { formatEventList } from "../formatter.js";

export const searchEventsSchema = z.object({
  keyword: z.array(z.string()).optional().describe("AND検索キーワード（タイトル・キャッチ・概要・住所を対象）"),
  keyword_or: z.array(z.string()).optional().describe("OR検索キーワード"),
  ym: z.array(z.string().regex(/^\d{6}$/, "年月はyyyymm形式の6桁数字で指定してください（例: 202604）")).optional().describe("年月（yyyymm形式）"),
  ymd: z.array(z.string().regex(/^\d{8}$/, "年月日はyyyymmdd形式の8桁数字で指定してください（例: 20260401）")).optional().describe("年月日（yyyymmdd形式）"),
  nickname: z.array(z.string()).optional().describe("参加者のニックネーム"),
  owner_nickname: z.array(z.string()).optional().describe("管理者のニックネーム"),
  group_id: z.array(z.number()).optional().describe("グループID"),
  subdomain: z.array(z.string()).optional().describe("グループのサブドメイン"),
  prefecture: z.array(z.string()).optional().describe("都道府県コード。指定可能な値: online, hokkaido, aomori, iwate, miyagi, akita, yamagata, fukushima, ibaraki, tochigi, gunma, saitama, chiba, tokyo, kanagawa, niigata, toyama, ishikawa, fukui, yamanashi, nagano, shizuoka, aichi, mie, shiga, kyoto, osaka, hyogo, nara, wakayama, tottori, shimane, okayama, hiroshima, yamaguchi, tokushima, kagawa, ehime, kochi, fukuoka, saga, nagasaki, kumamoto, oita, miyazaki, kagoshima, okinawa"),
  order: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional().describe("並び順（1:更新順, 2:開催順, 3:新着順）デフォルト:1"),
  start: z.number().optional().describe("開始位置（デフォルト:1）"),
  count: z.number().min(1).max(100).optional().describe("取得件数（1-100、デフォルト:10）"),
});

export const searchEventsDescription = "connpassのイベントを検索する。キーワード・都道府県（prefecture）・年月（ym）・年月日（ymd）などの条件を組み合わせて検索できる。特定の地域で開催されるイベント一覧を取得したい場合や、特定の期間のイベントを検索する場合はこのツールを使用する。例：福岡の2026年3月〜4月のイベントを検索する場合は prefecture=['fukuoka'] ym=['202603','202604'] を指定する。";

export async function handleSearchEvents(
  args: z.infer<typeof searchEventsSchema>,
) {
  try {
    const params: Record<string, string | string[]> = {};
    if (args.keyword) params.keyword = args.keyword;
    if (args.keyword_or) params.keyword_or = args.keyword_or;
    if (args.ym) params.ym = args.ym;
    if (args.ymd) params.ymd = args.ymd;
    if (args.nickname) params.nickname = args.nickname;
    if (args.owner_nickname) params.owner_nickname = args.owner_nickname;
    if (args.group_id) params.group_id = args.group_id.map(String);
    if (args.subdomain) params.subdomain = args.subdomain;
    if (args.prefecture) params.prefecture = args.prefecture;
    if (args.order !== undefined) params.order = String(args.order);
    if (args.start !== undefined) params.start = String(args.start);
    if (args.count !== undefined) params.count = String(args.count);

    const response = await searchEvents(params);
    return { content: [{ type: "text" as const, text: formatEventList(response) }] };
  } catch (error) {
    return {
      content: [{ type: "text" as const, text: getErrorMessage(error) }],
      isError: true,
    };
  }
}

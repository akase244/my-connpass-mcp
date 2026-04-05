import { z } from "zod";
import { getUserGroups } from "../connpass-client.js";
import { getErrorMessage } from "../errors.js";
import { formatGroupList } from "../formatter.js";

export const getUserGroupsSchema = z.object({
  nickname: z.string().describe("connpassのニックネーム"),
  start: z.number().optional().describe("開始位置（デフォルト:1）"),
  count: z.number().min(1).max(100).optional().describe("取得件数（1-100、デフォルト:10）"),
});

export const getUserGroupsDescription = "指定したconnpassユーザーが所属するグループ一覧を取得する";

export async function handleGetUserGroups(
  args: z.infer<typeof getUserGroupsSchema>,
) {
  try {
    const params: Record<string, string | string[]> = {};
    if (args.start !== undefined) params.start = String(args.start);
    if (args.count !== undefined) params.count = String(args.count);

    const response = await getUserGroups(args.nickname, params);
    return { content: [{ type: "text" as const, text: formatGroupList(response) }] };
  } catch (error) {
    return {
      content: [{ type: "text" as const, text: getErrorMessage(error) }],
      isError: true,
    };
  }
}

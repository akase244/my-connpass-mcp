import { z } from "zod";
import { searchGroups } from "../connpass-client.js";
import { getErrorMessage } from "../errors.js";
import { formatGroupList } from "../formatter.js";

export const searchGroupsSchema = z.object({
  subdomain: z.array(z.string()).optional().describe("グループのサブドメイン（最大100件）"),
  start: z.number().optional().describe("開始位置（デフォルト:1）"),
  count: z.number().min(1).max(100).optional().describe("取得件数（1-100、デフォルト:10）"),
});

export const searchGroupsDescription = "connpassのグループをサブドメインで検索する";

export async function handleSearchGroups(
  args: z.infer<typeof searchGroupsSchema>,
) {
  try {
    const params: Record<string, string | string[]> = {};
    if (args.subdomain) params.subdomain = args.subdomain;
    if (args.start !== undefined) params.start = String(args.start);
    if (args.count !== undefined) params.count = String(args.count);

    const response = await searchGroups(params);
    return { content: [{ type: "text" as const, text: formatGroupList(response) }] };
  } catch (error) {
    return {
      content: [{ type: "text" as const, text: getErrorMessage(error) }],
      isError: true,
    };
  }
}

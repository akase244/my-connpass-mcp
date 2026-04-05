import { z } from "zod";
import { getEventPresentations } from "../connpass-client.js";
import { getErrorMessage } from "../errors.js";
import { formatPresentationList } from "../formatter.js";

export const getEventPresentationsSchema = z.object({
  event_id: z.number().describe("イベントID"),
  start: z.number().optional().describe("開始位置（デフォルト:1）"),
  count: z.number().min(1).max(100).optional().describe("取得件数（1-100、デフォルト:10）"),
});

export const getEventPresentationsDescription = "指定したイベントに投稿された発表資料一覧を取得する";

export async function handleGetEventPresentations(
  args: z.infer<typeof getEventPresentationsSchema>,
) {
  try {
    const params: Record<string, string | string[]> = {};
    if (args.start !== undefined) params.start = String(args.start);
    if (args.count !== undefined) params.count = String(args.count);

    const response = await getEventPresentations(args.event_id, params);
    return { content: [{ type: "text" as const, text: formatPresentationList(response) }] };
  } catch (error) {
    return {
      content: [{ type: "text" as const, text: getErrorMessage(error) }],
      isError: true,
    };
  }
}

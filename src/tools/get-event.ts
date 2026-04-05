import { z } from "zod";
import { searchEvents } from "../connpass-client.js";
import { getErrorMessage } from "../errors.js";
import { formatEventDetail } from "../formatter.js";

export const getEventSchema = z.object({
  event_id: z.number().int().positive().describe("取得するイベントのID"),
});

export const getEventDescription = "指定したIDのconnpassイベント詳細を取得する";

export async function handleGetEvent(
  args: z.infer<typeof getEventSchema>,
) {
  try {
    const response = await searchEvents({ event_id: [String(args.event_id)] });

    if (response.items.length === 0) {
      return {
        content: [{ type: "text" as const, text: `イベントID ${args.event_id} のイベントが見つかりませんでした。` }],
        isError: true as const,
      };
    }

    const event = response.items[0];
    return { content: [{ type: "text" as const, text: formatEventDetail(event) }] };
  } catch (error) {
    return {
      content: [{ type: "text" as const, text: getErrorMessage(error) }],
      isError: true as const,
    };
  }
}

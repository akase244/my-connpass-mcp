import { z } from "zod";
import { getUserInfo } from "../connpass-client.js";
import { getErrorMessage } from "../errors.js";
import { formatUserInfo } from "../formatter.js";

export const getUserInfoSchema = z.object({
  nickname: z.string().describe("connpassのニックネーム"),
});

export const getUserInfoDescription = "指定したconnpassユーザーのプロフィール情報を取得する";

export async function handleGetUserInfo(
  args: z.infer<typeof getUserInfoSchema>,
) {
  try {
    const response = await getUserInfo(args.nickname);
    if (response.items.length === 0) {
      return {
        content: [{ type: "text" as const, text: "該当するユーザーが見つかりませんでした。" }],
        isError: true,
      };
    }
    return { content: [{ type: "text" as const, text: formatUserInfo(response.items[0]) }] };
  } catch (error) {
    return {
      content: [{ type: "text" as const, text: getErrorMessage(error) }],
      isError: true,
    };
  }
}

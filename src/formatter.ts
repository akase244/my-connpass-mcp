import type {
  Event,
  Group,
  PaginatedResponse,
  Presentation,
  User,
} from "./types.js";

function formatDateTime(isoString: string | null): string {
  if (!isoString) return "未定";
  const date = new Date(isoString);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const h = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${h}:${min}`;
}

function formatDateTimeRange(
  startedAt: string | null,
  endedAt: string | null,
): string {
  const start = formatDateTime(startedAt);
  if (!endedAt) return start;
  const endDate = new Date(endedAt);
  const h = String(endDate.getHours()).padStart(2, "0");
  const min = String(endDate.getMinutes()).padStart(2, "0");
  return `${start}〜${h}:${min}`;
}

export function formatPaginationInfo(
  response: PaginatedResponse<unknown>,
): string {
  const { results_available, results_start, results_returned } = response;
  const end = results_start + results_returned - 1;
  const lines: string[] = [];
  lines.push("---");
  lines.push(
    `全${results_available}件中 ${results_start}-${end}件を表示`,
  );
  if (results_start + results_returned <= results_available) {
    lines.push(
      `(次のページ: start=${results_start + results_returned})`,
    );
  }
  return lines.join("\n");
}

export function formatEventList(response: PaginatedResponse<Event>): string {
  const { items, results_available, results_start, results_returned } =
    response;

  if (items.length === 0) {
    return "該当するイベントが見つかりませんでした。";
  }

  const end = results_start + results_returned - 1;
  const lines: string[] = [];
  lines.push(
    `検索結果: ${results_available}件中 ${results_start}-${end}件を表示`,
  );
  lines.push("");

  items.forEach((event, index) => {
    const num = results_start + index;
    lines.push(`${num}. ${event.title}`);
    lines.push(`   日時: ${formatDateTimeRange(event.started_at, event.ended_at)}`);

    const locationParts: string[] = [];
    if (event.place) locationParts.push(event.place);
    if (event.address) locationParts.push(`(${event.address})`);
    if (locationParts.length > 0) {
      lines.push(`   会場: ${locationParts.join(" ")}`);
    }

    const capacityParts: string[] = [];
    capacityParts.push(`${event.accepted}`);
    if (event.limit !== null) {
      capacityParts.push(`/${event.limit}人`);
    } else {
      capacityParts.push("人");
    }
    if (event.waiting > 0) {
      capacityParts.push(` (補欠: ${event.waiting}人)`);
    }
    lines.push(`   参加: ${capacityParts.join("")}`);
    lines.push(`   URL: ${event.url}`);
    lines.push("");
  });

  lines.push(formatPaginationInfo(response));
  return lines.join("\n");
}

export function formatEventDetail(event: Event): string {
  const lines: string[] = [];
  lines.push(`【${event.title}】`);
  if (event.catch) {
    lines.push(event.catch);
  }
  lines.push("");
  lines.push(`日時: ${formatDateTimeRange(event.started_at, event.ended_at)}`);

  const locationParts: string[] = [];
  if (event.place) locationParts.push(event.place);
  if (event.address) locationParts.push(`(${event.address})`);
  if (locationParts.length > 0) {
    lines.push(`会場: ${locationParts.join(" ")}`);
  }

  const capacityParts: string[] = [`${event.accepted}`];
  if (event.limit !== null) {
    capacityParts.push(`/${event.limit}人`);
  } else {
    capacityParts.push("人");
  }
  if (event.waiting > 0) {
    capacityParts.push(` (補欠: ${event.waiting}人)`);
  }
  lines.push(`参加: ${capacityParts.join("")}`);

  const typeLabel = event.event_type === "participation" ? "参加登録制" : "告知のみ";
  lines.push(`形式: ${typeLabel}`);

  if (event.hash_tag) {
    lines.push(`タグ: #${event.hash_tag}`);
  }
  if (event.group) {
    lines.push(`グループ: ${event.group.title} (${event.group.url})`);
  }
  lines.push(`主催者: ${event.owner_nickname}`);
  lines.push(`URL: ${event.url}`);

  if (event.description) {
    lines.push("");
    lines.push("--- 説明 ---");
    lines.push(event.description);
  }

  return lines.join("\n");
}

export function formatUserInfo(user: User): string {
  const lines: string[] = [];
  lines.push(`ユーザー情報: ${user.display_name} (@${user.nickname})`);
  lines.push("");
  if (user.description) {
    lines.push(`自己紹介: ${user.description}`);
    lines.push("");
  }
  lines.push(`参加イベント数: ${user.attended_event_count}`);
  lines.push(`主催イベント数: ${user.organize_event_count}`);
  lines.push(`発表イベント数: ${user.presenter_event_count}`);
  lines.push(`ブックマーク数: ${user.bookmark_event_count}`);
  lines.push(`アカウント作成日: ${formatDateTime(user.created_at)}`);
  lines.push(`URL: ${user.url}`);
  return lines.join("\n");
}

export function formatGroupList(response: PaginatedResponse<Group>): string {
  const { items, results_available, results_start, results_returned } =
    response;

  if (items.length === 0) {
    return "該当するグループが見つかりませんでした。";
  }

  const end = results_start + results_returned - 1;
  const lines: string[] = [];
  lines.push(
    `検索結果: ${results_available}件中 ${results_start}-${end}件を表示`,
  );
  lines.push("");

  items.forEach((group, index) => {
    const num = results_start + index;
    lines.push(`${num}. ${group.title}`);
    if (group.sub_title) {
      lines.push(`   サブタイトル: ${group.sub_title}`);
    }
    if (group.description) {
      lines.push(`   概要: ${group.description}`);
    }
    lines.push(`   メンバー数: ${group.member_users_count}`);
    if (group.owner_text) {
      lines.push(`   主催者: ${group.owner_text}`);
    }
    lines.push(`   URL: ${group.url}`);
    lines.push("");
  });

  lines.push(formatPaginationInfo(response));
  return lines.join("\n");
}

export function formatPresentationList(
  response: PaginatedResponse<Presentation>,
): string {
  const { items, results_available, results_start, results_returned } =
    response;

  if (items.length === 0) {
    return "資料が登録されていません。";
  }

  const typeLabels: Record<string, string> = {
    slide: "スライド",
    movie: "動画",
    blog: "ブログ",
  };

  const end = results_start + results_returned - 1;
  const lines: string[] = [];
  lines.push(
    `発表資料: ${results_available}件中 ${results_start}-${end}件を表示`,
  );
  lines.push("");

  items.forEach((pres, index) => {
    const num = results_start + index;
    lines.push(`${num}. ${pres.name}`);
    lines.push(`   種別: ${typeLabels[pres.presentation_type] ?? pres.presentation_type}`);
    lines.push(`   投稿者: @${pres.user.nickname}`);
    if (pres.presenter) {
      lines.push(`   発表者: @${pres.presenter.nickname}`);
    }
    lines.push(`   URL: ${pres.url}`);
    lines.push("");
  });

  lines.push(formatPaginationInfo(response));
  return lines.join("\n");
}

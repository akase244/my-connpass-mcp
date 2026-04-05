export type GroupSummary = {
  readonly id: number;
  readonly subdomain: string | null;
  readonly title: string;
  readonly url: string;
};

export type Event = {
  readonly id: number;
  readonly title: string;
  readonly catch: string | null;
  readonly description: string | null;
  readonly url: string;
  readonly image_url: string | null;
  readonly hash_tag: string | null;
  readonly started_at: string | null;
  readonly ended_at: string | null;
  readonly limit: number | null;
  readonly event_type: "participation" | "advertisement";
  readonly open_status: "preopen" | "open" | "close" | "cancelled";
  readonly group: GroupSummary | null;
  readonly address: string | null;
  readonly place: string | null;
  readonly lat: string | number | null;
  readonly lon: string | number | null;
  readonly owner_id: number | null;
  readonly owner_nickname: string;
  readonly owner_display_name: string;
  readonly accepted: number;
  readonly waiting: number;
  readonly updated_at: string;
};

export type Group = {
  readonly id: number;
  readonly subdomain: string | null;
  readonly title: string;
  readonly sub_title: string | null;
  readonly url: string;
  readonly description: string | null;
  readonly owner_text: string | null;
  readonly image_url: string | null;
  readonly website_url: string | null;
  readonly website_name: string | null;
  readonly twitter_username: string | null;
  readonly facebook_url: string | null;
  readonly member_users_count: number;
};

export type User = {
  readonly id: number;
  readonly nickname: string;
  readonly display_name: string;
  readonly description: string;
  readonly url: string;
  readonly image_url: string | null;
  readonly created_at: string;
  readonly attended_event_count: number;
  readonly organize_event_count: number;
  readonly presenter_event_count: number;
  readonly bookmark_event_count: number;
};

export type UserSummary = {
  readonly id: number;
  readonly nickname: string;
};

export type Presentation = {
  readonly user: UserSummary;
  readonly url: string;
  readonly name: string;
  readonly presenter: UserSummary | null;
  readonly presentation_type: "slide" | "movie" | "blog";
  readonly created_at: string;
};

export type PaginatedResponse<T> = {
  readonly results_returned: number;
  readonly results_available: number;
  readonly results_start: number;
  readonly items: readonly T[];
};

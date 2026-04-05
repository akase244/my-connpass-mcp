import type {
  Event,
  Group,
  PaginatedResponse,
  Presentation,
  User,
} from "./types.js";
import { ConnpassApiError } from "./errors.js";
import { getConfig } from "./config.js";

async function request<T>(
  path: string,
  params: Record<string, string | string[]>,
  itemsKey: string,
): Promise<PaginatedResponse<T>> {
  const config = getConfig();
  const apiKey = config.apiKey;

  if (!apiKey) {
    throw new ConnpassApiError(
      "APIキーが設定されていません。環境変数CONNPASS_API_KEYを設定してください。",
      401,
    );
  }

  const url = new URL(`${config.baseUrl}${path}`);

  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const v of value) {
        url.searchParams.append(key, v);
      }
    } else {
      url.searchParams.set(key, value);
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        "X-API-Key": apiKey,
      },
      signal: AbortSignal.timeout(config.timeoutMs),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ConnpassApiError(
        "リクエストがタイムアウトしました。",
        null,
        false,
        true,
      );
    }
    throw new ConnpassApiError(
      error instanceof Error ? error.message : "Network error",
      null,
      true,
    );
  }

  if (!response.ok) {
    throw new ConnpassApiError(
      `HTTP ${response.status}: ${response.statusText}`,
      response.status,
    );
  }

  const json = await response.json() as Record<string, unknown>;

  return {
    results_returned: json.results_returned as number,
    results_available: json.results_available as number,
    results_start: json.results_start as number,
    items: (json[itemsKey] as T[]) ?? [],
  };
}

export async function searchEvents(
  params: Record<string, string | string[]>,
): Promise<PaginatedResponse<Event>> {
  return request<Event>("/events/", params, "events");
}

export async function getUserAttendedEvents(
  nickname: string,
  params: Record<string, string | string[]>,
): Promise<PaginatedResponse<Event>> {
  return request<Event>(
    `/users/${encodeURIComponent(nickname)}/attended_events/`,
    params,
    "events",
  );
}

export async function getUserPresenterEvents(
  nickname: string,
  params: Record<string, string | string[]>,
): Promise<PaginatedResponse<Event>> {
  return request<Event>(
    `/users/${encodeURIComponent(nickname)}/presenter_events/`,
    params,
    "events",
  );
}

export async function getUserInfo(
  nickname: string,
): Promise<PaginatedResponse<User>> {
  return request<User>("/users/", { nickname }, "users");
}

export async function getUserGroups(
  nickname: string,
  params: Record<string, string | string[]>,
): Promise<PaginatedResponse<Group>> {
  return request<Group>(
    `/users/${encodeURIComponent(nickname)}/groups/`,
    params,
    "groups",
  );
}

export async function searchGroups(
  params: Record<string, string | string[]>,
): Promise<PaginatedResponse<Group>> {
  return request<Group>("/groups/", params, "groups");
}

export async function getEventPresentations(
  eventId: number,
  params: Record<string, string | string[]>,
): Promise<PaginatedResponse<Presentation>> {
  return request<Presentation>(
    `/events/${eventId}/presentations/`,
    params,
    "presentations",
  );
}

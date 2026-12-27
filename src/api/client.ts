import { API_BASE_URL } from '../config/api';

/** Every response is `{ data }`, or `{ error }` when the request failed. */
export interface ApiResponse<T> {
  data?: T | null;
  error?: { message: string; reason?: string };
}

export const apiHeaders = (memberKey: string): Record<string, string> =>
  memberKey ? { 'x-access-key': memberKey } : {};

export const apiFetch = (path: string, memberKey: string, init: RequestInit = {}): Promise<Response> =>
  fetch(`${API_BASE_URL}${path}`, { ...init, headers: { ...init.headers, ...apiHeaders(memberKey) } });

export const apiGet = async <T>(path: string, memberKey: string): Promise<ApiResponse<T>> => {
  const response = await apiFetch(path, memberKey);
  return (await response.json()) as ApiResponse<T>;
};

/** The reason a request failed, in words to show the user. */
export const apiErrorMessage = (response: ApiResponse<unknown>): string | undefined =>
  response.error?.reason ?? response.error?.message;

/** The member id inside a key of the form "m=2&mk=...". */
export const memberIdOf = (memberKey: string): string | null => memberKey.match(/m=(\d+)/)?.[1] ?? null;

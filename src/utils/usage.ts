import { apiFetch, apiGet } from '../api/client';

export interface PageTotal {
  page: string;
  visits: number;
  members: number;
  last_visit: string;
}

export interface MemberTotal {
  /** 0 for visits made without a key. */
  member_id: number;
  username: string | null;
  visits: number;
  pages: number;
  last_visit: string;
}

export type MemberPageTotal = Omit<PageTotal, 'members'>;

/** `/team/1507/player/55` is recorded as `/team/:id/player/:id`, about 55. */
export const pageOf = (pathname: string): { page: string; refId?: string } => {
  const ids = pathname.match(/(?<=\/)\d+(?=\/|$)/g);
  return { page: pathname.replace(/\/\d+(?=\/|$)/g, '/:id'), refId: ids?.[ids.length - 1] };
};

/** Records a visit. Tracking must never get in the way, so failures are ignored. */
export const recordVisit = (pathname: string, memberKey: string): void => {
  apiFetch('/usage', memberKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pageOf(pathname)),
  }).catch(() => {});
};

export const loadIsAdmin = async (memberKey: string): Promise<boolean> => {
  if (!memberKey) return false;
  try {
    return (await apiGet<{ admin: boolean }>('/usage/me', memberKey)).data?.admin === true;
  } catch {
    return false;
  }
};

/** The first day of a period of `days` days ending today, as YYYY-MM-DD. */
export const periodStart = (days: number): string =>
  new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);

export const loadUsage = async <T>(path: string, days: number, memberKey: string): Promise<T[]> => {
  const json = await apiGet<T[]>(`/usage/${path}?from=${periodStart(days)}`, memberKey);
  if (!json.data) throw new Error(json.error?.message ?? 'No usage data returned');
  return json.data;
};

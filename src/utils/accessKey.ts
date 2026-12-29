import { apiGet, apiFetch, type ApiResponse } from '../api/client';
import { periodStart } from './usage';

/** `format`: not shaped like a key. `rejected`: the game does not accept it. */
export type KeyProblem = 'format' | 'rejected';

/** Keys look like "m=2&mk=abc123". */
const KEY_FORMAT = /^m=\d+&mk=[^&\s]+$/;

export const KEY_PROBLEMS: Record<KeyProblem, string> = {
  format: 'That is not a valid access key. A key looks like m=1234&mk=abc123.',
  rejected: 'Blackout Rugby did not accept that access key.',
};

export const WHERE_TO_FIND_KEY = 'Me | Account | Access Key, under the Blackout Rugby API section';

/**
 * Has the API check a key, which also records the member, or the key when it does not work.
 * If the API cannot be asked, only the format is judged.
 */
export const checkAccessKey = async (key: string): Promise<KeyProblem | null> => {
  const local: KeyProblem | null = KEY_FORMAT.test(key.trim()) ? null : 'format';
  try {
    // In the body: a pasted mistake may not be allowed in a header.
    const response = await apiFetch('/access-key', '', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    });
    const json = (await response.json()) as ApiResponse<{ problem: KeyProblem | null }>;
    return json.data ? json.data.problem : local;
  } catch {
    return local;
  }
};

export interface AccessKeyError {
  access_key: string;
  member_id: number;
  username: string | null;
  reason: KeyProblem;
  attempts: number;
  modified_at: string;
}

export const loadAccessKeyErrors = async (days: number, memberKey: string): Promise<AccessKeyError[]> => {
  const json = await apiGet<AccessKeyError[]>(`/access-key/errors?from=${periodStart(days)}`, memberKey);
  if (!json.data) throw new Error(json.error?.message ?? 'No access key errors returned');
  return json.data;
};

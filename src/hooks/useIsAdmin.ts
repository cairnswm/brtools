import { useEffect, useState } from 'react';
import { loadIsAdmin } from '../utils/usage';

/** Whether the API accepts this key as an administrator's. */
export function useIsAdmin(memberKey: string): boolean {
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    let current = true;
    loadIsAdmin(memberKey).then((result) => {
      if (current) setAdmin(result);
    });
    return () => {
      current = false;
    };
  }, [memberKey]);

  return admin;
}

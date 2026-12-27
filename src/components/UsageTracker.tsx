import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useBRTools } from '../hooks/useBRTools';
import { recordVisit } from '../utils/usage';

/** Records every page shown. Must be inside the router. */
function UsageTracker() {
  const { pathname } = useLocation();
  const { memberKey } = useBRTools() as { memberKey: string };
  const recorded = useRef('');

  useEffect(() => {
    // Once per page change: not again when the key changes or the effect re-runs.
    if (recorded.current === pathname) return;
    recorded.current = pathname;
    recordVisit(pathname, memberKey);
  }, [pathname, memberKey]);

  return null;
}

export default UsageTracker;

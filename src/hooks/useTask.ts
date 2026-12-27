import { useCallback, useRef, useState } from 'react';

/** Runs one request at a time for a page; only the latest run's answer is kept. */
export function useTask<T>() {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const run = useCallback(async (load: () => Promise<T>) => {
    latest.current += 1;
    const current = latest.current;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const result = await load();
      if (current === latest.current) setData(result);
    } catch (err) {
      if (current === latest.current) setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      if (current === latest.current) setLoading(false);
    }
  }, []);

  return { data, loading, error, run };
}

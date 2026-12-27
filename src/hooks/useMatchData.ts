import { useState } from 'react';
import { useBRTools } from './useBRTools';
import { loadMatchData } from '../utils/matchData';
import type { FixtureType, MatchData } from '../types/match';

export function useMatchData() {
  const { memberKey } = useBRTools() as { memberKey: string };
  const [match, setMatch] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Returns the loaded match, or null after setting `error`. */
  const lookup = async (type: FixtureType, id: string): Promise<MatchData | null> => {
    setLoading(true);
    setError(null);
    setMatch(null);
    try {
      const data = await loadMatchData(type, id, memberKey);
      setMatch(data);
      return data;
    } catch (err) {
      // Network and parse failures have no message worth showing.
      const known = err instanceof Error && !(err instanceof TypeError || err instanceof SyntaxError);
      setError(known ? err.message : 'Failed to fetch match data. Please try again.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { match, loading, error, setError, lookup };
}

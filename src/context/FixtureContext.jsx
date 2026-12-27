import { createContext, useState, useEffect } from 'react';
import { useBRTools } from '../hooks/useBRTools';
import { useTeam } from '../hooks/useTeam';
import { API_BASE_URL } from '../config/api';
import { convertFixture } from '../api/convert';

export const FixtureContext = createContext();

export const FixtureProvider = ({ children }) => {
  const [fixtures, setFixtures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { memberKey } = useBRTools();
  const { teamId } = useTeam();

  useEffect(() => {
    const fetchFixtures = async () => {
      if (!teamId || !memberKey) return;

      setLoading(true);
      setError(null);
      try {
        const response = await fetch(
          `${API_BASE_URL}/team/${teamId}/fixtures`,
          {
            headers: {
              'x-access-key': memberKey
            }
          }
        );
        const data = await response.json();
        console.log("Fixtures Data", data);
        if (data.data?.status === 'Ok' && data.data?.fixtures) {
          const sortedFixtures = data.data.fixtures.map(convertFixture).sort((a, b) => {
            const dateA = new Date(a.matchstart);
            const dateB = new Date(b.matchstart);
            return dateA - dateB;
          });
          setFixtures(sortedFixtures);
        } else {
          throw new Error('Invalid response from server');
        }
      } catch (err) {
        setError('Failed to fetch fixtures');
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchFixtures();
  }, [teamId, memberKey]);

  return (
    <FixtureContext.Provider
      value={{
        fixtures,
        loading,
        error,
      }}
    >
      {children}
    </FixtureContext.Provider>
  );
};

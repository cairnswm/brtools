import { useState, FormEvent } from 'react';
import Header from '../components/Header';
import FixtureCard from '../components/FixtureCard';
import TimelineTab from '../components/match/TimelineTab';
import { useMatchData } from '../hooks/useMatchData';
import { downloadMatchWorkbook } from '../utils/matchExport';
import { accessElf } from '../components/accessElf';
import type { FixtureType } from '../types/match';

// ── Types ─────────────────────────────────────────────────────────────────

interface FixtureTypeOption {
  value: FixtureType;
  label: string;
}

// ── Constants ─────────────────────────────────────────────────────────────

const FIXTURE_TYPES: FixtureTypeOption[] = [
  { value: 'club', label: 'Club' },
  { value: 'u20', label: 'Under 20' },
  { value: 'national', label: 'National Team' },
];

// ── Component ─────────────────────────────────────────────────────────────

function ExportPage() {
  const [matchId, setMatchId] = useState('');
  const [fixtureType, setFixtureType] = useState<FixtureType>('club');
  const [exporting, setExporting] = useState(false);
  const [view, setView] = useState<'match' | 'timeline'>('match');

  const { match, loading, error, setError, lookup } = useMatchData();

  accessElf.track('Export');

  const id = matchId.trim();
  const validId = /^\d+$/.test(id);

  const handleLookup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (validId && !loading) await lookup(fixtureType, id);
  };

  // Uses the match on screen if it is the one entered, otherwise looks it up first.
  const handleExport = async () => {
    setExporting(true);
    try {
      const current = match && match.id === id && match.type === fixtureType ? match : await lookup(fixtureType, id);
      if (current) downloadMatchWorkbook(current);
    } catch {
      setError('Failed to create the Excel file.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Match Export</h1>

        {/* Lookup form */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <form onSubmit={handleLookup} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
              {/* Match ID */}
              <div className="flex-1">
                <label htmlFor="matchId" className="block text-sm font-medium text-gray-700 mb-1">
                  Match ID
                </label>
                <input
                  id="matchId"
                  type="text"
                  value={matchId}
                  onChange={(e) => setMatchId(e.target.value)}
                  inputMode="numeric"
                  placeholder="Enter match ID…"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              {/* Fixture type */}
              <div>
                <span className="block text-sm font-medium text-gray-700 mb-1">Fixture Type</span>
                <div className="flex gap-4">
                  {FIXTURE_TYPES.map(({ value, label }) => (
                    <label key={value} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="fixtureType"
                        value={value}
                        checked={fixtureType === value}
                        onChange={() => setFixtureType(value)}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || !validId}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold text-sm whitespace-nowrap"
              >
                {loading && !exporting ? 'Loading…' : 'Look up'}
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={loading || exporting || !validId}
                className="px-5 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold text-sm whitespace-nowrap"
              >
                {exporting ? 'Exporting…' : 'Export to Excel'}
              </button>
            </div>
          </form>
          <p className="text-xs text-gray-500 mt-3">
            Export to Excel downloads the whole match: details, summaries, statistics, lineups and player stats.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Loading spinner */}
        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto" />
            <p className="text-gray-600 mt-4">Fetching match data…</p>
          </div>
        )}

        {/* Result */}
        {match && !loading && (
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Match #{match.id}</h2>
            {match.warnings.length > 0 && (
              <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded-lg mb-4">
                {match.warnings.join(' ')} The Excel file will be missing this information.
              </div>
            )}
            <div className="flex gap-2 mb-4">
              {(['match', 'timeline'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setView(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium capitalize ${view === tab ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
            {view === 'match' ? (
              <FixtureCard key={`${match.type}-${match.id}`} fixture={match.fixture} matchData={match} />
            ) : (
              <TimelineTab key={`${match.type}-${match.id}`} match={match} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ExportPage;

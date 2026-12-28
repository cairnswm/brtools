import { useState, FormEvent } from 'react';
import Header from '../components/Header';
import { useBRTools } from '../hooks/useBRTools';
import { accessElf } from '../components/accessElf';
import { loadPrematch, FIXTURES_USED } from '../utils/prematchData';
import {
  GROUPS,
  MEASURES,
  SHIRT_NUMBERS,
  SOURCE_LABELS,
  downloadPrematchWorkbook,
  groupAverage,
  reportTitle,
  slotFor,
} from '../utils/prematchExport';
import { SIDES, playerName } from '../utils/matchData';
import type { FixtureType, Side } from '../types/match';
import type { LineupSource, PrematchData } from '../types/prematch';

const FIXTURE_TYPES: { value: FixtureType; label: string }[] = [
  { value: 'club', label: 'Club' },
  { value: 'u20', label: 'Under 20' },
  { value: 'national', label: 'National Team' },
];

const BADGE_STYLES: Record<LineupSource, string> = {
  actual: 'bg-blue-600 text-white',
  confirmed: 'bg-green-600 text-white',
  predicted: 'bg-amber-500 text-white',
  none: 'bg-gray-400 text-white',
};

const format = (value: number | null, measure: number, decimals = 0): string => {
  if (value === null) return '';
  // CSR is large enough that decimals add nothing.
  const places = MEASURES[measure].key === 'csr' ? 0 : decimals;
  return value.toLocaleString(undefined, { minimumFractionDigits: places, maximumFractionDigits: places });
};

function TeamTable({ data, side }: { data: PrematchData; side: Side }) {
  const team = data.teams[side];
  const predicted = team.source === 'predicted';

  // Subgrid shares the row heights with the other team, so the two tables line up.
  return (
    <div className="bg-white rounded-lg shadow-md p-4 min-w-0 grid grid-rows-subgrid row-span-3 gap-y-0">
      <div>
        <h3 className="text-lg font-bold text-gray-900">
          {team.info.name} <span className="text-sm font-normal text-gray-500">{side === 'home' ? 'Home' : 'Away'}</span>
          <span className={`ml-2 align-middle text-xs font-bold uppercase px-2 py-1 rounded ${BADGE_STYLES[team.source]}`}>
            {SOURCE_LABELS[team.source]}
          </span>
        </h3>
        {team.lineup && predicted && (
          <p className="text-xs text-gray-500 mb-2">
            Based on {team.basis.length} of the last {FIXTURES_USED} fixtures. &ldquo;At no.&rdquo; is how often the
            player wore that number in them.
          </p>
        )}
      </div>
      {!team.lineup ? (
        <p className="py-6 text-gray-600">
          No lineup has been submitted and there are no recent lineups to predict one from.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b-2 border-gray-200 text-xs uppercase text-gray-500">
                <th className="px-2 py-2 text-left">No</th>
                <th className="px-2 py-2 text-left">Name</th>
                {predicted && <th className="px-2 py-2 text-right whitespace-nowrap">At no.</th>}
                {MEASURES.map(({ label }) => (
                  <th key={label} className="px-2 py-2 text-right">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SHIRT_NUMBERS.map((number) => {
                const slot = slotFor(data, side, number);
                return (
                  <tr key={number} className={`border-b ${number === 16 ? 'border-t-4 border-t-gray-300' : ''}`}>
                    <td className="px-2 py-1">{number}</td>
                    <td className="px-2 py-1 whitespace-nowrap">
                      {slot?.name}
                      {slot?.role && <span className="ml-1 text-xs font-bold text-blue-700">{slot.role}</span>}
                    </td>
                    {predicted && (
                      <td className="px-2 py-1 text-right whitespace-nowrap">
                        {team.picks[number] && `${team.picks[number].inSlot}/${team.basis.length}`}
                      </td>
                    )}
                    {MEASURES.map(({ label }, measure) => (
                      <td key={label} className="px-2 py-1 text-right">
                        {format(slot?.values[measure] ?? null, measure)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {team.excluded.length > 0 && (
        <p className="text-xs text-gray-600 mt-3">
          Left out: {team.excluded.map((out) => `${playerName(data.players, out.id)} (${out.reason.toLowerCase()})`).join(', ')}
        </p>
      )}
    </div>
  );
}

function Averages({ data }: { data: PrematchData }) {
  return (
    <div className="bg-white rounded-lg shadow-md p-4">
      <h3 className="text-lg font-bold text-gray-900 mb-2">Averages</h3>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b-2 border-gray-200 text-xs uppercase text-gray-500">
              <th className="px-2 py-2 text-left">Group</th>
              <th className="px-2 py-2 text-left">Team</th>
              {MEASURES.map(({ label }) => (
                <th key={label} className="px-2 py-2 text-right">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GROUPS.map(({ label, numbers }) =>
              SIDES.map((side) => (
                <tr key={`${label}-${side}`} className={side === 'guest' ? 'border-b-2 border-gray-200' : ''}>
                  {side === 'home' && (
                    <td rowSpan={2} className="px-2 py-1 font-medium whitespace-nowrap border-b-2 border-gray-200">
                      {label}
                    </td>
                  )}
                  <td className="px-2 py-1 whitespace-nowrap text-gray-600">{data.teams[side].info.name}</td>
                  {MEASURES.map((measure, index) => {
                    const own = groupAverage(data, side, numbers, index);
                    return (
                      <td key={measure.label} className="px-2 py-1 text-right">
                        {format(own, index, 1)}
                      </td>
                    );
                  })}
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PrematchPage() {
  const [matchId, setMatchId] = useState('');
  const [fixtureType, setFixtureType] = useState<FixtureType>('club');
  const [report, setReport] = useState<PrematchData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { memberKey } = useBRTools() as { memberKey: string };

  accessElf.track('Prematch');

  const id = matchId.trim();
  const disabled = loading || !/^\d+$/.test(id);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (disabled) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      setReport(await loadPrematch(fixtureType, id, memberKey));
    } catch (err) {
      const known = err instanceof Error && !(err instanceof TypeError || err instanceof SyntaxError);
      setError(known ? err.message : 'Failed to fetch match data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    if (!report) return;
    try {
      downloadPrematchWorkbook(report);
    } catch {
      setError('Failed to create the Excel file.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />

      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Pre-Match Report</h1>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-4 items-start lg:items-end">
            <div className="flex-1 w-full">
              <label htmlFor="matchId" className="block text-sm font-medium text-gray-700 mb-1">Match ID</label>
              <input
                id="matchId"
                type="text"
                inputMode="numeric"
                value={matchId}
                onChange={(e) => setMatchId(e.target.value)}
                placeholder="Enter match ID…"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <span className="block text-sm font-medium text-gray-700 mb-1">Fixture Type</span>
              <div className="flex gap-4">
                {FIXTURE_TYPES.map(({ value, label }) => (
                  <label key={value} className="flex items-center gap-1.5 cursor-pointer">
                    <input type="radio" name="fixtureType" checked={fixtureType === value} onChange={() => setFixtureType(value)} />
                    <span className="text-sm text-gray-700">{label}</span>
                  </label>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={disabled}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-semibold text-sm whitespace-nowrap"
            >
              {loading ? 'Loading…' : 'Build report'}
            </button>
          </form>
          <p className="text-xs text-gray-500 mt-3">
            Each team&rsquo;s lineup is picked automatically: the one played if the match is over, otherwise the one
            submitted, otherwise a prediction from the team&rsquo;s last {FIXTURES_USED} fixtures.
          </p>
        </div>

        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-6">{error}</div>}

        {loading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto" />
            <p className="text-gray-600 mt-4">Building the report…</p>
          </div>
        )}

        {report && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">{reportTitle(report)}</h2>
                <div className="text-sm text-gray-600">
                  Match #{report.id} &middot; {report.teams.home.info.name} v {report.teams.guest.info.name} &middot;{' '}
                  {new Date(report.fixture.matchstart).toLocaleString()}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Player values are as they are today.
                </div>
              </div>
              <button
                type="button"
                onClick={exportReport}
                disabled={!report.teams.home.lineup && !report.teams.guest.lineup}
                className="px-5 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-semibold text-sm whitespace-nowrap"
              >
                Export to Excel
              </button>
            </div>

            {report.warnings.length > 0 && (
              <div className="bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-3 rounded-lg">
                {report.warnings.join(' ')}
              </div>
            )}

            <div className="grid xl:grid-cols-2 gap-6">
              {SIDES.map((side) => (
                <TeamTable key={side} data={report} side={side} />
              ))}
            </div>

            {(report.teams.home.lineup || report.teams.guest.lineup) && <Averages data={report} />}
          </div>
        )}
      </div>
    </div>
  );
}

export default PrematchPage;

import { SIDES } from '../../utils/matchData';
import { LINEUP_HEADERS, lineupRows } from '../../utils/matchExport';
import type { MatchData } from '../../types/match';

// The Role column is shown as a divider before the bench instead.
const COLUMNS = LINEUP_HEADERS.map((label, index) => ({ label, index })).filter(({ label }) => label !== 'Role');

function LineupsTab({ data }: { data: MatchData }) {
  if (!data.fixture.reporterSummary) {
    return <div className="text-center py-8 text-gray-600">No lineups available for this match.</div>;
  }

  return (
    <div className="space-y-6">
      {SIDES.map((side) => (
        <div key={side}>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{data.teams[side].name}</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b-2 border-gray-200 text-xs uppercase text-gray-500">
                  {COLUMNS.map(({ label }) => (
                    <th key={label} className="px-2 py-2 text-left whitespace-nowrap">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lineupRows(data, side).map((row) => (
                  <tr
                    key={row[0]}
                    className={`border-b ${row[0] === 16 ? 'border-t-4 border-t-gray-300' : ''}`}
                  >
                    {COLUMNS.map(({ label, index }) => (
                      <td key={label} className="px-2 py-1 whitespace-nowrap">
                        {label === 'CSR' && row[index] !== '' ? Number(row[index]).toLocaleString() : row[index]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      <p className="text-xs text-gray-500">
        Numbers 16 and up are the bench. CSR, age, size and skills are the players&rsquo; values today, not on match
        day, and are blank where the game does not share them.
      </p>
    </div>
  );
}

export default LineupsTab;

import { SIDES, playerName, playerStatRows, statColumns } from '../../utils/matchData';
import type { MatchData } from '../../types/match';

function PlayerStatsTab({ data }: { data: MatchData }) {
  const teams = SIDES.map((side) => ({ side, rows: playerStatRows(data.statistics, side) }));

  if (teams.every(({ rows }) => rows.length === 0)) {
    return <div className="text-center py-8 text-gray-600">No player statistics available for this match.</div>;
  }

  return (
    <div className="space-y-6">
      {teams.map(({ side, rows }) => {
        const columns = statColumns(rows);
        return (
          <div key={side}>
            <h3 className="text-lg font-bold text-gray-900 mb-2">{data.teams[side].name}</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-gray-200 text-xs uppercase text-gray-500">
                    <th className="sticky left-0 bg-white px-2 py-2 text-left">Player</th>
                    {columns.map((column) => (
                      <th key={column} className="px-2 py-2 text-right whitespace-nowrap">{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.number} className="border-b">
                      <td className="sticky left-0 bg-white px-2 py-1 whitespace-nowrap font-medium">
                        {row.number}. {playerName(data.players, row.id)}
                      </td>
                      {columns.map((column) => (
                        <td key={column} className="px-2 py-1 text-right">{row.stats[column]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default PlayerStatsTab;

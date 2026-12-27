import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import SheetTables from '../../components/tools/SheetTables';
import { NumberField, QueryForm, SelectField, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { apiGet } from '../../api/client';
import { convertFixture } from '../../api/convert';
import { loadSquad, loadTeamDetails, requireData } from '../../api/tools';
import { DEFAULT_WEIGHTS, MATCHES_USED, scoutFixtures, scoutSheets, type ScoutData, type Weights } from '../../utils/scout';
import type { Fixture, FixtureStatistics, StatisticsData } from '../../types/match';
import type { SideType } from '../../types/tools';

const TYPES = [['', 'Club'], ['nat', 'National'], ['u20', 'Under 20']] as const;
const WEIGHTS = ['energy', 'experience', 'form'] as const;

const loadScout = async (type: SideType, teamId: string, memberKey: string): Promise<ScoutData> => {
  const side = type ? `/${type}` : '';
  const [players, team] = await Promise.all([
    loadSquad(teamId, memberKey, type),
    requireData<{ fixtures: Fixture[] }>(`/team${side}/${teamId}/fixtures?last=20`, memberKey),
  ]);
  const fixtures = scoutFixtures(team.fixtures.map((f) => convertFixture(f) as Fixture));
  if (fixtures.length === 0) throw new Error('This team has no competitive matches to scout');

  const [teams, statistics] = await Promise.all([
    loadTeamDetails([teamId, ...fixtures.flatMap((f) => [String(f.hometeamid), String(f.guestteamid)])], memberKey, type),
    Promise.all(
      fixtures.map(async (f): Promise<[string, FixtureStatistics | null]> => {
        const stats = await apiGet<StatisticsData>(`/fixture${side}/${f.id}/playerstats`, memberKey);
        return [String(f.id), stats.data?.fixtures?.[String(f.id)] ?? null];
      }),
    ),
  ]);
  return {
    teamName: teams[teamId]?.name ?? `Team ${teamId}`,
    fixtures,
    players,
    teamNames: Object.fromEntries(Object.values(teams).map((t) => [t.id, t.name])),
    statistics: Object.fromEntries(statistics),
  };
};

/** Opens on the team whose pages you are on; any other team can be entered. */
function ScoutPage() {
  const { teamId: routeTeamId = '' } = useParams();
  const { memberKey } = useBRTools();
  const [type, setType] = useState<SideType>('');
  const [teamId, setTeamId] = useState(routeTeamId);
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const { data, loading, error, run } = useTask<ScoutData>();

  useEffect(() => setTeamId(routeTeamId), [routeTeamId]);

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Scout Report</h1>
      <QueryForm onSubmit={() => run(() => loadScout(type, teamId, memberKey))} loading={loading} submitLabel="Build report">
        <SelectField label="Team type" value={type} options={TYPES} onChange={setType} />
        <NumberField label="Team ID" value={teamId} onChange={setTeamId} />
      </QueryForm>
      <p className="text-sm text-gray-500 mb-4">
        Uses the team&rsquo;s last {MATCHES_USED} competitive matches. Friendlies on Thursdays and at any time are left out.
      </p>
      <TaskStatus loading={loading} error={error} />
      {data && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-4">
            <h2 className="text-xl font-semibold text-gray-800">{data.teamName}</h2>
            <div className="flex gap-4">
              {WEIGHTS.map((key) => (
                <label key={key} className="text-sm text-gray-700 capitalize">
                  {key} weight{' '}
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={weights[key]}
                    onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
                    className="w-16 border border-gray-300 rounded px-2 py-1"
                  />
                </label>
              ))}
            </div>
          </div>
          <SheetTables sheets={scoutSheets(data, weights)} fileName={`scout_${data.teamName}`} />
        </>
      )}
    </div>
  );
}

export default ScoutPage;

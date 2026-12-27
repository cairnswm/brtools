import { useState } from 'react';
import ToolPage from '../../components/tools/ToolPage';
import SheetTables from '../../components/tools/SheetTables';
import { QueryForm, SelectField, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { loadNationNames, loadPlayerDetails, loadResults, loadStandings } from '../../api/tools';
import { levelOf, topFifteen } from '../../utils/internationalTables';
import type { Sheet } from '../../utils/sheets';
import { INTERNATIONAL_LINKS, SQUADS } from './links';

const LEVELS = [
  ['all', 'All matches'],
  ['EE1', 'EE1'], ['EE2', 'EE2'], ['EE3', 'EE3'],
  ['EU1', 'EU1'], ['EU2', 'EU2'], ['EU3', 'EU3'],
] as const;

function TopFifteenPage() {
  const { memberKey } = useBRTools();
  const [type, setType] = useState<'nat' | 'u20'>('nat');
  const [level, setLevel] = useState<string>('all');
  const { data, loading, error, run } = useTask<{ name: string; sheets: Sheet[] }>();

  const show = () =>
    run(async () => {
      let results = await loadResults(`/international/${type}/results?players=1`, memberKey);
      if (level !== 'all') {
        const standings = await loadStandings(type, memberKey);
        const teams = new Set(standings.filter((s) => levelOf(s) === level).map((s) => s.teamid));
        results = results.filter((m) => teams.has(m.home.teamid));
      }
      const stars = topFifteen(results);
      if (stars.length === 0) throw new Error('No matches in the latest round for that group');
      const [players, nations] = await Promise.all([
        loadPlayerDetails(stars.map((s) => s.id), memberKey),
        loadNationNames(type, memberKey),
      ]);
      return {
        name: `top15_${type}_${level}`,
        sheets: [{
          name: 'Top XV',
          headers: ['No', 'Player', 'Nation', 'Stars'],
          rows: stars.map((s) => [s.position, players[s.id]?.name ?? `Player ${s.id}`, nations[s.teamid] ?? s.teamid, s.rating / 2]),
        }],
      };
    });

  return (
    <ToolPage title="International Teams" links={INTERNATIONAL_LINKS}>
      <QueryForm onSubmit={show} loading={loading}>
        <SelectField label="Teams" value={type} options={SQUADS} onChange={setType} />
        <SelectField label="Group" value={level} options={LEVELS} onChange={setLevel} />
      </QueryForm>
      <p className="text-sm text-gray-500 mb-4">The highest rated starter in each position in the latest round.</p>
      <TaskStatus loading={loading} error={error} />
      {data && <SheetTables sheets={data.sheets} fileName={data.name} />}
    </ToolPage>
  );
}

export default TopFifteenPage;

import { useState } from 'react';
import ToolPage from '../../components/tools/ToolPage';
import SheetTables from '../../components/tools/SheetTables';
import { NumberField, QueryForm, SelectField, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { loadNationNames, loadStandings } from '../../api/tools';
import { standingsSheet, worldCupSheet } from '../../utils/internationalTables';
import type { Sheet } from '../../utils/sheets';
import { INTERNATIONAL_LINKS, SQUADS } from './links';

const SEMESTERS = [['1', 'First (A)'], ['2', 'Second (B)']] as const;

/** Past and current group tables, or (worldCup) the draw they point to. */
function IntStandingsPage({ worldCup = false }: { worldCup?: boolean }) {
  const { memberKey } = useBRTools();
  const [type, setType] = useState<'nat' | 'u20'>('nat');
  const [semester, setSemester] = useState<string>('1');
  const [season, setSeason] = useState('');
  const { data, loading, error, run } = useTask<{ name: string; sheets: Sheet[] }>();

  const show = () =>
    run(async () => {
      // The draw is taken from the second sub-season; a blank season means the current one.
      const half = worldCup ? '2' : semester;
      const [standings, names] = await Promise.all([
        loadStandings(type, memberKey, season, half),
        loadNationNames(type, memberKey),
      ]);
      return {
        name: `${worldCup ? 'world_cup' : 'standings'}_${type}_${season ? `s${season}` : 'current'}`,
        sheets: [(worldCup ? worldCupSheet : standingsSheet)(standings, names)],
      };
    });

  return (
    <ToolPage title="International Teams" links={INTERNATIONAL_LINKS}>
      <QueryForm onSubmit={show} loading={loading}>
        <SelectField label="Teams" value={type} options={SQUADS} onChange={setType} />
        <NumberField label="Season" value={season} onChange={setSeason} required={false} placeholder="Current" />
        {!worldCup && <SelectField label="Sub-season" value={semester} options={SEMESTERS} onChange={setSemester} />}
      </QueryForm>
      {worldCup && <p className="text-sm text-gray-500 mb-4">A best guess from the standings; there is no guarantee the game draws it this way.</p>}
      <TaskStatus loading={loading} error={error} />
      {data && <SheetTables key={data.name} sheets={data.sheets} fileName={data.name} />}
    </ToolPage>
  );
}

export default IntStandingsPage;

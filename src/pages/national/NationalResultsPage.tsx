import { useState } from 'react';
import ToolPage from '../../components/tools/ToolPage';
import SheetTables from '../../components/tools/SheetTables';
import { NumberField, QueryForm, SelectField, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { loadResults, loadTeamDetails } from '../../api/tools';
import { COUNTRIES } from '../../utils/countries';
import { highlightsSheet, resultTeamIds, resultsSheet } from '../../utils/results';
import type { Sheet } from '../../utils/sheets';
import { NATIONAL_LINKS } from './shared';

const COMPETITIONS = [['cup', 'Cup'], ['league', 'League']] as const;
const DIVISIONS = [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']] as const;

function NationalResultsPage() {
  const { memberKey } = useBRTools();
  const [country, setCountry] = useState<string>('ZA');
  const [competition, setCompetition] = useState<'cup' | 'league'>('cup');
  const [division, setDivision] = useState<string>('1');
  const [season, setSeason] = useState('');
  const [round, setRound] = useState('');
  const { data, loading, error, run } = useTask<{ name: string; sheets: Sheet[] }>();

  const show = () =>
    run(async () => {
      const divisionQuery = competition === 'league' ? `&division=${division}` : '';
      const results = await loadResults(`/country/${country}/${competition}?season=${season}&round=${round}${divisionQuery}`, memberKey);
      if (results.length === 0) throw new Error('No fixtures found for that round');
      const details = await loadTeamDetails(resultTeamIds(results), memberKey);
      const names = Object.fromEntries(Object.values(details).map((t) => [t.id, t.name]));
      return {
        name: `${country}_${competition}_s${season}_r${round}${competition === 'league' ? `_div${division}` : ''}`,
        sheets: [resultsSheet(results, names), highlightsSheet(results, names)],
      };
    });

  return (
    <ToolPage title="National" links={NATIONAL_LINKS}>
      <QueryForm onSubmit={show} loading={loading}>
        <SelectField label="Country" value={country} options={COUNTRIES} onChange={setCountry} />
        <SelectField label="Competition" value={competition} options={COMPETITIONS} onChange={setCompetition} />
        {competition === 'league' && <SelectField label="Division" value={division} options={DIVISIONS} onChange={setDivision} />}
        <NumberField label="Season" value={season} onChange={setSeason} />
        <NumberField label="Round" value={round} onChange={setRound} />
      </QueryForm>
      <TaskStatus loading={loading} error={error} />
      {data && <SheetTables sheets={data.sheets} fileName={data.name} />}
    </ToolPage>
  );
}

export default NationalResultsPage;

import { useState } from 'react';
import ToolPage from '../../components/tools/ToolPage';
import SheetTables from '../../components/tools/SheetTables';
import { NumberField, QueryForm, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { loadResults, loadTeamDetails } from '../../api/tools';
import { resultTeamIds, resultsSheet } from '../../utils/results';
import type { Sheet } from '../../utils/sheets';
import { FRIENDLY_LINKS, useStoredState } from './shared';

function FriendlyResultsPage() {
  const { memberKey } = useBRTools();
  const [compId, setCompId] = useStoredState('brtools-friendly-comp');
  const [season, setSeason] = useStoredState('brtools-friendly-season');
  const [round, setRound] = useState('');
  const { data, loading, error, run } = useTask<Sheet[]>();

  const show = () =>
    run(async () => {
      const results = await loadResults(`/friendlycomp/${compId}/results?season=${season}&round=${round}`, memberKey);
      if (results.length === 0) throw new Error('No fixtures found for that round');
      const details = await loadTeamDetails(resultTeamIds(results), memberKey);
      const names = Object.fromEntries(Object.values(details).map((t) => [t.id, t.name]));
      return [resultsSheet(results, names)];
    });

  return (
    <ToolPage title="Friendly Comps" links={FRIENDLY_LINKS}>
      <QueryForm onSubmit={show} loading={loading}>
        <NumberField label="Competition ID" value={compId} onChange={setCompId} />
        <NumberField label="Season" value={season} onChange={setSeason} />
        <NumberField label="Round" value={round} onChange={setRound} />
      </QueryForm>
      <TaskStatus loading={loading} error={error} />
      {data && <SheetTables sheets={data} fileName={`comp_${compId}_s${season}_r${round}`} />}
    </ToolPage>
  );
}

export default FriendlyResultsPage;

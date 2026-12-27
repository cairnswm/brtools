import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import SheetTables from '../../components/tools/SheetTables';
import { NumberField, QueryForm, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { requireData } from '../../api/tools';
import { financeSheets } from '../../utils/finance';
import type { FinanceTransaction } from '../../types/tools';

interface Finances {
  season: string;
  round: string;
  transactions: FinanceTransaction[];
}

function FinancesPage() {
  const { teamId = '' } = useParams();
  const { memberKey } = useBRTools();
  const [season, setSeason] = useState('');
  const [round, setRound] = useState('');
  const { data, loading, error, run } = useTask<Finances>();

  const show = () =>
    run(async () => {
      const query = new URLSearchParams();
      if (season) query.set('season', season);
      if (round) query.set('round', round);
      return requireData<Finances>(`/team/${teamId}/finances?${query}`, memberKey);
    });

  // The latest finances straight away.
  useEffect(() => {
    if (memberKey && teamId) show();
  }, [teamId, memberKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Finances</h1>
      <QueryForm onSubmit={show} loading={loading}>
        <NumberField label="Season" value={season} onChange={setSeason} required={false} placeholder="Current" />
        <NumberField label="Round" value={round} onChange={setRound} required={false} placeholder="Current" />
      </QueryForm>
      <TaskStatus loading={loading} error={error} />
      {data && (
        <SheetTables
          fileName={`finances_${teamId}_s${data.season}${data.round ? `_r${data.round}` : ''}`}
          sheets={financeSheets(data.transactions)}
        />
      )}
    </div>
  );
}

export default FinancesPage;

import { useEffect, useState } from 'react';
import { Field, INPUT, QueryForm, SelectField, TaskStatus } from './Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { loadSquads, parseTeamIds } from '../../api/tools';
import { extractSheets } from '../../utils/teamExtract';
import { downloadSheets } from '../../utils/sheets';
import type { SideType } from '../../types/tools';

const TYPES = [['', 'Club'], ['nat', 'National'], ['u20', 'Under 20']] as const;

/** Downloads the full Excel extract for one or several teams. */
function TeamExtract({ teamId }: { teamId: string }) {
  const { memberKey } = useBRTools();
  const [ids, setIds] = useState(teamId);
  const [type, setType] = useState<SideType>('');
  const [main, setMain] = useState(true);
  const [youth, setYouth] = useState(true);
  const { loading, error, run } = useTask<number>();

  useEffect(() => setIds(teamId), [teamId]);

  const download = () =>
    run(async () => {
      const squads = await loadSquads(parseTeamIds(ids), memberKey, type, { main, youth });
      const name = squads.length === 1 ? squads[0].team.name : 'teams';
      downloadSheets(`extract_${name}`, extractSheets(squads, type));
      return squads.length;
    });

  const check = (label: string, value: boolean, set: (next: boolean) => void) => (
    <label className="flex items-center gap-2 text-sm text-gray-700 py-2">
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  );

  return (
    <div className="mt-8">
      <h2 className="text-xl font-semibold text-gray-900 mb-1">Team extract</h2>
      <p className="text-sm text-gray-500 mb-3">
        An Excel file with team details, players, averages and youth (with predicted CSR). Several team IDs can be separated by commas.
        Skills and predicted CSR are blank for teams that are not yours.
      </p>
      <QueryForm onSubmit={download} loading={loading} submitLabel="Download Excel">
        <Field label="Team IDs">
          <input className={INPUT} value={ids} required onChange={(e) => setIds(e.target.value)} />
        </Field>
        <SelectField label="Team type" value={type} options={TYPES} onChange={setType} />
        {check('Main team', main, setMain)}
        {!type && check('Youth team', youth, setYouth)}
      </QueryForm>
      <TaskStatus loading={false} error={error} />
    </div>
  );
}

export default TeamExtract;

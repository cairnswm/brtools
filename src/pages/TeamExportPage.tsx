import { useState } from 'react';
import ToolPage from '../components/tools/ToolPage';
import SheetTables from '../components/tools/SheetTables';
import { Field, INPUT, QueryForm, SelectField, TaskStatus } from '../components/tools/Fields';
import { useBRTools } from '../hooks/useBRTools';
import { useTask } from '../hooks/useTask';
import { loadSquads, parseTeamIds } from '../api/tools';
import { playerSheets } from '../utils/teamExtract';
import type { Sheet } from '../utils/sheets';
import type { SideType } from '../types/tools';

const TYPES = [['', 'Club'], ['nat', 'National'], ['u20', 'Under 20']] as const;
const STORAGE_KEY = 'brtools-export-teams';

/** The players of any list of teams, a tab per team. */
function TeamExportPage() {
  const { memberKey } = useBRTools() as { memberKey: string };
  const [ids, setIds] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '');
  const [type, setType] = useState<SideType>('');
  const [youth, setYouth] = useState(true);
  const { data, loading, error, run } = useTask<Sheet[]>();

  const load = () =>
    run(async () => {
      const list = parseTeamIds(ids);
      localStorage.setItem(STORAGE_KEY, list.join(', '));
      return playerSheets(await loadSquads(list, memberKey, type, { main: true, youth }));
    });

  return (
    <ToolPage title="Team Export">
      <p className="text-sm text-gray-500 mb-3">
        Lists the players of each team on its own tab, ready to export to Excel. Skills are blank for teams that are not yours.
      </p>
      <QueryForm onSubmit={load} loading={loading} submitLabel="Load players">
        <Field label="Team IDs (separated by commas)">
          <input className={INPUT} value={ids} required onChange={(e) => setIds(e.target.value)} />
        </Field>
        <SelectField label="Team type (all IDs)" value={type} options={TYPES} onChange={setType} />
        {!type && (
          <label className="flex items-center gap-2 text-sm text-gray-700 py-2">
            <input type="checkbox" checked={youth} onChange={(e) => setYouth(e.target.checked)} />
            Youth players
          </label>
        )}
      </QueryForm>
      <TaskStatus loading={loading} error={error} />
      {data && <SheetTables sheets={data} fileName="team_export" />}
    </ToolPage>
  );
}

export default TeamExportPage;

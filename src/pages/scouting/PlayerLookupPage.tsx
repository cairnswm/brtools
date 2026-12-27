import { useState } from 'react';
import ToolPage from '../../components/tools/ToolPage';
import SheetTables from '../../components/tools/SheetTables';
import { Field, INPUT, QueryForm, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { loadCareerStats, loadPlayerDetails, loadTeamDetails } from '../../api/tools';
import { parseIds, playerSheets } from '../../utils/playerLookup';
import type { Sheet } from '../../utils/sheets';
import { SCOUTING_LINKS } from './links';

const STORAGE_KEY = 'brtools-tracked-players';

function PlayerLookupPage() {
  const { memberKey } = useBRTools();
  const [text, setText] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '');
  const { data, loading, error, run } = useTask<{ sheets: Sheet[]; missing: string[] }>();

  const show = () =>
    run(async () => {
      const ids = parseIds(text);
      if (ids.length === 0) throw new Error('Enter at least one player ID');
      localStorage.setItem(STORAGE_KEY, text);
      const [players, stats] = await Promise.all([loadPlayerDetails(ids, memberKey), loadCareerStats(ids, memberKey)]);
      const teams = await loadTeamDetails(Object.values(players).map((p) => String(p.teamid ?? '')), memberKey);
      const names = Object.fromEntries(Object.values(teams).map((t) => [t.id, t.name]));
      return { sheets: playerSheets(ids, players, names, stats), missing: ids.filter((id) => !players[id]) };
    });

  return (
    <ToolPage title="Scouting" links={SCOUTING_LINKS}>
      <QueryForm onSubmit={show} loading={loading}>
        <div className="w-full">
          <Field label="Player IDs (your list is remembered on this device)">
            <textarea className={`${INPUT} font-mono`} rows={4} value={text} required onChange={(e) => setText(e.target.value)} />
          </Field>
        </div>
      </QueryForm>
      <TaskStatus loading={loading} error={error} />
      {data && data.missing.length > 0 && (
        <p className="text-sm text-yellow-800 mb-4">Not found: {data.missing.join(', ')}</p>
      )}
      {data && <SheetTables sheets={data.sheets} fileName="player_lookup" />}
    </ToolPage>
  );
}

export default PlayerLookupPage;

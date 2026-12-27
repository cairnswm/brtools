import { useState } from 'react';
import ToolPage from '../../components/tools/ToolPage';
import { Field, INPUT, NumberField, QueryForm, SelectField, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { apiErrorMessage, apiFetch, type ApiResponse } from '../../api/client';
import { loadTeamDetails } from '../../api/tools';
import { parsePairings, type Day, type Intensity, type NewFixture, type Pairing } from '../../utils/friendlyFixtures';
import { FRIENDLY_LINKS, useStoredState } from './shared';

const DAYS = [['Monday', 'Monday'], ['Thursday', 'Thursday']] as const;
const INTENSITIES = [['wnwim', 'WNWIM'], ['normal', 'Normal'], ['ltnt', 'LTNT'], ['any', 'Any']] as const;
const STAGES = [['regular', 'Regular'], ['final', 'Final']] as const;

interface Draft {
  compId: string;
  fixtures: NewFixture[];
  names: Record<string, string>;
}

function CreateFixturesPage() {
  const { memberKey } = useBRTools();
  const [compId, setCompId] = useStoredState('brtools-friendly-comp');
  const [season, setSeason] = useStoredState('brtools-friendly-season');
  const [round, setRound] = useState('');
  const [day, setDay] = useState<Day>('Monday');
  const [intensity, setIntensity] = useState<Intensity>('wnwim');
  const [stage, setStage] = useState<'regular' | 'final'>('regular');
  const [matches, setMatches] = useState('');
  const preview = useTask<Draft>();
  const post = useTask<{ added: number; wanted: number }>();

  const review = () =>
    preview.run(async () => {
      const { pairings, invalid } = parsePairings(matches);
      if (invalid.length) throw new Error(`Each line needs two different team IDs. Check: ${invalid.join(' | ')}`);
      if (pairings.length === 0) throw new Error('Enter at least one match');
      const teams = await loadTeamDetails(pairings.flatMap((p: Pairing) => [p.home, p.guest]), memberKey);
      const unknown = pairings.flatMap((p) => [p.home, p.guest]).filter((id) => !teams[id]);
      if (unknown.length) throw new Error(`Unknown team IDs: ${unknown.join(', ')}`);
      return {
        compId,
        names: Object.fromEntries(Object.values(teams).map((t) => [t.id, t.name])),
        fixtures: pairings.map((p) => ({ ...p, type: day, season, round, intensity, ...(stage === 'final' ? { f: 1 as const } : {}) })),
      };
    });

  // Posting messages the team owners, so it only happens from the reviewed list.
  const create = (draft: Draft) =>
    post.run(async () => {
      const response = await apiFetch(`/friendlycomps/${draft.compId}/fixtures`, memberKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fixtures: draft.fixtures }),
      });
      const json = (await response.json()) as ApiResponse<{ num_fixtures_added?: number }>;
      if (!json.data) throw new Error(apiErrorMessage(json) ?? 'No fixtures were created');
      return { added: Number(json.data.num_fixtures_added ?? 0), wanted: draft.fixtures.length };
    });

  const draft = preview.data;

  return (
    <ToolPage title="Friendly Comps" links={FRIENDLY_LINKS}>
      <QueryForm onSubmit={review} loading={preview.loading} submitLabel="Review fixtures">
        <NumberField label="Competition ID" value={compId} onChange={setCompId} />
        <NumberField label="Season" value={season} onChange={setSeason} />
        <NumberField label="Round" value={round} onChange={setRound} />
        <SelectField label="Day" value={day} options={DAYS} onChange={setDay} />
        <SelectField label="Intensity" value={intensity} options={INTENSITIES} onChange={setIntensity} />
        <SelectField label="Stage" value={stage} options={STAGES} onChange={setStage} />
        <div className="w-full">
          <Field label="Matches, one per line: home team ID, away team ID">
            <textarea className={`${INPUT} font-mono`} rows={8} value={matches} required placeholder={'77112 1507\n5024 42231'} onChange={(e) => setMatches(e.target.value)} />
          </Field>
        </div>
      </QueryForm>

      <TaskStatus loading={preview.loading || post.loading} error={preview.error ?? post.error} />

      {draft && !post.data && (
        <div className="bg-white rounded-lg shadow-md p-4">
          <h2 className="font-semibold text-gray-800 mb-2">
            {draft.fixtures.length} fixtures for competition {draft.compId}, season {draft.fixtures[0].season} round {draft.fixtures[0].round}
          </h2>
          <ul className="text-sm mb-4">
            {draft.fixtures.map((f, i) => (
              <li key={i}>
                {draft.names[f.home]} v {draft.names[f.guest]} — {f.type}, {f.intensity}{f.f ? ', final' : ''}
              </li>
            ))}
          </ul>
          <button type="button" disabled={post.loading} onClick={() => create(draft)} className="px-5 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-semibold text-sm">
            Create these fixtures
          </button>
        </div>
      )}

      {post.data && (
        <div className={`px-4 py-3 rounded-lg border ${post.data.added === post.data.wanted ? 'bg-green-100 border-green-400 text-green-800' : 'bg-yellow-100 border-yellow-400 text-yellow-800'}`}>
          {post.data.added} of {post.data.wanted} fixtures created.
          {post.data.added !== post.data.wanted && ' Not all were created: check the competition panel in the game.'}
        </div>
      )}
    </ToolPage>
  );
}

export default CreateFixturesPage;

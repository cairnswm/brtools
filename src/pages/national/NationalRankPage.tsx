import { useState } from 'react';
import ToolPage from '../../components/tools/ToolPage';
import SheetTables from '../../components/tools/SheetTables';
import { QueryForm, SelectField, TaskStatus } from '../../components/tools/Fields';
import { useBRTools } from '../../hooks/useBRTools';
import { useTask } from '../../hooks/useTask';
import { apiErrorMessage, apiGet } from '../../api/client';
import { COUNTRIES } from '../../utils/countries';
import { NATIONAL_LINKS } from './shared';

const PAGE = 100;
/** BRExport stopped at 2,000 teams. */
const MAX_PAGES = 20;

interface RankedTeam {
  id: string;
  name: string;
  points: string;
  average_top15_csr: string;
}

interface Ranking {
  country: string;
  teams: RankedTeam[];
}

function NationalRankPage() {
  const { memberKey } = useBRTools();
  const [country, setCountry] = useState<string>('ZA');
  const { data, loading, error, run } = useTask<Ranking>();

  const show = () =>
    run(async () => {
      const teams: RankedTeam[] = [];
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const response = await apiGet<{ rankings?: Record<string, RankedTeam> }>(
          `/country/${country}/rankings?start=${page * PAGE}`,
          memberKey,
        );
        if (response.error) throw new Error(apiErrorMessage(response));
        const batch = Object.values(response.data?.rankings ?? {});
        teams.push(...batch);
        if (batch.length < PAGE) break;
      }
      if (teams.length === 0) throw new Error('No rankings found for that country');
      return { country, teams };
    });

  return (
    <ToolPage title="National" links={NATIONAL_LINKS}>
      <QueryForm onSubmit={show} loading={loading}>
        <SelectField label="Country" value={country} options={COUNTRIES} onChange={setCountry} />
      </QueryForm>
      <TaskStatus loading={loading} error={error} />
      {data && (
        <SheetTables
          fileName={`rankings_${data.country}`}
          sheets={[{
            name: 'Rankings',
            headers: ['Rank', 'Team', 'ID', 'Points', 'XV CSR'],
            rows: data.teams.map((t, i) => [i + 1, t.name, Number(t.id), Number(t.points), Number(t.average_top15_csr)]),
          }]}
        />
      )}
    </ToolPage>
  );
}

export default NationalRankPage;

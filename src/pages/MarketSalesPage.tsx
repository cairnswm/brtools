import { useState } from 'react';
import ToolPage from '../components/tools/ToolPage';
import SheetTables from '../components/tools/SheetTables';
import { Field, INPUT, NumberField, QueryForm, SelectField, TaskStatus } from '../components/tools/Fields';
import { useBRTools } from '../hooks/useBRTools';
import { useTask } from '../hooks/useTask';
import { requireData } from '../api/tools';
import { COUNTRIES } from '../utils/countries';
import { marketSheets, salesPath, type MarketSales, type SalesQuery } from '../utils/marketSales';

const day = (daysAgo: number): string => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
const NATIONALITIES: readonly (readonly [string, string])[] = [['', 'Any'], ...COUNTRIES];

function MarketSalesPage() {
  const { memberKey } = useBRTools();
  const [query, setQuery] = useState<SalesQuery>(() => ({
    from: day(89), to: day(0), ageMin: '', ageMax: '', csrMin: '', csrMax: '', nationality: '',
  }));
  const { data, loading, error, run } = useTask<MarketSales>();

  const set = (key: keyof SalesQuery) => (value: string) => setQuery((current) => ({ ...current, [key]: value }));
  const search = () => run(() => requireData<MarketSales>(salesPath(query), memberKey));

  const date = (key: 'from' | 'to', label: string) => (
    <Field label={label}>
      <input type="date" className={`${INPUT} w-full`} value={query[key]} required onChange={(e) => set(key)(e.target.value)} />
    </Field>
  );
  const number = (key: keyof SalesQuery, label: string) => (
    <NumberField label={label} value={query[key]} onChange={set(key)} required={false} placeholder="Any" />
  );

  return (
    <ToolPage title="Transfer Market Sales">
      <QueryForm onSubmit={search} loading={loading} submitLabel="Search">
        {date('from', 'Closed from')}
        {date('to', 'Closed to')}
        {number('ageMin', 'Youngest')}
        {number('ageMax', 'Oldest')}
        {number('csrMin', 'Lowest CSR')}
        {number('csrMax', 'Highest CSR')}
        <SelectField label="Nationality" value={query.nationality} options={NATIONALITIES} onChange={set('nationality')} />
      </QueryForm>
      <TaskStatus loading={loading} error={error} />
      {data && (
        <>
          <div className="bg-white rounded-lg shadow-md p-4 mb-6 text-sm text-gray-600">
            {data.sales.length.toLocaleString()} closed {data.sales.length === 1 ? 'auction matches' : 'auctions match'}. {data.openListings.toLocaleString()} players are on the market
            now{data.trackingSince && `, and sales have been recorded since ${data.trackingSince.slice(0, 10)}`}.
            {data.truncated && ' Only the newest are shown; narrow the filters to see the rest.'}
            {data.sales.length === 0 && ' A sale appears here once its auction has closed and the next hourly update has run.'}
          </div>
          {data.sales.length > 0 && <SheetTables sheets={marketSheets(data.sales)} fileName="transfer_market_sales" initialSheet="Sales" filterable sortable />}
        </>
      )}
    </ToolPage>
  );
}

export default MarketSalesPage;

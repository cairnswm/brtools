import { useEffect, useState } from 'react';
import Header from '../components/Header';
import { useBRTools } from '../hooks/useBRTools';
import { loadAccessKeyErrors, type AccessKeyError } from '../utils/accessKey';
import { PAGE_COUNT, unusedPages } from '../utils/pages';
import { loadUsage, type MemberPageTotal, type MemberTotal, type PageTotal } from '../utils/usage';

const PERIODS = [7, 30, 90];

const memberName = (member: MemberTotal): string => {
  if (member.member_id === 0) return 'Anonymous';
  return member.username || `Member ${member.member_id}`;
};

const day = (value: string): string => new Date(value).toLocaleDateString();

interface TableProps {
  title: string;
  headings: string[];
  empty?: string;
  /** Shows a search box with this placeholder, matching each row's `search` text. */
  searchLabel?: string;
  /** Adds a totals row: how many rows are shown, and the sum of the `sum` column. */
  total: { one: string; many: string; sum?: number };
  rows: { key: string | number; cells: (string | number)[]; search?: string; onClick?: () => void; selected?: boolean; uncounted?: boolean }[];
}

function Table({ title, headings, rows, searchLabel, total, empty = 'No visits in this period.' }: TableProps) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const shown = term ? rows.filter((row) => row.search?.toLowerCase().includes(term)) : rows;
  const counted = shown.filter((row) => !row.uncounted).length;

  return (
    <div className="bg-white rounded-lg shadow-md p-4 overflow-x-auto">
      <h2 className="text-xl font-semibold text-gray-800 mb-3">{title}</h2>
      {searchLabel && (
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={searchLabel}
          aria-label={searchLabel}
          className="w-full mb-3 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      )}
      {shown.length === 0 ? (
        <p className="text-gray-600">{rows.length === 0 ? empty : `Nothing matches “${search.trim()}”.`}</p>
      ) : (
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b">
              {headings.map((heading) => (
                <th key={heading} className="py-2 pr-4 font-medium">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr
                key={row.key}
                onClick={row.onClick}
                className={`border-b last:border-0 ${row.onClick ? 'cursor-pointer hover:bg-gray-50' : ''} ${row.selected ? 'bg-blue-50' : ''}`}
              >
                {row.cells.map((cell, i) => (
                  <td key={headings[i]} className="py-2 pr-4 text-gray-800">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 font-semibold text-gray-900">
              {headings.map((heading, i) => (
                <td key={heading} className="py-2 pr-4">
                  {i === 0 && `Total: ${counted} ${counted === 1 ? total.one : total.many}`}
                  {i > 0 && i === total.sum && shown.reduce((sum, row) => sum + Number(row.cells[i]), 0).toLocaleString()}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      )}
    </div>
  );
}

function UsagePage() {
  const { memberKey } = useBRTools() as { memberKey: string };
  const [days, setDays] = useState(30);
  const [pages, setPages] = useState<PageTotal[] | null>(null);
  const [members, setMembers] = useState<MemberTotal[]>([]);
  const [selected, setSelected] = useState<MemberTotal | null>(null);
  const [memberPages, setMemberPages] = useState<MemberPageTotal[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [keyErrors, setKeyErrors] = useState<AccessKeyError[]>([]);
  const [keyErrorsFailed, setKeyErrorsFailed] = useState<string | null>(null);

  // Loaded on its own so that a problem here leaves the usage tables showing.
  useEffect(() => {
    let current = true;
    setKeyErrorsFailed(null);
    loadAccessKeyErrors(days, memberKey)
      .then((rows) => {
        if (current) setKeyErrors(rows);
      })
      .catch((err: Error) => {
        if (current) setKeyErrorsFailed(err.message);
      });
    return () => {
      current = false;
    };
  }, [days, memberKey]);

  useEffect(() => {
    let current = true;
    setError(null);
    Promise.all([
      loadUsage<PageTotal>('pages', days, memberKey),
      loadUsage<MemberTotal>('members', days, memberKey),
    ])
      .then(([pageTotals, memberTotals]) => {
        if (!current) return;
        setPages(pageTotals);
        setMembers(memberTotals);
      })
      .catch((err: Error) => {
        if (current) setError(err.message);
      });
    return () => {
      current = false;
    };
  }, [days, memberKey]);

  useEffect(() => {
    let current = true;
    setMemberPages([]);
    if (!selected) return undefined;
    loadUsage<MemberPageTotal>(`members/${selected.member_id}`, days, memberKey)
      .then((totals) => {
        if (current) setMemberPages(totals);
      })
      .catch((err: Error) => {
        if (current) setError(err.message);
      });
    return () => {
      current = false;
    };
  }, [selected, days, memberKey]);

  const unused = unusedPages((pages ?? []).map((p) => p.page));
  const totalVisits = (pages ?? []).reduce((sum, p) => sum + Number(p.visits), 0);
  const anonymousVisits = Number(members.find((m) => m.member_id === 0)?.visits ?? 0);
  const memberCount = members.filter((m) => m.member_id !== 0).length;
  const summary: [string, string][] = [
    ['Unique pages visited', `${PAGE_COUNT - unused.length} of ${PAGE_COUNT}`],
    ['Total page visits', totalVisits.toLocaleString()],
    ['Unique members', memberCount.toLocaleString()],
    ['Visits by members', (totalVisits - anonymousVisits).toLocaleString()],
    ['Anonymous visits', anonymousVisits.toLocaleString()],
    ['Visits per member', memberCount ? ((totalVisits - anonymousVisits) / memberCount).toFixed(1) : '0'],
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />

      <div className="w-full px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-gray-900">Page Usage</h1>
          <div className="flex gap-2">
            {PERIODS.map((period) => (
              <button
                key={period}
                onClick={() => setDays(period)}
                className={`px-4 py-2 rounded-lg font-medium ${days === period ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'}`}
              >
                {period} days
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">{error}</div>
        ) : (
          <>
            {pages && (
              <dl className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                {summary.map(([label, value]) => (
                  <div key={label} className="bg-white rounded-lg shadow-md p-4">
                    <dt className="text-sm text-gray-500">{label}</dt>
                    <dd className="text-2xl font-bold text-gray-900">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <Table
              title="By page"
              headings={['Page', 'Visits', 'Members', 'Last visit']}
              searchLabel="Search by page"
              total={{ one: 'page', many: 'pages', sum: 1 }}
              rows={(pages ?? []).map((p) => ({
                key: p.page,
                search: p.page,
                cells: [p.page, p.visits, p.members, day(p.last_visit)],
              }))}
            />
            {pages && (
              <Table
                title="Not used in this period"
                headings={['Page', 'Visits']}
                empty="Every page was visited."
                total={{ one: 'page', many: 'pages' }}
                rows={unused.map((page) => ({ key: page, cells: [page, 0] }))}
              />
            )}
            <Table
              title="By member"
              headings={['Member', 'Visits', 'Pages', 'Last visit']}
              searchLabel="Search by member name"
              total={{ one: 'member', many: 'members', sum: 1 }}
              rows={members.map((m) => ({
                key: m.member_id,
                search: memberName(m),
                // Anonymous visits add to the sum but are not a member.
                uncounted: m.member_id === 0,
                cells: [memberName(m), m.visits, m.pages, day(m.last_visit)],
                onClick: () => setSelected(m),
                selected: selected?.member_id === m.member_id,
              }))}
            />
            {selected && (
              <Table
                title={`Pages used by ${memberName(selected)}`}
                headings={['Page', 'Visits', 'Last visit']}
                total={{ one: 'page', many: 'pages', sum: 1 }}
                rows={memberPages.map((p) => ({ key: p.page, cells: [p.page, p.visits, day(p.last_visit)] }))}
              />
            )}
            <Table
              title="Access keys that did not work"
              headings={['Key entered', 'Member', 'Problem', 'Attempts', 'Last attempt']}
              empty={keyErrorsFailed ?? 'No failed keys in this period.'}
              searchLabel="Search by key or member"
              total={{ one: 'key', many: 'keys', sum: 3 }}
              rows={(keyErrorsFailed ? [] : keyErrors).map((e) => {
                const member = e.username || (e.member_id ? `Member ${e.member_id}` : 'Unknown');
                return {
                  key: e.access_key,
                  // The member number is searchable even when a name is shown.
                  search: `${e.access_key}\n${member}\n${e.member_id || ''}`,
                  cells: [
                    e.access_key,
                    member,
                    e.reason === 'format' ? 'Wrong format' : 'Rejected by the game',
                    e.attempts,
                    new Date(e.modified_at).toLocaleString(),
                  ],
                };
              })}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default UsagePage;

import { useState } from 'react';
import { filterRows, type ColumnFilter } from '../../utils/filterRows';
import { sortRows, type Sort } from '../../utils/sortRows';
import { downloadSheets, type Sheet } from '../../utils/sheets';

interface Props {
  sheets: Sheet[];
  /** Name of the Excel file holding every sheet. */
  fileName: string;
  /** Name of the sheet shown first; otherwise the first one. */
  initialSheet?: string;
  /** Adds a filter under every column header. The Excel file then holds only the matching rows. */
  filterable?: boolean;
  /** Clicking a column header sorts by it, on screen and in the Excel file. */
  sortable?: boolean;
}

const FILTER_INPUT = 'border border-gray-300 rounded px-2 py-1 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-blue-500';


const format = (value: unknown): string =>
  typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(value ?? '');

function SheetTables({ sheets, fileName, initialSheet, filterable = false, sortable = false }: Props) {
  const [selected, setSelected] = useState(() => Math.max(0, sheets.findIndex((item) => item.name === initialSheet)));
  /** Filters by sheet name, then column. */
  const [filters, setFilters] = useState<Record<string, Record<number, ColumnFilter>>>({});
  const [sorts, setSorts] = useState<Record<string, Sort | undefined>>({});
  const sheet = sheets[selected] ?? sheets[0];
  if (!sheet) return null;

  const shown = sheets.map((item) => ({ ...item, rows: sortRows(filterRows(item.rows, filters[item.name] ?? {}), sorts[item.name]) }));
  const sheetFilters = filters[sheet.name] ?? {};
  const rows = shown[sheets.indexOf(sheet)].rows;
  const filtering = Object.values(sheetFilters).some((filter) =>
    (typeof filter === 'string' ? [filter] : [filter.min, filter.max]).some((text) => text.trim() !== ''));
  const setFilter = (column: number, filter: ColumnFilter) =>
    setFilters((current) => ({ ...current, [sheet.name]: { ...current[sheet.name], [column]: filter } }));
  const sort = sorts[sheet.name];
  // Each click moves on: ascending, descending, then the original order.
  const toggleSort = (column: number) =>
    setSorts((current) => {
      const previous = current[sheet.name];
      if (previous?.column !== column) return { ...current, [sheet.name]: { column, descending: false } };
      return { ...current, [sheet.name]: previous.descending ? undefined : { column, descending: true } };
    });

  const filterInput = (header: string, column: number) => {
    const filter = sheetFilters[column];
    if (!sheet.rangeColumns?.includes(column)) {
      return (
        <input
          type="search"
          aria-label={`Filter ${header}`}
          placeholder="Filter"
          value={typeof filter === 'string' ? filter : ''}
          onChange={(e) => setFilter(column, e.target.value)}
          className={`${FILTER_INPUT} block w-full min-w-[5rem] mt-1`}
        />
      );
    }
    const range = typeof filter === 'object' ? filter : { min: '', max: '' };
    return (
      <div className="flex flex-col gap-1 mt-1">
        {(['min', 'max'] as const).map((end) => (
          <input
            key={end}
            type="number"
            aria-label={`${header} ${end}imum`}
            placeholder={end === 'min' ? 'Min' : 'Max'}
            value={range[end]}
            onChange={(e) => setFilter(column, { ...range, [end]: e.target.value })}
            className={`${FILTER_INPUT} w-full min-w-[4rem]`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap gap-2">
          {sheets.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setSelected(index)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${item === sheet ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
            >
              {item.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => downloadSheets(fileName, shown)}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold text-sm whitespace-nowrap"
        >
          Export to Excel
        </button>
      </div>
      {filterable && (
        <div className="flex flex-wrap items-center gap-3 mb-3 text-sm text-gray-500">
          <span>
            Showing {rows.length.toLocaleString()} of {sheet.rows.length.toLocaleString()} rows. Filter text matches the start of a word; number filters also take
            {' '}&gt;50000, &lt;=25 or 20-24.{sortable && ' Click a column name to sort.'}
          </span>
          {filtering && (
            <button type="button" onClick={() => setFilters((current) => ({ ...current, [sheet.name]: {} }))} className="text-blue-600 hover:underline">
              Clear filters
            </button>
          )}
        </div>
      )}
      {sheet.rows.length === 0 ? (
        <p className="text-sm text-gray-500 py-4">Nothing to show.</p>
      ) : (
        <div className="overflow-auto max-h-[70vh]">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                {sheet.headers.map((header, column) => (
                  <th
                    key={column}
                    aria-sort={sort?.column === column ? (sort.descending ? 'descending' : 'ascending') : undefined}
                    className="px-3 py-2 text-left align-top font-semibold text-gray-600 whitespace-nowrap"
                  >
                    {sortable ? (
                      <button type="button" onClick={() => toggleSort(column)} className="font-semibold hover:text-blue-600">
                        {header}
                        {sort?.column === column && (sort.descending ? ' ▼' : ' ▲')}
                      </button>
                    ) : header}
                    {filterable && filterInput(header, column)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-t border-gray-100 hover:bg-gray-50">
                  {row.map((value, column) => (
                    <td key={column} className="px-3 py-1.5 whitespace-nowrap">
                      {sheet.links?.[column] && value ? (
                        <a href={sheet.links[column](row)} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                          {format(value)}
                        </a>
                      ) : format(value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default SheetTables;

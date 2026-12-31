import { useState } from 'react';
import { filterRows } from '../../utils/filterRows';
import { downloadSheets, type Sheet } from '../../utils/sheets';

interface Props {
  sheets: Sheet[];
  /** Name of the Excel file holding every sheet. */
  fileName: string;
  /** Name of the sheet shown first; otherwise the first one. */
  initialSheet?: string;
  /** Adds a filter box under every column header. The Excel file then holds only the matching rows. */
  filterable?: boolean;
}

const format = (value: unknown): string =>
  typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(value ?? '');

function SheetTables({ sheets, fileName, initialSheet, filterable = false }: Props) {
  const [selected, setSelected] = useState(() => Math.max(0, sheets.findIndex((item) => item.name === initialSheet)));
  /** Filter text by sheet name, then column. */
  const [filters, setFilters] = useState<Record<string, Record<number, string>>>({});
  const sheet = sheets[selected] ?? sheets[0];
  if (!sheet) return null;

  const filtered = sheets.map((item) => ({ ...item, rows: filterRows(item.rows, filters[item.name] ?? {}) }));
  const sheetFilters = filters[sheet.name] ?? {};
  const rows = filtered[sheets.indexOf(sheet)].rows;
  const filtering = Object.values(sheetFilters).some((text) => text.trim() !== '');
  const setFilter = (column: number, text: string) =>
    setFilters((current) => ({ ...current, [sheet.name]: { ...current[sheet.name], [column]: text } }));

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
          onClick={() => downloadSheets(fileName, filtered)}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold text-sm whitespace-nowrap"
        >
          Export to Excel
        </button>
      </div>
      {filterable && (
        <div className="flex flex-wrap items-center gap-3 mb-3 text-sm text-gray-500">
          <span>
            Showing {rows.length.toLocaleString()} of {sheet.rows.length.toLocaleString()} rows. Filter text matches the start of a word; numbers also take
            {' '}&gt;50000, &lt;=25 or 20-24.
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
                  <th key={column} className="px-3 py-2 text-left align-bottom font-semibold text-gray-600 whitespace-nowrap">
                    {header}
                    {filterable && (
                      <input
                        type="search"
                        aria-label={`Filter ${header}`}
                        placeholder="Filter"
                        value={sheetFilters[column] ?? ''}
                        onChange={(e) => setFilter(column, e.target.value)}
                        className="block w-full min-w-[5rem] mt-1 border border-gray-300 rounded px-2 py-1 text-xs font-normal focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-t border-gray-100 hover:bg-gray-50">
                  {row.map((value, column) => (
                    <td key={column} className="px-3 py-1.5 whitespace-nowrap">{format(value)}</td>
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

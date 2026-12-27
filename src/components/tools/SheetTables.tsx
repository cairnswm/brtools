import { useState } from 'react';
import { downloadSheets, type Sheet } from '../../utils/sheets';

interface Props {
  sheets: Sheet[];
  /** Name of the Excel file holding every sheet. */
  fileName: string;
}

const format = (value: unknown): string =>
  typeof value === 'number' ? value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(value ?? '');

function SheetTables({ sheets, fileName }: Props) {
  const [selected, setSelected] = useState(0);
  const sheet = sheets[selected] ?? sheets[0];
  if (!sheet) return null;

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap gap-2">
          {sheets.map((item, index) => (
            <button
              key={item.name}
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
          onClick={() => downloadSheets(fileName, sheets)}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold text-sm whitespace-nowrap"
        >
          Export to Excel
        </button>
      </div>
      {sheet.rows.length === 0 ? (
        <p className="text-sm text-gray-500 py-4">Nothing to show.</p>
      ) : (
        <div className="overflow-auto max-h-[70vh]">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                {sheet.headers.map((header, column) => (
                  <th key={column} className="px-3 py-2 text-left font-semibold text-gray-600 whitespace-nowrap">{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((row, index) => (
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

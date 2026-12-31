import * as XLSX from 'xlsx';

export type Cell = string | number | null | undefined;

/** One table: shown on screen and written as one worksheet. */
export interface Sheet {
  name: string;
  headers: string[];
  rows: Cell[][];
  /** Columns filtered on screen by a minimum and maximum instead of text. */
  rangeColumns?: number[];
  /** Columns whose cells link to a page on screen, by column index; the address is made from the row. */
  links?: Record<number, (row: Cell[]) => string>;
}

/** Excel allows 31 characters in a sheet name, without []:*?/\ */
const sheetName = (name: string, used: Set<string>): string => {
  const clean = name.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31) || 'Sheet';
  let unique = clean;
  for (let n = 2; used.has(unique); n += 1) unique = `${clean.slice(0, 28)} ${n}`;
  used.add(unique);
  return unique;
};

export const buildWorkbook = (sheets: Sheet[]): XLSX.WorkBook => {
  const workbook = XLSX.utils.book_new();
  const used = new Set<string>();
  for (const { name, headers, rows } of sheets) {
    const values = [headers, ...rows.map((row) => row.map((value) => value ?? ''))];
    const sheet = XLSX.utils.aoa_to_sheet(values);
    const width = Math.max(...values.map((row) => row.length));
    sheet['!cols'] = Array.from({ length: width }, (_, column) => ({
      wch: Math.min(40, Math.max(8, ...values.map((row) => String(row[column] ?? '').length + 1))),
    }));
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName(name, used));
  }
  return workbook;
};

export const downloadSheets = (fileName: string, sheets: Sheet[]): void => {
  XLSX.writeFile(buildWorkbook(sheets), `${fileName.replace(/[^a-z0-9_-]/gi, '_')}.xlsx`);
};

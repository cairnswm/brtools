// Sorting of a Sheet's rows by one column.
import type { Cell } from './sheets';

export interface Sort {
  column: number;
  descending: boolean;
}

const isBlank = (value: Cell): boolean => value === null || value === undefined || value === '';

// Commas are dropped so that "1,000,000" sorts after "200,000".
const compare = (a: Cell, b: Cell): number =>
  typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).replace(/,/g, '').localeCompare(String(b).replace(/,/g, ''), undefined, { numeric: true, sensitivity: 'base' });

/** A sorted copy. Blank cells go last in both directions. */
export const sortRows = (rows: Cell[][], sort: Sort | undefined): Cell[][] => {
  if (!sort) return rows;
  const { column, descending } = sort;
  return [...rows].sort((a, b) => {
    const x = a[column];
    const y = b[column];
    if (isBlank(x) || isBlank(y)) return Number(isBlank(x)) - Number(isBlank(y));
    return descending ? compare(y, x) : compare(x, y);
  });
};

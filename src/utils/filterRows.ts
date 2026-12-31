// Per column filtering of a Sheet's rows.
import type { Cell } from './sheets';

const NUMBER = '(-?\\d+(?:\\.\\d+)?)';
const COMPARISON = new RegExp(`^(>=|<=|>|<|=)?${NUMBER}$`);
const RANGE = new RegExp(`^${NUMBER}-${NUMBER}$`);

/** Text typed into a column, or the two ends of a range column; an empty end is open. */
export type ColumnFilter = string | { min: string; max: string };

/**
 * Numbers take an exact value, >, >=, <, <= or a range such as 20-24.
 * Text matches the start of any word, so "sold" does not find "Unsold".
 */
const matches = (value: Cell, filter: string): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'number') {
    const query = filter.replace(/[\s,]/g, '');
    const range = RANGE.exec(query);
    if (range) return value >= Number(range[1]) && value <= Number(range[2]);
    const comparison = COMPARISON.exec(query);
    // An operator still being typed (">") hides nothing.
    if (!comparison) return /^[<>=]+$/.test(query);
    const [, operator, text] = comparison;
    const target = Number(text);
    if (operator === '>') return value > target;
    if (operator === '>=') return value >= target;
    if (operator === '<') return value < target;
    if (operator === '<=') return value <= target;
    return value === target;
  }
  return ` ${value.toLowerCase()}`.includes(` ${filter.toLowerCase()}`);
};

const inRange = (value: Cell, min: string, max: string): boolean =>
  typeof value === 'number' && (min === '' || value >= Number(min)) && (max === '' || value <= Number(max));

/** Rows matching every filter; `filters` is keyed by column index. */
export const filterRows = (rows: Cell[][], filters: Record<number, ColumnFilter>): Cell[][] => {
  const active = Object.entries(filters)
    .map(([column, filter]) => [Number(column), typeof filter === 'string' ? filter.trim() : filter] as const)
    .filter(([, filter]) => (typeof filter === 'string' ? filter !== '' : filter.min !== '' || filter.max !== ''));
  if (!active.length) return rows;
  return rows.filter((row) => active.every(([column, filter]) =>
    typeof filter === 'string' ? matches(row[column], filter) : inRange(row[column], filter.min, filter.max)));
};

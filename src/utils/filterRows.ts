// Per column filtering of a Sheet's rows.
import type { Cell } from './sheets';

const NUMBER = '(-?\\d+(?:\\.\\d+)?)';
const COMPARISON = new RegExp(`^(>=|<=|>|<|=)?${NUMBER}$`);
const RANGE = new RegExp(`^${NUMBER}-${NUMBER}$`);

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

/** Rows matching every filter; `filters` is keyed by column index. */
export const filterRows = (rows: Cell[][], filters: Record<number, string>): Cell[][] => {
  const active = Object.entries(filters)
    .map(([column, text]) => [Number(column), text.trim()] as const)
    .filter(([, text]) => text !== '');
  return active.length ? rows.filter((row) => active.every(([column, text]) => matches(row[column], text))) : rows;
};

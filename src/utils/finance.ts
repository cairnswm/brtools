import type { FinanceTransaction } from '../types/tools';
import type { Sheet } from './sheets';

/** Blackout Rugby's transaction types. */
const INCOME = '1';

const isIncome = (t: FinanceTransaction) => t.type === INCOME;
const total = (list: FinanceTransaction[]) => list.reduce((sum, t) => sum + t.amount, 0);

export const financeSheets = (transactions: FinanceTransaction[]): Sheet[] => {
  const income = transactions.filter(isIncome);
  const expenses = transactions.filter((t) => !isIncome(t));
  const categories = [...new Set(transactions.map((t) => t.category))].sort();

  const detail = (name: string, list: FinanceTransaction[]): Sheet => ({
    name,
    headers: ['Item', 'Category', 'Amount', 'Balance'],
    rows: [...list.map((t) => [t.detail, t.category, t.amount, t.balance]), ['Total', '', total(list), null]],
  });

  return [
    {
      name: 'Summary',
      headers: ['Category', 'Income', 'Expenses', 'Net'],
      rows: [
        ...categories.map((category) => {
          const earned = total(income.filter((t) => t.category === category));
          const spent = total(expenses.filter((t) => t.category === category));
          return [category, earned, spent, earned - spent];
        }),
        ['Total', total(income), total(expenses), total(income) - total(expenses)],
      ],
    },
    detail('Income', income),
    detail('Expenses', expenses),
  ];
};

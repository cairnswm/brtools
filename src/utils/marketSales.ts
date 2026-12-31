// Transfer market sales, as recorded hourly by the API (GET /market/sales).
import type { Cell, Sheet } from './sheets';

const SKILLS = [
  ['stamina', 'Stamina'], ['handling', 'Handling'], ['attack', 'Attack'], ['defense', 'Defense'],
  ['technique', 'Technique'], ['strength', 'Strength'], ['jumping', 'Jumping'], ['speed', 'Speed'],
  ['agility', 'Agility'], ['kicking', 'Kicking'],
] as const;

const TRAITS = [
  ['form', 'Form'], ['aggression', 'Aggression'], ['discipline', 'Discipline'],
  ['leadership', 'Leadership'], ['experience', 'Experience'],
] as const;

type Attribute = (typeof SKILLS | typeof TRAITS)[number][0];

export type MarketSale = Record<Attribute, number | null> & {
  player_id: number;
  name: string | null;
  nationality: string | null;
  age: number | null;
  height: number | null;
  weight: number | null;
  salary: number | null;
  csr: number | null;
  status: 'sold' | 'unsold';
  sale_price: number | null;
  /** ISO 8601, UTC. */
  deadline: string;
  game_season: number | null;
  game_round: number | null;
};

export interface MarketSales {
  sales: MarketSale[];
  openListings: number;
  trackingSince: string | null;
  /** More matched than were sent. */
  truncated: boolean;
}

export interface SalesQuery {
  from: string;
  to: string;
  ageMin: string;
  ageMax: string;
  csrMin: string;
  csrMax: string;
  nationality: string;
}

export const salesPath = (query: SalesQuery): string => {
  const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value !== ''));
  return `/market/sales?${params.toString()}`;
};

const CSR_BAND = 25000;

const two = (value: number): string => String(value).padStart(2, '0');

/** "2026-03-07 18:30" in the viewer's time zone. */
const dateTime = (iso: string): string => {
  const at = new Date(iso);
  return `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())} ${two(at.getHours())}:${two(at.getMinutes())}`;
};

const median = (sorted: number[]): number => {
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

/** Sale counts and prices for each value of `keyOf`, lowest key first. Prices are of sold players only. */
const priceBy = (name: string, heading: string, sales: MarketSale[], keyOf: (sale: MarketSale) => number | null, label: (key: number) => Cell): Sheet => {
  const groups = new Map<number, MarketSale[]>();
  for (const sale of sales) {
    const key = keyOf(sale);
    if (key !== null) groups.set(key, [...(groups.get(key) ?? []), sale]);
  }
  return {
    name,
    headers: [heading, 'Sold', 'Unsold', 'Average price', 'Median price', 'Lowest', 'Highest'],
    rows: [...groups.entries()]
      .sort(([a], [b]) => a - b)
      .map(([key, group]) => {
        const prices = group.filter((s) => s.status === 'sold').map((s) => s.sale_price ?? 0).sort((a, b) => a - b);
        const stats = prices.length
          ? [Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length), Math.round(median(prices)), prices[0], prices[prices.length - 1]]
          : [null, null, null, null];
        return [label(key), prices.length, group.length - prices.length, ...stats];
      }),
  };
};

const SALES_HEADERS = [
  'Player', 'Player ID', 'Nat', 'Age', 'CSR', 'Result', 'Price', 'Closed',
  ...SKILLS.map(([, label]) => label), ...TRAITS.map(([, label]) => label), 'Height', 'Weight', 'Salary',
];

/** Age, CSR, Price, then Stamina through Salary. */
const RANGE_COLUMNS = SALES_HEADERS.map((_, column) => column).filter(
  (column) => ['Age', 'CSR', 'Price'].includes(SALES_HEADERS[column]) || column >= SALES_HEADERS.indexOf('Stamina'),
);

export const marketSheets = (sales: MarketSale[]): Sheet[] => [
  priceBy('By age', 'Age', sales, (s) => s.age, (age) => age),
  priceBy(
    'By CSR', 'CSR', sales,
    (s) => (s.csr === null ? null : Math.floor(s.csr / CSR_BAND)),
    (band) => `${(band * CSR_BAND).toLocaleString()} – ${((band + 1) * CSR_BAND - 1).toLocaleString()}`,
  ),
  {
    name: 'Sales',
    headers: SALES_HEADERS,
    rangeColumns: RANGE_COLUMNS,
    links: {
      [SALES_HEADERS.indexOf('Player')]: (row) =>
        `https://www.blackoutrugby.com/game/club.squad.php#player=${row[SALES_HEADERS.indexOf('Player ID')]}`,
    },
    rows: sales.map((s) => [
      s.name, String(s.player_id), s.nationality, s.age, s.csr, s.status === 'sold' ? 'Sold' : 'Unsold', s.sale_price,
      dateTime(s.deadline),
      ...SKILLS.map(([key]) => s[key]), ...TRAITS.map(([key]) => s[key]), s.height, s.weight, s.salary,
    ]),
  },
];

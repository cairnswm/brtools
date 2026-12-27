import * as XLSX from 'xlsx';
import { playerName, SIDES } from './matchData';
import { SQUAD_SIZE } from './prematchData';
import type { Side } from '../types/match';
import type { LineupSource, PrematchData, PrematchPlayer } from '../types/prematch';

export const SOURCE_LABELS: Record<LineupSource, string> = {
  actual: 'Actual',
  confirmed: 'Confirmed',
  predicted: 'Predicted',
  none: 'No lineup',
};

/** One line saying how far the lineups on show can be trusted. */
export const reportTitle = (data: PrematchData): string => {
  const { home, guest } = data.teams;
  if (home.source !== guest.source) {
    return [home, guest].map((team) => `${team.info.name}: ${SOURCE_LABELS[team.source].toUpperCase()}`).join(' | ');
  }
  return {
    actual: 'ACTUAL LINEUPS - MATCH PLAYED',
    confirmed: 'CONFIRMED LINEUPS',
    predicted: 'PREDICTED LINEUPS - NOT CONFIRMED',
    none: 'NO LINEUPS AVAILABLE',
  }[home.source];
};

export const MEASURES: { label: string; key: keyof PrematchPlayer }[] = [
  { label: 'CSR', key: 'csr' },
  { label: 'Height', key: 'height' },
  { label: 'Weight', key: 'weight' },
  { label: 'Agr', key: 'aggression' },
  { label: 'Disc', key: 'discipline' },
  { label: 'Exp', key: 'experience' },
  { label: 'Form', key: 'form' },
  { label: 'Energy', key: 'energy' },
];

/** The position groups of the original pre-match report, by shirt number. */
export const GROUPS: { label: string; numbers: number[] }[] = [
  { label: 'Average', numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { label: 'Forwards', numbers: [1, 2, 3, 4, 5, 6, 7, 8] },
  { label: 'Tight 5', numbers: [1, 2, 3, 4, 5] },
  { label: 'Front Row', numbers: [1, 2, 3] },
  { label: 'Lineouts', numbers: [2, 4, 5] },
  { label: 'Locks', numbers: [4, 5] },
  { label: 'Loosies', numbers: [6, 7, 8] },
  { label: 'Backs', numbers: [9, 10, 11, 12, 13, 14, 15] },
  { label: 'Running Backs', numbers: [11, 12, 13, 14] },
  { label: 'Kicking Backs', numbers: [9, 10, 15] },
  { label: 'No 10-13', numbers: [10, 12, 13] },
];

export const SHIRT_NUMBERS = Array.from({ length: SQUAD_SIZE }, (_, i) => i + 1);

export interface Slot {
  playerId: string;
  name: string;
  /** C for captain, K for kicker. */
  role: string;
  values: (number | null)[];
}

export const slotFor = (data: PrematchData, side: Side, number: number): Slot | null => {
  const lineup = data.teams[side].lineup;
  const playerId = lineup?.slots[number];
  if (!lineup || !playerId) return null;
  const player = data.players[playerId];
  return {
    playerId,
    name: playerName(data.players, playerId),
    role: `${playerId === lineup.captain ? 'C' : ''}${playerId === lineup.kicker ? 'K' : ''}`,
    // Some players only share their name.
    values: MEASURES.map(({ key }) => (Number(player?.[key]) > 0 ? Number(player?.[key]) : null)),
  };
};

export const groupAverage = (data: PrematchData, side: Side, numbers: number[], measure: number): number | null => {
  const values = numbers.flatMap((number) => slotFor(data, side, number)?.values[measure] ?? []);
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
};

// ── Workbook ──────────────────────────────────────────────────────────────

// Home: name, C/K, measures. Then the shirt number. Then the same for the away side.
const SIDE_WIDTH = MEASURES.length + 2;
const START: Record<Side, number> = { home: 0, guest: SIDE_WIDTH + 1 };
const NUMBER_COLUMN = SIDE_WIDTH;
const FIRST_PLAYER_ROW = 4; // zero based

type Cell = XLSX.CellObject | string | number | null;

const lineupSheet = (data: PrematchData): XLSX.WorkSheet => {
  const width = START.guest + SIDE_WIDTH;
  const blank = (): Cell[] => Array(width).fill(null);
  const rows: Cell[][] = [];

  const titleRow = blank();
  titleRow[0] = reportTitle(data);
  rows.push(titleRow);

  const teamRow = blank();
  SIDES.forEach((side) => {
    const { info, source } = data.teams[side];
    teamRow[START[side]] = `${side === 'home' ? 'Home' : 'Away'}: ${info.name} (${SOURCE_LABELS[source]})`;
  });
  rows.push(teamRow, blank());

  const header = blank();
  SIDES.forEach((side) => {
    ['Name', 'C/K', ...MEASURES.map((measure) => measure.label)].forEach((label, i) => {
      header[START[side] + i] = label;
    });
  });
  header[NUMBER_COLUMN] = 'No';
  rows.push(header);

  SHIRT_NUMBERS.forEach((number) => {
    const row = blank();
    row[NUMBER_COLUMN] = number;
    SIDES.forEach((side) => {
      const slot = slotFor(data, side, number);
      if (!slot) return;
      row[START[side]] = slot.name;
      row[START[side] + 1] = slot.role;
      slot.values.forEach((value, i) => {
        row[START[side] + 2 + i] = value;
      });
    });
    rows.push(row);
  });

  // Averages stay as formulas so they follow any changes made to the lineups.
  rows.push(blank());
  GROUPS.forEach(({ label, numbers }) => {
    const row = blank();
    row[NUMBER_COLUMN] = label;
    SIDES.forEach((side) => {
      row[START[side]] = label;
      MEASURES.forEach((_, measure) => {
        const column = START[side] + 2 + measure;
        const value = groupAverage(data, side, numbers, measure);
        if (value === null) return;
        const cells = numbers.map((number) => XLSX.utils.encode_cell({ c: column, r: FIRST_PLAYER_ROW + number - 1 }));
        row[column] = { t: 'n', v: value, f: `AVERAGE(${cells.join(',')})`, z: '0.0' };
      });
    });
    rows.push(row);
  });

  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet['!cols'] = Array.from({ length: width }, (_, column) => ({
    wch: column === START.home || column === START.guest ? 26 : column === NUMBER_COLUMN ? 14 : 10,
  }));
  return sheet;
};

const predictionRows = (data: PrematchData): (string | number)[][] =>
  SIDES.filter((side) => data.teams[side].source === 'predicted').flatMap((side) => {
    const team = data.teams[side];
    return [
      [team.info.name],
      ['Fixtures used', 'Date', 'Competition'],
      ...team.basis.map((past) => [Number(past.id), new Date(past.matchstart).toLocaleDateString(), past.competition]),
      [],
      ['No', 'Player', 'Times at this number', 'Times in the 23', 'Fixtures used'],
      ...SHIRT_NUMBERS.flatMap((number) => {
        const pick = team.picks[number];
        const id = team.lineup?.slots[number];
        return pick ? [[number, playerName(data.players, id), pick.inSlot, pick.named, team.basis.length]] : [];
      }),
      [],
      ['Left out', 'Reason'],
      ...team.excluded.map((out) => [playerName(data.players, out.id), out.reason]),
      [],
      [],
    ];
  });

export const buildPrematchWorkbook = (data: PrematchData): XLSX.WorkBook => {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, lineupSheet(data), 'Lineups');
  const basis = predictionRows(data);
  if (basis.length) {
    const sheet = XLSX.utils.aoa_to_sheet(basis);
    sheet['!cols'] = [{ wch: 16 }, { wch: 30 }, { wch: 22 }, { wch: 16 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(workbook, sheet, 'Prediction Basis');
  }
  return workbook;
};

export const downloadPrematchWorkbook = (data: PrematchData): void => {
  const sources = [...new Set(SIDES.map((side) => data.teams[side].source))].join('_');
  const name = `prematch_${sources}_${data.id}_${data.teams.home.info.name}_vs_${data.teams.guest.info.name}`
    .replace(/[^a-z0-9_]/gi, '_');
  XLSX.writeFile(buildPrematchWorkbook(data), `${name}.xlsx`);
};

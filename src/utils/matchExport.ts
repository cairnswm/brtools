import * as XLSX from 'xlsx';
import {
  SIDES,
  eventCount,
  eventsOf,
  lineupOf,
  playerName,
  playerStatRows,
  statColumns,
  statShare,
} from './matchData';
import type { EventList, MatchData, MatchSummaryTeam, Side } from '../types/match';

type Cell = string | number;
type Rows = Cell[][];

const TYPE_LABELS = { club: 'Club', u20: 'Under 20', national: 'National Team' };

const RATINGS = ['scrum', 'lineout', 'ruck', 'maul', 'attack', 'defense', 'kicking', 'handling', 'stamina'];

/** Numeric strings become numbers so the spreadsheet can sort and sum them. */
const cell = (value: unknown): Cell => {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return '';
  return value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : value;
};

const title = (text: string): string =>
  text.replace(/_/g, ' ').replace(/^./, (first) => first.toUpperCase());

export const LINEUP_HEADERS = [
  'No', 'Role', 'Player', 'CSR', 'Age', 'Height', 'Weight', 'Experience',
  'Aggression', 'Discipline', 'Rating', 'Performance', 'Potential',
];

export const lineupRows = (data: MatchData, side: Side): Rows =>
  lineupOf(data.fixture.reporterSummary, side).map((entry) => {
    const player = data.players[entry.id];
    return [
      cell(entry.position),
      Number(entry.position) <= 15 ? 'Starter' : 'Bench',
      playerName(data.players, entry.id),
      cell(player?.csr),
      cell(player?.age),
      cell(player?.height),
      cell(player?.weight),
      cell(player?.experience),
      cell(player?.aggression),
      cell(player?.discipline),
      cell(entry.rating),
      entry.performance ?? '',
      entry.potential ?? '',
    ];
  });

const detailRows = (data: MatchData): Rows => {
  const { fixture, teams } = data;
  const { weather, attendance } = fixture.matchSummary ?? {};
  const areas = ['standing', 'uncovered', 'covered', 'members', 'corporate'] as const;
  return [
    ['Field', 'Value'],
    ['Fixture ID', cell(data.id)],
    ['Fixture type', TYPE_LABELS[data.type]],
    ['Season', cell(fixture.season)],
    ['Round', cell(fixture.round)],
    ['Competition', fixture.friendlycompetitionshort || fixture.competition],
    ['Match start', new Date(fixture.matchstart).toLocaleString()],
    ['Home team', teams.home.name],
    ['Home team ID', cell(fixture.hometeamid)],
    ['Away team', teams.guest.name],
    ['Away team ID', cell(fixture.guestteamid)],
    ['Venue', fixture.venue || teams.home.stadium || ''],
    ['Weather code', cell(weather?.id)],
    ['Night match', weather ? (weather.night === '1' ? 'Yes' : 'No') : ''],
    ...areas.map((area): Cell[] => [`Attendance: ${area}`, cell(attendance?.[area])]),
    ['Attendance: total', attendance ? areas.reduce((sum, area) => sum + Number(attendance[area] || 0), 0) : ''],
  ];
};

const summaryRows = (data: MatchData): Rows => {
  const summary = data.fixture.matchSummary;
  if (!summary) return [];
  const name = (id?: string) => playerName(data.players, id);
  const events: [string, keyof MatchSummaryTeam][] = [
    ['Try', 'tries'], ['Conversion', 'conversions'], ['Penalty', 'penalties'],
    ['Drop goal', 'dropgoals'], ['Injury', 'injuries'], ['Substitution', 'subs'],
  ];
  return [
    ['', data.teams.home.name, data.teams.guest.name],
    ['Score', cell(summary.home.points), cell(summary.guest.points)],
    ['Intensity', cell(summary.home.intensity), cell(summary.guest.intensity)],
    [],
    ['Team', 'Event', 'Player', 'Number', 'Minutes played', 'Replaced by', 'Days injured'],
    ...SIDES.flatMap((side) =>
      events.flatMap(([label, key]) =>
        eventsOf(summary[side][key] as EventList).map((event): Cell[] => [
          data.teams[side].name,
          label,
          name(event.id),
          cell(event.number),
          cell(event.minutesplayed),
          name(event.replacedby),
          cell(event.daysinjured),
        ]),
      ),
    ),
  ];
};

const reporterRows = (data: MatchData): Rows => {
  const reporter = data.fixture.reporterSummary;
  if (!reporter) return [];
  const skipped = ['player', 'teamid', 'player_to_watch'];
  const keys = [...new Set(SIDES.flatMap((side) => Object.keys(reporter[side])))].filter(
    (key) => !skipped.includes(key),
  );
  return [
    ['', data.teams.home.name, data.teams.guest.name],
    ['Man of the match', playerName(data.players, reporter.motm)],
    ['Player to watch', ...SIDES.map((side) => playerName(data.players, reporter[side].player_to_watch))],
    ...keys.map((key): Cell[] => [title(key), ...SIDES.map((side) => cell(reporter[side][key]))]),
  ];
};

/** The same figures as the Match Stats tab. */
const matchStatsRows = (data: MatchData): Rows => {
  const { matchSummary: summary, reporterSummary: reporter } = data.fixture;
  if (!summary && !reporter) return [];
  const row = (label: string, value: (side: Side) => Cell): Cell[] => [label, value('home'), value('guest')];
  const territory = statShare(data.statistics, 'territory');
  const possession = statShare(data.statistics, 'possession');
  return [
    ['', data.teams.home.name, data.teams.guest.name],
    row('Score', (side) => cell(summary?.[side].points)),
    row('Tries', (side) => eventCount(summary?.[side].tries)),
    row('Conversions', (side) => eventCount(summary?.[side].conversions)),
    row('Penalties', (side) => eventCount(summary?.[side].penalties)),
    row('Drop goals', (side) => eventCount(summary?.[side].dropgoals)),
    row('Territory %', (side) => territory?.[side] ?? ''),
    row('Possession %', (side) => possession?.[side] ?? ''),
    ...RATINGS.map((key) =>
      row(`${title(key)} stars`, (side) => {
        const value = Number(reporter?.[side][key] ?? 0);
        return value ? Math.round(value / 2) : '';
      }),
    ),
  ];
};

const teamStatisticsRows = (data: MatchData): Rows => {
  const { statistics, teams } = data;
  const blocks = ['home team stats', 'guest team stats', 'home team halftime stats', 'guest team halftime stats']
    .map((key) => statistics?.[key]);
  const keys = [...new Set(blocks.flatMap((block) => Object.keys(block ?? {})))].filter((key) => key !== 'id');
  if (keys.length === 0) return [];
  return [
    ['Statistic', teams.home.name, teams.guest.name, `${teams.home.name} (half time)`, `${teams.guest.name} (half time)`],
    ...keys.map((key): Cell[] => [title(key), ...blocks.map((block) => cell(block?.[key]))]),
  ];
};

const allLineupRows = (data: MatchData): Rows => {
  const rows = SIDES.flatMap((side) =>
    lineupRows(data, side).map((row): Cell[] => [data.teams[side].name, ...row]),
  );
  return rows.length ? [['Team', ...LINEUP_HEADERS], ...rows] : [];
};

const playerStatisticsRows = (data: MatchData, side: Side): Rows => {
  const rows = playerStatRows(data.statistics, side);
  if (rows.length === 0) return [];
  const columns = statColumns(rows);
  return [
    ['No', 'Player', ...columns.map(title)],
    ...rows.map((row): Cell[] => [
      row.number,
      playerName(data.players, row.id),
      ...columns.map((column) => cell(row.stats[column])),
    ]),
  ];
};

/** One workbook holding everything on the page. Sheets without data are left out. */
export const buildMatchWorkbook = (data: MatchData): XLSX.WorkBook => {
  const sheets: [string, Rows][] = [
    ['Match Details', detailRows(data)],
    ['Match Summary', summaryRows(data)],
    ['Reporter Summary', reporterRows(data)],
    ['Match Stats', matchStatsRows(data)],
    ['Team Statistics', teamStatisticsRows(data)],
    ['Lineups', allLineupRows(data)],
    ['Home Player Stats', playerStatisticsRows(data, 'home')],
    ['Away Player Stats', playerStatisticsRows(data, 'guest')],
  ];
  const workbook = XLSX.utils.book_new();
  for (const [name, rows] of sheets) {
    if (rows.length === 0) continue;
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const width = Math.max(...rows.map((row) => row.length));
    sheet['!cols'] = Array.from({ length: width }, (_, column) => ({
      wch: Math.min(40, Math.max(8, ...rows.map((row) => String(row[column] ?? '').length + 1))),
    }));
    XLSX.utils.book_append_sheet(workbook, sheet, name);
  }
  return workbook;
};

export const downloadMatchWorkbook = (data: MatchData): void => {
  const name = `match_${data.id}_${data.teams.home.name}_vs_${data.teams.guest.name}`.replace(/[^a-z0-9_]/gi, '_');
  XLSX.writeFile(buildMatchWorkbook(data), `${name}.xlsx`);
};

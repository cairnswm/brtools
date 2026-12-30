// BRExport's "Team Extract": a sheet per team with its details, squad, averages and youth.
import { formatBirthday } from './formatters';
import type { ApiPlayer, ApiTeam, SideType } from '../types/tools';
import type { Cell, Sheet } from './sheets';

const SKILLS = [
  'stamina', 'handling', 'attack', 'defense', 'technique', 'strength', 'jumping', 'speed', 'agility', 'kicking',
] as const;
const SKILL_HEADERS = ['Sta', 'Hand', 'Att', 'Def', 'Tech', 'Str', 'Jump', 'Spd', 'Agi', 'Kick'];

const number = (value: unknown): number => Number(value) || 0;
const nationality = (p: ApiPlayer) => [p.nationality, p.dualnationality].filter(Boolean).join(', ');
const birthday = (p: ApiPlayer) => formatBirthday(String(p.birthday ?? ''));

/** Blackout Rugby sends zeros for the skills of players on other people's teams. */
const skillsShown = (player: ApiPlayer) => SKILLS.some((skill) => number(player[skill]) > 0);
const skillCells = (player: ApiPlayer): Cell[] => SKILLS.map((skill) => (skillsShown(player) ? number(player[skill]) : null));

/** Scouting can give a youth skill as a band instead of a number; each counts as the bottom of its band. */
const BANDS: Record<string, number> = { low: 1, medium: 6, high: 11 };

/** A skill to estimate from: an unknown one is guessed as the square root of the player's stars. */
const estimatedSkill = (player: ApiPlayer, skill: (typeof SKILLS)[number]): number => {
  const value = String(player[skill] ?? '').trim().toLowerCase();
  return BANDS[value] ?? (number(value) || Math.sqrt(number(player.scouting_stars_used)));
};

/** False only when every skill is zero, which is how another team's players arrive. */
const canEstimate = (player: ApiPlayer) => SKILLS.some((skill) => String(player[skill] ?? '0') !== '0');

/** BRExport's estimate of a youth player's CSR once promoted, from the skills alone. */
export const predictedCsr = (player: ApiPlayer) => {
  if (!canEstimate(player)) return { high: null, medium: null, low: null, withForm: null };
  const at = (power: number) => SKILLS.reduce((sum, skill) => sum + Math.pow(Math.max(0, estimatedSkill(player, skill) - 1), power), 0);
  const [high, medium, low] = [at(3.89), at(3.79), at(3.69)];
  return {
    high: Math.round(high),
    medium: Math.round(medium),
    low: Math.round(low),
    withForm: Math.round(Math.round(high + medium + low) / 3 + (number(player.form) - 6) * 2500),
  };
};

const AVERAGED = ['salary', 'csr', 'age', 'aggression', 'discipline', 'leadership', 'experience', 'form', 'energy'] as const;

const average = (players: ApiPlayer[], key: string): number =>
  players.length ? Math.round((players.reduce((sum, p) => sum + number(p[key]), 0) / players.length) * 10) / 10 : 0;

const top = (players: ApiPlayer[], key: string, count: number) =>
  [...players].sort((a, b) => number(b[key]) - number(a[key])).slice(0, count);

export interface Squad {
  team: ApiTeam;
  players: ApiPlayer[] | null;
  youth: ApiPlayer[] | null;
}

/** The groups BRExport averaged; national and under 20 teams also get their weakest 15. */
const averageGroups = (players: ApiPlayer[], international: boolean): [string, ApiPlayer[]][] => [
  ['All players', players],
  ['Top 15 by CSR', top(players, 'csr', 15)],
  ['Fittest 15', top(players, 'energy', 15)],
  ...(international ? [['Bottom 15 by CSR', top(players, 'csr', players.length).slice(-15)] as [string, ApiPlayer[]]] : []),
];

const minimumSalary = (players: ApiPlayer[]): number => Math.round(average(top(players, 'salary', 22), 'salary') / 2);

const tenthCsr = (players: ApiPlayer[]): number => number(top(players, 'csr', 10)[9]?.csr);

const seniorSheet = (name: string, players: ApiPlayer[]): Sheet => ({
  name,
  headers: [
    'ID', 'Name', 'Salary', 'CSR', 'Age', 'Birthday', 'Height', 'Weight', 'Aggression', 'Discipline', 'Leadership',
    'Experience', 'Form', 'Energy', ...SKILL_HEADERS, 'Nationality',
  ],
  rows: players.map((p) => [
    Number(p.id), p.name, number(p.salary), number(p.csr), number(p.age), birthday(p), number(p.height),
    number(p.weight), number(p.aggression), number(p.discipline), number(p.leadership), number(p.experience),
    number(p.form), number(p.energy), ...skillCells(p), nationality(p),
  ]),
});

const youthSheet = (name: string, youth: ApiPlayer[]): Sheet => ({
  name,
  headers: [
    'ID', 'Name', 'Stars', 'Age', 'Birthday', 'Weight', 'Height', 'Aggression', 'Discipline', 'Leadership',
    'Experience', 'Form', 'Energy', ...SKILL_HEADERS, 'Nationality', 'High CSR', 'Med CSR', 'Low CSR', 'CSR with form',
  ],
  rows: youth.map((p) => {
    const csr = predictedCsr(p);
    return [
      Number(p.id), p.name, number(p.scouting_stars_used), number(p.age), birthday(p), number(p.weight),
      number(p.height), number(p.aggression), number(p.discipline), number(p.leadership), number(p.experience),
      number(p.form), number(p.energy), ...skillCells(p), nationality(p),
      csr.high, csr.medium, csr.low, csr.withForm,
    ];
  }),
});

/** Only the players: a tab per team, and one for its youth when they were loaded. */
export const playerSheets = (squads: Squad[]): Sheet[] =>
  squads.flatMap(({ team, players, youth }) => [
    ...(players ? [seniorSheet(team.name, players)] : []),
    // Cut the name short enough that "youth" survives Excel's 31 character limit.
    ...(youth ? [youthSheet(`${team.name.slice(0, 25)} youth`, youth)] : []),
  ]);

const teamSheets = ({ team, players, youth }: Squad, international: boolean): Sheet[] => {
  const details: Cell[][] = [
    ['Team ID', Number(team.id)],
    ['Name', team.name],
    ['Stadium', team.stadium],
    ['Nickname', [team.nickname_1, team.nickname_2, team.nickname_3].filter(Boolean).join(', ')],
    ['Regional rank', team.regional_rank],
    ['National rank', team.national_rank],
    ['World rank', team.world_rank],
  ];
  if (players) {
    details.push(['Minimum salary', minimumSalary(players)]);
    if (international) details.push(['10th best CSR', tenthCsr(players)]);
  }
  const sheets: Sheet[] = [{ name: `${team.name} info`, headers: ['Detail', 'Value'], rows: details }];

  if (players) {
    sheets.push(seniorSheet(`${team.name} players`, players));
    sheets.push({
      name: `${team.name} averages`,
      headers: ['Group', 'Salary', 'CSR', 'Age', 'Aggression', 'Discipline', 'Leadership', 'Experience', 'Form', 'Energy'],
      rows: averageGroups(players, international).map(([label, group]) => [label, ...AVERAGED.map((key) => average(group, key))]),
    });
  }

  if (youth) sheets.push(youthSheet(`${team.name} youth`, youth));
  return sheets;
};

/** With more than one team, a summary comes first. */
export const extractSheets = (squads: Squad[], type: SideType): Sheet[] => {
  const international = type !== '';
  const summary: Sheet = {
    name: 'Summary',
    headers: [
      'Team ID', 'Name', 'Average CSR', 'Top 15 CSR', 'Average energy', 'Average experience', 'Average age',
      'Average salary', ...(international ? ['Bottom 15 CSR', '10th best CSR'] : []),
    ],
    rows: squads.flatMap(({ team, players }) =>
      players
        ? [[
            Number(team.id), team.name, average(players, 'csr'), average(top(players, 'csr', 15), 'csr'),
            average(players, 'energy'), average(players, 'experience'), average(players, 'age'), average(players, 'salary'),
            ...(international ? [average(top(players, 'csr', players.length).slice(-15), 'csr'), tenthCsr(players)] : []),
          ]]
        : [],
    ),
  };
  const sheets = squads.flatMap((squad) => teamSheets(squad, international));
  return squads.length > 1 && summary.rows.length ? [summary, ...sheets] : sheets;
};

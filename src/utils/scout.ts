// The scout report BRExport produced: who a team plays where, how they perform, and a likely XV.
import { lineupOf, playerStatRows, SIDES } from './matchData';
import { formatBirthday } from './formatters';
import type { Fixture, FixtureStatistics } from '../types/match';
import type { ApiPlayer } from '../types/tools';
import type { Cell, Sheet } from './sheets';

export const MATCHES_USED = 11;
const IGNORED = ['ThursdayFriendly', 'Anytime'];

/** Position group by starting shirt number. */
const POSITIONS: Record<number, string> = {
  1: 'Prop', 2: 'Hooker', 3: 'Prop', 4: 'Lock', 5: 'Lock', 6: 'Flank', 7: 'Flank', 8: 'Eighthman',
  9: 'Scrumhalf', 10: 'Flyhalf', 11: 'Wing', 12: 'Center', 13: 'Center', 14: 'Wing', 15: 'Fullback',
};

const INTENSITY: Record<string, string> = { '1': 'WNWIM', '2': 'Normal', '3': 'LTNT' };

/** The newest competitive matches with a reporter's summary. */
export const scoutFixtures = (fixtures: Fixture[]): Fixture[] =>
  fixtures
    .filter((f) => f.reporterSummary && !IGNORED.includes(f.competition))
    .sort((a, b) => new Date(b.matchstart).getTime() - new Date(a.matchstart).getTime())
    .slice(0, MATCHES_USED);

/** How much each of energy, experience and form (0–10) pulls down a player's CSR. */
export interface Weights {
  energy: number;
  experience: number;
  form: number;
}

export const DEFAULT_WEIGHTS: Weights = { energy: 3, experience: 5, form: 3 };

interface ScoutPlayer {
  player: ApiPlayer;
  position: string;
  inPosition: number;
  starts: number;
  stars: number;
  bestStars: number;
}

const number = (value: unknown): number => Number(value) || 0;

const summarise = (player: ApiPlayer, fixtures: Fixture[]): ScoutPlayer => {
  const byPosition = new Map<string, number[]>();
  for (const fixture of fixtures) {
    for (const side of SIDES) {
      for (const entry of lineupOf(fixture.reporterSummary, side)) {
        const position = POSITIONS[Number(entry.position)];
        if (entry.id !== player.id || !position) continue;
        byPosition.set(position, [...(byPosition.get(position) ?? []), number(entry.rating) / 2]);
      }
    }
  }
  const [position, ratings] = [...byPosition].sort((a, b) => b[1].length - a[1].length)[0] ?? ['Bench', []];
  return {
    player,
    position,
    inPosition: ratings.length,
    starts: [...byPosition.values()].reduce((sum, list) => sum + list.length, 0),
    stars: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0,
    bestStars: Math.max(0, ...ratings),
  };
};

const adjustedCsr = (player: ApiPlayer, weights: Weights): number => {
  const energy = number(player.energy) > 10 ? number(player.energy) / 10 : number(player.energy);
  const factor = (weight: number, value: number) => (100 - weight * 10 + value * weight) / 100;
  return Math.round(
    number(player.csr) *
      factor(weights.energy, energy) *
      factor(weights.experience, number(player.experience)) *
      factor(weights.form, number(player.form)),
  );
};

/** Shirts 1–15 filled with the best players of each position; `depth` 1 gives the second XV. */
const selection = (name: string, squad: ScoutPlayer[], score: (p: ApiPlayer) => number, depth = 0): Sheet => {
  const ranked = new Map<string, ScoutPlayer[]>();
  for (const entry of [...squad].sort((a, b) => score(b.player) - score(a.player))) {
    ranked.set(entry.position, [...(ranked.get(entry.position) ?? []), entry]);
  }
  const shirtsPer = (position: string) => Object.values(POSITIONS).filter((p) => p === position).length;
  const used = new Map<string, number>();

  return {
    name,
    headers: ['No', 'Position', 'Player', 'CSR', 'Score', 'Height', 'Weight', 'Aggression', 'Discipline', 'Experience', 'Form', 'Energy'],
    rows: Object.entries(POSITIONS).map(([shirt, position]) => {
      const nth = used.get(position) ?? 0;
      used.set(position, nth + 1);
      const entry = ranked.get(position)?.[depth * shirtsPer(position) + nth];
      if (!entry) return [Number(shirt), position, '—'];
      const p = entry.player;
      return [
        Number(shirt), position, p.name, number(p.csr), score(p), number(p.height), number(p.weight),
        number(p.aggression), number(p.discipline), number(p.experience), number(p.form), number(p.energy),
      ];
    }),
  };
};

export interface ScoutData {
  teamName: string;
  fixtures: Fixture[];
  players: ApiPlayer[];
  teamNames: Record<string, string>;
  statistics: Record<string, FixtureStatistics | null>;
}

export const scoutSheets = (data: ScoutData, weights: Weights): Sheet[] => {
  const { fixtures, players, teamNames, statistics } = data;
  const squad = players.map((player) => summarise(player, fixtures));
  const name = (id: string | number) => teamNames[String(id)] ?? `Team ${id}`;
  const squadById = new Map(players.map((p) => [p.id, p]));

  // One entry per squad player per match, from whichever side they played on.
  const played = fixtures.flatMap((fixture) =>
    SIDES.flatMap((side) =>
      playerStatRows(statistics[String(fixture.id)] ?? null, side)
        .filter((row) => squadById.has(row.id))
        .map((row) => ({ fixture: String(fixture.id), id: row.id, stats: row.stats })),
    ),
  );
  const columns = [...new Set(played.flatMap((row) => Object.keys(row.stats).filter((key) => key !== 'id')))];
  const averages = players.flatMap((player): Cell[][] => {
    const matches = played.filter((row) => row.id === player.id);
    if (matches.length === 0) return [];
    const average = (key: string) => matches.reduce((sum, row) => sum + number(row.stats[key]), 0) / matches.length;
    return [[player.name, matches.length, ...columns.map((key) => Math.round(average(key) * 100) / 100)]];
  });

  return [
    {
      name: 'History',
      headers: ['Fixture', 'Date', 'Competition', 'Home', 'Home intensity', 'Score', 'Guest score', 'Guest', 'Guest intensity'],
      rows: fixtures.map((f) => [
        Number(f.id), f.matchstart.slice(0, 10), f.competition,
        name(f.hometeamid), INTENSITY[String(f.reporterSummary?.home.intensity)] ?? '',
        number(f.reporterSummary?.home.points), number(f.reporterSummary?.guest.points),
        name(f.guestteamid), INTENSITY[String(f.reporterSummary?.guest.intensity)] ?? '',
      ]),
    },
    {
      name: 'Players',
      headers: [
        'Player', 'CSR', 'Position', 'In position', 'Starts', 'Stars', 'Best stars', 'Height', 'Weight', 'Form',
        'Energy', 'Experience', 'Aggression', 'Discipline', 'Leadership', 'Age', 'Birthday',
      ],
      rows: [...squad]
        .sort((a, b) => number(b.player.csr) - number(a.player.csr))
        .map(({ player: p, position, inPosition, starts, stars, bestStars }) => [
          p.name, number(p.csr), position, inPosition, starts, Math.round(stars * 10) / 10, bestStars,
          number(p.height), number(p.weight), number(p.form), number(p.energy), number(p.experience),
          number(p.aggression), number(p.discipline), number(p.leadership), number(p.age),
          formatBirthday(String(p.birthday ?? '')),
        ]),
    },
    selection('XV by CSR', squad, (p) => number(p.csr)),
    selection('XV by adjusted CSR', squad, (p) => adjustedCsr(p, weights)),
    selection('Second XV', squad, (p) => adjustedCsr(p, weights), 1),
    { name: 'Averages', headers: ['Player', 'Matches', ...columns], rows: averages },
    {
      name: 'Match stats',
      headers: ['Player', 'Fixture', ...columns],
      rows: played.map((row) => [squadById.get(row.id)?.name, Number(row.fixture), ...columns.map((key) => number(row.stats[key]))]),
    },
  ];
};

// Tables built from match results: the results themselves, league points and round highlights.
import type { MatchResult, ResultSide } from '../types/tools';
import type { Sheet } from './sheets';

const INTENSITY: Record<number, string> = { 1: 'WNWIM', 2: 'Normal', 3: 'LTNT' };

const TRY_BONUS = 4;
const LOSS_MARGIN = 7;

/** 4 for a win and 2 each for a draw, with the try and close-loss bonuses. */
export const leaguePoints = (side: ResultSide, other: ResultSide) => {
  if (side.points === null || other.points === null) return { points: null, tryBonus: null, lossBonus: null };
  const points = side.points > other.points ? 4 : side.points === other.points ? 2 : 0;
  return {
    points,
    tryBonus: (side.tries ?? 0) >= TRY_BONUS ? 1 : 0,
    lossBonus: side.points < other.points && other.points - side.points < LOSS_MARGIN ? 1 : 0,
  };
};

const sideCells = (side: ResultSide, other: ResultSide, teams: Record<string, string>) => {
  const { points, tryBonus, lossBonus } = leaguePoints(side, other);
  return [
    teams[side.teamid] ?? `Team ${side.teamid}`,
    side.points,
    side.tries,
    points,
    tryBonus,
    lossBonus,
    side.csr,
    side.stars,
    side.intensity ? INTENSITY[side.intensity] : '',
  ];
};

const SIDE_HEADERS = ['Team', 'Score', 'Tries', 'Points', 'Try bonus', 'Loss bonus', 'CSR', 'Stars', 'Intensity'];

export const resultsSheet = (results: MatchResult[], teams: Record<string, string>): Sheet => ({
  name: 'Results',
  headers: [
    'Fixture', 'Date', 'Season', 'Round',
    ...SIDE_HEADERS.map((h) => `Home ${h.toLowerCase()}`),
    ...SIDE_HEADERS.map((h) => `Guest ${h.toLowerCase()}`),
  ],
  rows: results.map((match) => [
    Number(match.id),
    match.matchstart.slice(0, 10),
    match.season,
    match.round,
    ...sideCells(match.home, match.guest, teams),
    ...sideCells(match.guest, match.home, teams),
  ]),
});

export const highlightsSheet = (results: MatchResult[], teams: Record<string, string>): Sheet => {
  const played = results.filter((m) => m.home.points !== null && m.guest.points !== null);
  const humans = played.filter((m) => !m.botmatch);
  const bots = played.filter((m) => m.botmatch);
  const atIntensity = (matches: MatchResult[], level: number) =>
    matches.flatMap((m) => [m.home, m.guest]).filter((s) => s.intensity === level).length;

  const name = (side: ResultSide) => teams[side.teamid] ?? `Team ${side.teamid}`;
  const line = (m: MatchResult) => `${name(m.home)} ${m.home.points} v ${m.guest.points} ${name(m.guest)}`;
  const best = (value: (m: MatchResult) => number) =>
    played.reduce<MatchResult | null>((top, m) => (!top || value(m) > value(top) ? m : top), null);
  /** How much weaker (by CSR) the winner was. */
  const upset = (m: MatchResult) => {
    const gap = (m.home.csr ?? 0) - (m.guest.csr ?? 0);
    if ((m.home.points ?? 0) > (m.guest.points ?? 0)) return -gap;
    return (m.guest.points ?? 0) > (m.home.points ?? 0) ? gap : 0;
  };

  const highest = best((m) => Math.max(m.home.points ?? 0, m.guest.points ?? 0));
  const tries = best((m) => Math.max(m.home.tries ?? 0, m.guest.tries ?? 0));
  const biggest = best(upset);

  return {
    name: 'Highlights',
    headers: ['', 'Value'],
    rows: [
      ['Matches between managers', humans.length],
      ['Teams playing WNWIM in those', atIntensity(humans, 1)],
      ['Teams playing Normal in those', atIntensity(humans, 2)],
      ['Teams playing LTNT in those', atIntensity(humans, 3)],
      ['Matches with bots', bots.length],
      ['Highest score', highest ? line(highest) : ''],
      ['Most tries', tries ? `${line(tries)} (tries ${tries.home.tries}–${tries.guest.tries})` : ''],
      ['Biggest upset by CSR', biggest && upset(biggest) > 0 ? `${line(biggest)} (CSR ${biggest.home.csr} v ${biggest.guest.csr})` : ''],
    ],
  };
};

export const resultTeamIds = (results: MatchResult[]): string[] =>
  results.flatMap((m) => [m.home.teamid, m.guest.teamid]);

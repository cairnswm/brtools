import { apiGet } from '../api/client';
import { toMatchSummary, toReporterSummary, type RawMatchSummary, type RawReporterSummary } from '../api/convert';
import type {
  ClubTeamsData,
  EventList,
  Fixture,
  FixtureData,
  FixtureStatistics,
  FixtureType,
  InternationalTeamsData,
  MatchData,
  MatchEvent,
  PlayerDetail,
  PlayersData,
  ReporterPlayer,
  ReporterSummary,
  Side,
  StatBlock,
  StatisticsData,
  TeamInfo,
} from '../types/match';

export const SIDES: Side[] = ['home', 'guest'];

export const INTERNATIONAL_PATH: Record<FixtureType, 'nat' | 'u20' | null> = {
  club: null,
  national: 'nat',
  u20: 'u20',
};

/** The API path of a fixture: /fixture/{id}, /fixture/nat/{id} or /fixture/u20/{id}. */
export const fixturePath = (type: FixtureType, id: string): string => {
  const international = INTERNATIONAL_PATH[type];
  return `/fixture/${international ? `${international}/` : ''}${encodeURIComponent(id)}`;
};

// ── Helpers for the raw API shapes ────────────────────────────────────────

const toList = <T>(value: T | T[] | undefined): T[] => {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
};

export const eventsOf = (list: EventList | undefined): MatchEvent[] =>
  !list || Array.isArray(list) ? [] : toList(list.player);

export const eventCount = (list: EventList | undefined): number =>
  eventsOf(list).reduce((sum, event) => sum + Number(event.number || 0), 0);

export const lineupOf = (reporter: ReporterSummary | undefined, side: Side): ReporterPlayer[] =>
  [...toList(reporter?.[side]?.player)].sort((a, b) => Number(a.position) - Number(b.position));

export const playerName = (players: Record<string, PlayerDetail>, id: string | undefined): string => {
  if (!id) return '';
  return players[id]?.name ?? `Player ${id}`;
};

export interface PlayerStatRow {
  number: number;
  id: string;
  stats: StatBlock;
}

/** The `home player N` / `guest player N` blocks, in shirt number order. */
export const playerStatRows = (statistics: FixtureStatistics | null, side: Side): PlayerStatRow[] => {
  const pattern = new RegExp(`^${side} player (\\d+)$`, 'i');
  return Object.entries(statistics ?? {})
    .flatMap(([key, stats]) => {
      const match = key.match(pattern);
      return match ? [{ number: Number(match[1]), id: String(stats.id ?? ''), stats }] : [];
    })
    .sort((a, b) => a.number - b.number);
};

export const statColumns = (rows: PlayerStatRow[]): string[] => [
  ...new Set(rows.flatMap((row) => Object.keys(row.stats).filter((key) => key !== 'id'))),
];

/** Territory or possession as each side's percentage of the raw values. */
export const statShare = (
  statistics: FixtureStatistics | null,
  key: 'territory' | 'possession',
): Record<Side, number> | null => {
  const home = Number(statistics?.['home team stats']?.[key] ?? 0);
  const guest = Number(statistics?.['guest team stats']?.[key] ?? 0);
  if (!(home + guest > 0)) return null;
  const share = Math.round((home / (home + guest)) * 100);
  return { home: share, guest: 100 - share };
};

// ── Loading ───────────────────────────────────────────────────────────────

const loadStatistics = async (
  base: string,
  id: string,
  memberKey: string,
): Promise<FixtureStatistics | null> => {
  const json = await apiGet<StatisticsData>(`${base}/stats?all=1`, memberKey);
  return json.data?.fixtures?.[id] ?? null;
};

const loadPlayers = async (
  ids: string[],
  memberKey: string,
): Promise<Record<string, PlayerDetail>> => {
  if (ids.length === 0) return {};
  const json = await apiGet<PlayersData>(`/player/${ids.join(',')}`, memberKey);
  if (!json.data?.players) throw new Error('No player details returned');
  return json.data.players;
};

export const loadTeams = async (
  type: FixtureType,
  fixture: Fixture,
  memberKey: string,
): Promise<Record<Side, TeamInfo>> => {
  const ids: Record<Side, string> = {
    home: String(fixture.hometeamid),
    guest: String(fixture.guestteamid),
  };
  const international = INTERNATIONAL_PATH[type];
  let find: (id: string) => TeamInfo | undefined;

  if (international) {
    const json = await apiGet<InternationalTeamsData>(`/team/${international}`, memberKey);
    const items = json.data?.items ?? [];
    find = (id) => items.find((team) => String(team.international_id) === id);
  } else {
    const json = await apiGet<ClubTeamsData>(`/team/${ids.home},${ids.guest}`, memberKey);
    const teams = Object.values(json.data?.teams ?? {});
    find = (id) => teams.find((team) => String(team.id) === id);
  }

  const home = find(ids.home);
  const guest = find(ids.guest);
  if (!home || !guest) throw new Error('Team not found');
  return { home, guest };
};

export const fixtureIn = (data: FixtureData | null | undefined, id: string): Fixture | undefined => {
  if (data?.status !== 'Ok') return undefined;
  const fixtures = data.fixtures;
  return Array.isArray(fixtures) ? fixtures[0] : fixtures?.[id] ?? Object.values(fixtures ?? {})[0];
};

/** Every player mentioned by the lineups or the match summary. */
const playerIds = (fixture: Fixture): string[] => {
  const { matchSummary, reporterSummary } = fixture;
  const ids = SIDES.flatMap((side) => {
    const team = matchSummary?.[side];
    const events = team
      ? [team.tries, team.conversions, team.penalties, team.dropgoals, team.injuries, team.subs].flatMap(eventsOf)
      : [];
    return [
      ...lineupOf(reporterSummary, side).map((player) => player.id),
      ...events.flatMap((event) => [event.id, event.replacedby]),
      reporterSummary?.[side]?.player_to_watch,
    ];
  });
  ids.push(reporterSummary?.motm);
  return [...new Set(ids.filter((id): id is string => Number(id) > 0))];
};

/**
 * Loads everything known about a fixture. Throws if the fixture itself cannot
 * be found; other parts that fail are listed in `warnings`.
 */
export const loadMatchData = async (
  type: FixtureType,
  id: string,
  memberKey: string,
): Promise<MatchData> => {
  const base = fixturePath(type, id);
  const warnings: string[] = [];
  const optional = async <T>(label: string, load: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await load;
    } catch {
      warnings.push(`Could not load ${label}.`);
      return fallback;
    }
  };

  const [fixtureJson, matchJson, reporterJson] = await Promise.all([
    apiGet<FixtureData>(base, memberKey),
    optional('the match summary', apiGet<RawMatchSummary>(`${base}/match`, memberKey), {}),
    optional("the reporter's summary", apiGet<RawReporterSummary>(`${base}/reporter`, memberKey), {}),
  ]);

  const found = fixtureIn(fixtureJson.data, id);
  if (!found) {
    throw new Error('Match not found. Please check the ID and type.');
  }

  const reporterSummary = toReporterSummary(reporterJson.data);
  const fixture: Fixture = {
    ...found,
    matchSummary: toMatchSummary(matchJson.data, reporterSummary),
    reporterSummary,
  };

  const unnamed: Record<Side, TeamInfo> = {
    home: { name: `Team ${fixture.hometeamid}` },
    guest: { name: `Team ${fixture.guestteamid}` },
  };

  const [statistics, players, teams] = await Promise.all([
    optional('the match statistics', loadStatistics(base, id, memberKey), null),
    optional('player details', loadPlayers(playerIds(fixture), memberKey), {}),
    optional('team names', loadTeams(type, fixture, memberKey), unnamed),
  ]);

  return { id, type, fixture, teams, statistics, players, warnings };
};

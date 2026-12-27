import { apiErrorMessage, apiGet } from '../api/client';
import { convertFixture, toReporterSummary, type RawReporterSummary } from '../api/convert';
import { INTERNATIONAL_PATH, SIDES, fixtureIn, fixturePath, lineupOf, loadTeams } from './matchData';
import type {
  Fixture,
  FixtureData,
  FixtureType,
  PlayersData,
  ReporterSummary,
  Side,
  TeamInfo,
} from '../types/match';
import type {
  Lineup,
  LineupData,
  Pick,
  PrematchData,
  PrematchPlayer,
  PrematchTeam,
  RawLineup,
  TeamFixturesData,
} from '../types/prematch';

export const FIXTURES_USED = 5;
export const SQUAD_SIZE = 23;
const STARTERS = 15;
const PLAYERS_PER_REQUEST = 50;

const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

// ── Lineups ───────────────────────────────────────────────────────────────

const parseLineup = (raw: RawLineup): Lineup => {
  const slots: Record<number, string> = {};
  for (const number of range(1, SQUAD_SIZE)) {
    const id = String(raw[number <= STARTERS ? `p${number}` : `b${number - STARTERS}`] ?? '');
    if (Number(id) > 0) slots[number] = id;
  }
  return { slots, captain: String(raw.captain ?? ''), kicker: String(raw.kicker ?? '') };
};

/** null when the game has no lineup to show for this team. */
const loadLineup = async (
  type: FixtureType,
  fixtureId: string,
  teamId: string,
  memberKey: string,
): Promise<Lineup | null> => {
  const json = await apiGet<LineupData>(`${fixturePath(type, fixtureId)}/lineup/${teamId}`, memberKey);
  if (json.error) throw new Error(apiErrorMessage(json));
  const raw = json.data?.lineups?.[0];
  if (!raw) return null;
  const lineup = parseLineup(raw);
  return Object.keys(lineup.slots).length ? lineup : null;
};

/** Who played where, according to the reporter. Has no captain or kicker. */
const reportedLineup = (reporter: ReporterSummary | undefined, side: Side): Lineup | null => {
  const slots: Record<number, string> = {};
  lineupOf(reporter, side).forEach((player) => {
    slots[Number(player.position)] = player.id;
  });
  return Object.keys(slots).length ? { slots, captain: '', kicker: '' } : null;
};

// ── Prediction ────────────────────────────────────────────────────────────

const mostCommon = (ids: string[], allowed: Set<string>): string => {
  const counts = new Map<string, number>();
  ids.filter((id) => allowed.has(id)).forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  // Ties keep the first seen, which is the most recent.
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
};

/**
 * For each shirt number, picks who wore it most often in the past lineups
 * (newest first), a tie going to whoever wore it more recently. Nobody is picked
 * twice: the clearest choices are filled first, starters before bench.
 */
export const predictLineup = (
  history: Lineup[],
  unavailable: Set<string>,
): { lineup: Lineup; picks: Record<number, Pick> } => {
  // Per player: times named, and for each shirt number the times worn and how recently.
  const records = new Map<string, { named: number; slots: Map<number, { times: number; latest: number }> }>();
  history.forEach((past, age) => {
    Object.entries(past.slots).forEach(([number, id]) => {
      if (unavailable.has(id)) return;
      const record = records.get(id) ?? { named: 0, slots: new Map<number, { times: number; latest: number }>() };
      const worn = record.slots.get(Number(number)) ?? { times: 0, latest: age };
      record.slots.set(Number(number), { times: worn.times + 1, latest: worn.latest });
      record.named += 1;
      records.set(id, record);
    });
  });

  const slots: Record<number, string> = {};
  const used = new Set<string>();
  const assign = (slot: number, id: string) => {
    if (slots[slot] || used.has(id)) return;
    slots[slot] = id;
    used.add(id);
  };

  for (const group of [range(1, STARTERS), range(STARTERS + 1, SQUAD_SIZE)]) {
    [...records]
      .flatMap(([id, record]) =>
        group.flatMap((slot) => {
          const worn = record.slots.get(slot);
          return worn ? [{ id, slot, ...worn, named: record.named }] : [];
        }),
      )
      .sort((a, b) => b.times - a.times || a.latest - b.latest || b.named - a.named)
      .forEach(({ slot, id }) => assign(slot, id));
    // Positions whose usual players are all taken or unavailable.
    const spare = [...records].sort((a, b) => b[1].named - a[1].named);
    group.forEach((slot) => {
      const next = spare.find(([id]) => !used.has(id));
      if (next) assign(slot, next[0]);
    });
  }

  const picks: Record<number, Pick> = {};
  Object.entries(slots).forEach(([slot, id]) => {
    picks[Number(slot)] = {
      inSlot: history.filter((past) => past.slots[Number(slot)] === id).length,
      named: history.filter((past) => Object.values(past.slots).includes(id)).length,
    };
  });

  return {
    lineup: {
      slots,
      captain: mostCommon(history.map((past) => past.captain), used),
      kicker: mostCommon(history.map((past) => past.kicker), used),
    },
    picks,
  };
};

/** The team's last few played fixtures before the target one, newest first. */
const recentFixtures = async (
  type: FixtureType,
  teamId: string,
  target: Fixture,
  memberKey: string,
): Promise<Fixture[]> => {
  const international = INTERNATIONAL_PATH[type];
  const path = international ? `/team/${international}/${teamId}` : `/team/${teamId}`;
  const json = await apiGet<TeamFixturesData>(`${path}/fixtures`, memberKey);
  if (!json.data?.fixtures) throw new Error('No fixtures returned');

  const before = Math.min(Date.now(), new Date(target.matchstart).getTime());
  return json.data.fixtures
    .map(convertFixture)
    .filter(
      (fixture) =>
        String(fixture.id) !== String(target.id) &&
        new Date(fixture.matchstart).getTime() < before &&
        Boolean(fixture.matchSummary || fixture.reporterSummary),
    )
    .sort((a, b) => new Date(b.matchstart).getTime() - new Date(a.matchstart).getTime())
    .slice(0, FIXTURES_USED);
};

// ── Players ───────────────────────────────────────────────────────────────

const loadPlayers = async (ids: string[], memberKey: string): Promise<Record<string, PrematchPlayer>> => {
  const batches = range(0, Math.ceil(ids.length / PLAYERS_PER_REQUEST) - 1).map((batch) =>
    ids.slice(batch * PLAYERS_PER_REQUEST, (batch + 1) * PLAYERS_PER_REQUEST),
  );
  const results = await Promise.all(
    (ids.length ? batches : []).map(async (batch) => {
      const json = await apiGet<PlayersData>(`/player/${batch.join(',')}`, memberKey);
      if (!json.data?.players) throw new Error('No player details returned');
      return json.data.players as Record<string, PrematchPlayer>;
    }),
  );
  return Object.assign({}, ...results);
};

/** Why a player cannot be expected to play, or null if they can. */
const unavailableReason = (
  type: FixtureType,
  teamId: string,
  player: PrematchPlayer | undefined,
  matchStart: number,
): string | null => {
  if (!player) return null;
  // National and under 20 players report their club as their team.
  if (type === 'club' && player.teamid && String(player.teamid) !== teamId) return 'No longer at the club';
  // "No injury" is sent as an impossible date, which does not parse.
  const fitAgain = new Date(player.injured ?? '').getTime();
  if (fitAgain > matchStart) return `Injured until ${new Date(fitAgain).toLocaleDateString()}`;
  return null;
};

// ── Loading ───────────────────────────────────────────────────────────────

/**
 * Builds a pre-match report from what was played, else from the submitted
 * lineups, else from a prediction based on recent matches. Both teams' lineups
 * are confirmed at the same time, so one is never confirmed and the other
 * predicted.
 */
export const loadPrematch = async (
  type: FixtureType,
  id: string,
  memberKey: string,
): Promise<PrematchData> => {
  const warnings: string[] = [];
  const optional = async <T>(label: string, load: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await load;
    } catch {
      warnings.push(`Could not load ${label}.`);
      return fallback;
    }
  };

  const json = await apiGet<FixtureData>(fixturePath(type, id), memberKey);
  const fixture = fixtureIn(json.data, id);
  if (!fixture) {
    throw new Error('Match not found. Please check the ID and type.');
  }

  const teamIds: Record<Side, string> = {
    home: String(fixture.hometeamid),
    guest: String(fixture.guestteamid),
  };
  const unnamed: Record<Side, TeamInfo> = {
    home: { name: `Team ${teamIds.home}` },
    guest: { name: `Team ${teamIds.guest}` },
  };
  const [info, reporterJson] = await Promise.all([
    optional('team names', loadTeams(type, fixture, memberKey), unnamed),
    optional('the match result', apiGet<RawReporterSummary>(`${fixturePath(type, id)}/reporter`, memberKey), {}),
  ]);
  // A reporter's summary only exists once the match has been played.
  const reporter = toReporterSummary(reporterJson.data);

  // A lineup that cannot be read is treated as not there: the next source is used.
  const [homeSubmitted, guestSubmitted] = await Promise.all(
    SIDES.map((side) => loadLineup(type, id, teamIds[side], memberKey).catch(() => null)),
  );
  // Before the lineups are confirmed the game still shows a manager their own
  // team's selection, so a lineup for only one side does not count.
  const confirmed = Boolean(homeSubmitted && guestSubmitted);

  const sources = await Promise.all(
    SIDES.map(async (side) => {
      const teamId = teamIds[side];
      const { name } = info[side];
      const submitted = side === 'home' ? homeSubmitted : guestSubmitted;
      const played = reportedLineup(reporter, side);
      if (reporter && (submitted ?? played)) {
        return { source: 'actual' as const, history: [(submitted ?? played) as Lineup], basis: [] };
      }
      if (confirmed) return { source: 'confirmed' as const, history: [submitted as Lineup], basis: [] };

      const recent = await optional(
        `recent fixtures for ${name}`,
        recentFixtures(type, teamId, fixture, memberKey),
        [],
      );
      const loaded = await Promise.all(
        recent.map(async (past) => {
          const lineup = await loadLineup(type, String(past.id), teamId, memberKey).catch(() => null);
          const pastSide: Side = String(past.hometeamid) === teamId ? 'home' : 'guest';
          return { past, lineup: lineup ?? reportedLineup(past.reporterSummary, pastSide) };
        }),
      );
      const found = loaded.flatMap(({ past, lineup }) => (lineup ? [{ past, lineup }] : []));
      return {
        source: found.length ? ('predicted' as const) : ('none' as const),
        history: found.map(({ lineup }) => lineup),
        basis: found.map(({ past }) => past),
      };
    }),
  );

  const ids = [...new Set(sources.flatMap(({ history }) => history.flatMap((past) => Object.values(past.slots))))];
  const players = await optional('player details', loadPlayers(ids, memberKey), {});
  const matchStart = new Date(fixture.matchstart).getTime();

  const buildTeam = (side: Side, index: number): PrematchTeam => {
    const { source, history, basis } = sources[index];
    const team = { id: teamIds[side], info: info[side], source, basis, picks: {}, excluded: [] };
    if (source !== 'predicted') return { ...team, lineup: history[0] ?? null };

    const excluded = [...new Set(history.flatMap((past) => Object.values(past.slots)))].flatMap((playerId) => {
      const reason = unavailableReason(type, teamIds[side], players[playerId], matchStart);
      return reason ? [{ id: playerId, reason }] : [];
    });
    return { ...team, ...predictLineup(history, new Set(excluded.map((out) => out.id))), excluded };
  };

  return {
    id,
    type,
    fixture,
    teams: { home: buildTeam('home', 0), guest: buildTeam('guest', 1) },
    players,
    // The same failure can repeat across several requests.
    warnings: [...new Set(warnings)],
  };
};

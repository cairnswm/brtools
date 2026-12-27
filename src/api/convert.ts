// Blackout Rugby's JSON summaries, turned into the shapes the screens and exports use.
import type { EventList, MatchEvent, MatchSummary, MatchSummaryTeam, ReporterPlayer, ReporterSummary, ReporterTeam } from '../types/match';

type Value = string | number;

interface RawScoring {
  id: Value;
  num: Value;
}

/** An injury or a substitution. */
interface RawChange {
  playerid: Value;
  replacedby?: Value;
  minute?: Value;
  'days injured'?: Value;
}

type RawEvents<T> = [] | { player?: T[] };

interface RawMatchTeam {
  tries: RawEvents<RawScoring>;
  conversions: RawEvents<RawScoring>;
  dropgoals: RawEvents<RawScoring>;
  penalties: RawEvents<RawScoring>;
  injuries: RawChange[];
  subs: RawChange[];
}

export interface RawMatchSummary {
  home?: RawMatchTeam;
  guest?: RawMatchTeam;
  attendance?: MatchSummary['attendance'];
  weather?: MatchSummary['weather'];
}

interface RawReporterPlayer {
  playerid: Value;
  position: Value;
  rating?: Value;
  potential?: Value;
  performance?: Value;
}

interface RawReporterTeam {
  players?: Record<string, RawReporterPlayer>;
  [key: string]: Value | Record<string, RawReporterPlayer> | undefined;
}

export interface RawReporterSummary {
  home?: RawReporterTeam;
  guest?: RawReporterTeam;
  motm?: Value;
}

const text = (value: unknown): string => (value === undefined || value === null ? '' : String(value));

const toReporterTeam = (raw: RawReporterTeam): ReporterTeam => {
  const team: ReporterTeam = {};
  Object.entries(raw).forEach(([key, value]) => {
    if (key === 'players') return;
    // "player to watch" and "scrum weight" have spaces in Blackout Rugby's JSON.
    team[key.replace(/ /g, '_')] = text(value);
  });
  team.player = Object.values(raw.players ?? {}).map(
    (player): ReporterPlayer => ({
      id: text(player.playerid),
      position: text(player.position),
      rating: text(player.rating),
      potential: text(player.potential),
      performance: text(player.performance),
    }),
  );
  return team;
};

export const toReporterSummary = (raw: RawReporterSummary | null | undefined): ReporterSummary | undefined =>
  raw?.home && raw.guest
    ? { motm: text(raw.motm), home: toReporterTeam(raw.home), guest: toReporterTeam(raw.guest) }
    : undefined;

const eventList = (events: MatchEvent[]): EventList => (events.length ? { player: events } : []);

const scoring = (raw: RawEvents<RawScoring> | undefined): EventList =>
  eventList((Array.isArray(raw) ? [] : raw?.player ?? []).map((e) => ({ id: text(e.id), number: text(e.num) })));

const changes = (raw: RawChange[] | undefined): EventList =>
  eventList(
    (raw ?? []).map((e) => ({
      id: text(e.playerid),
      replacedby: text(e.replacedby),
      minutesplayed: text(e.minute),
      ...(e['days injured'] === undefined ? {} : { daysinjured: text(e['days injured']) }),
    })),
  );

/**
 * The match summary carries neither score nor intensity, so those come from the
 * reporter's summary of the same match.
 */
export const toMatchSummary = (
  raw: RawMatchSummary | null | undefined,
  reporter: ReporterSummary | undefined,
): MatchSummary | undefined => {
  if (!raw?.home || !raw.guest) return undefined;
  const side = (team: RawMatchTeam, report: ReporterTeam | undefined): MatchSummaryTeam => ({
    points: text(report?.points),
    intensity: text(report?.intensity),
    tries: scoring(team.tries),
    conversions: scoring(team.conversions),
    dropgoals: scoring(team.dropgoals),
    penalties: scoring(team.penalties),
    injuries: changes(team.injuries),
    subs: changes(team.subs),
  });
  return {
    home: side(raw.home, reporter?.home),
    guest: side(raw.guest, reporter?.guest),
    attendance: raw.attendance,
    weather: raw.weather,
  };
};

/** A fixture from `/team/.../fixtures`, with its raw summaries converted. */
export const convertFixture = <T extends { matchSummary?: unknown; reporterSummary?: unknown }>(fixture: T) => {
  const reporterSummary = toReporterSummary(fixture.reporterSummary as RawReporterSummary | null);
  const matchSummary = toMatchSummary(fixture.matchSummary as RawMatchSummary | null, reporterSummary);
  return { ...fixture, matchSummary, reporterSummary };
};

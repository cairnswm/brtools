// Shapes of the BR API responses used by the Match Export page.
// The API returns most numbers as strings, and empty lists as [].

export type FixtureType = 'club' | 'u20' | 'national';

export type Side = 'home' | 'guest';

export interface MatchEvent {
  id: string;
  number?: string;
  replacedby?: string;
  minutesplayed?: string;
  daysinjured?: string;
}

/** `[]` when nothing happened, otherwise one event or a list of events. */
export type EventList = [] | { player?: MatchEvent | MatchEvent[] };

export interface MatchSummaryTeam {
  points: string;
  tries: EventList;
  conversions: EventList;
  dropgoals: EventList;
  penalties: EventList;
  injuries: EventList;
  subs: EventList;
  intensity: string;
}

export interface MatchSummary {
  home: MatchSummaryTeam;
  guest: MatchSummaryTeam;
  attendance?: {
    standing: string;
    uncovered: string;
    covered: string;
    members: string;
    corporate: string;
  };
  weather?: {
    id: string;
    night: string;
  };
}

export interface ReporterPlayer {
  id: string;
  position: string;
  rating?: string;
  potential?: string;
  performance?: string;
}

export interface ReporterTeam {
  teamid?: string;
  player?: ReporterPlayer | ReporterPlayer[];
  player_to_watch?: string;
  /** Ranks, CSR, form, energy, unit and tactic ratings. */
  [key: string]: string | ReporterPlayer | ReporterPlayer[] | undefined;
}

export interface ReporterSummary {
  motm?: string;
  home: ReporterTeam;
  guest: ReporterTeam;
}

export interface Fixture {
  id: string | number;
  /** Not returned for national and under 20 fixtures. */
  season?: string | number;
  round?: string | number;
  competition: string;
  friendlycompetitionshort?: string;
  matchstart: string;
  hometeamid: string | number;
  guestteamid: string | number;
  venue?: string;
  matchSummary?: MatchSummary;
  reporterSummary?: ReporterSummary;
}

/** A team or player block from the statistics endpoint, e.g. `metres gained`. */
export type StatBlock = Record<string, string>;

/** Keys such as `home team stats`, `guest team halftime stats`, `home player 1`. */
export type FixtureStatistics = Record<string, StatBlock>;

export interface PlayerDetail {
  id: string;
  name?: string;
  age?: string;
  csr?: string;
  height?: string;
  weight?: string;
  experience?: number | string;
  aggression?: number | string;
  discipline?: number | string;
}

export interface TeamInfo {
  name: string;
  country_iso?: string;
  stadium?: string;
}

export interface MatchData {
  id: string;
  type: FixtureType;
  fixture: Fixture;
  teams: Record<Side, TeamInfo>;
  statistics: FixtureStatistics | null;
  players: Record<string, PlayerDetail>;
  /** Parts that could not be loaded. */
  warnings: string[];
}

export interface FixtureApiResponse {
  message?: string;
  data?: {
    status?: string;
    message?: string;
    fixtures?: Record<string, Fixture> | Fixture[];
  } | null;
}

export interface MatchApiResponse {
  data?: MatchSummary | null;
}

export interface ReporterApiResponse {
  data?: ReporterSummary | null;
}

export interface StatisticsApiResponse {
  data?: {
    status?: string;
    fixtures?: Record<string, FixtureStatistics>;
  } | null;
}

export interface PlayersApiResponse {
  data?: {
    status?: string;
    players?: Record<string, PlayerDetail>;
  } | null;
}

export interface ClubTeamsApiResponse {
  data?: {
    status?: string;
    teams?: Record<string, TeamInfo & { id: string }>;
  } | null;
}

export interface InternationalTeamsApiResponse {
  data?: {
    status?: string;
    items?: (TeamInfo & { international_id: number | string })[];
  } | null;
}

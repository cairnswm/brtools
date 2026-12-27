import type { FixtureType, Fixture, PlayerDetail, Side, TeamInfo } from './match';

/**
 * `actual`: the match has been played. `confirmed`: submitted, not yet played.
 * `predicted`: guessed from recent matches. `none`: nothing to go on.
 */
export type LineupSource = 'actual' | 'confirmed' | 'predicted' | 'none';

/** `p1`–`p15`, `b1`–`b8`, `captain` and `kicker`. IDs arrive as numbers or strings. */
export type RawLineup = Record<string, string | number | undefined>;

export interface LineupApiResponse {
  data?: {
    status?: string;
    lineups?: RawLineup[];
  } | null;
}

export interface TeamFixturesApiResponse {
  data?: {
    status?: string;
    fixtures?: Record<string, Fixture> | Fixture[];
  } | null;
}

export interface Lineup {
  /** Player ID by shirt number (1–23). */
  slots: Record<number, string>;
  captain: string;
  kicker: string;
}

export interface PrematchPlayer extends PlayerDetail {
  teamid?: string;
  form?: number | string;
  energy?: number | string;
  injured?: string;
}

/** How a predicted player was chosen. */
export interface Pick {
  /** Times in this shirt number across the fixtures used. */
  inSlot: number;
  /** Times named anywhere in the 23. */
  named: number;
}

export interface PrematchTeam {
  id: string;
  info: TeamInfo;
  source: LineupSource;
  /** null when `source` is `none`. */
  lineup: Lineup | null;
  /** Predicted only: the fixtures the prediction is based on, newest first. */
  basis: Fixture[];
  /** Predicted only, by shirt number. */
  picks: Record<number, Pick>;
  /** Predicted only: regulars left out, with the reason. */
  excluded: { id: string; reason: string }[];
}

export interface PrematchData {
  id: string;
  type: FixtureType;
  fixture: Fixture;
  teams: Record<Side, PrematchTeam>;
  players: Record<string, PrematchPlayer>;
  warnings: string[];
}

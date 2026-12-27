// API shapes used by the team, lookup, competition and ranking tools.

export type SideType = '' | 'nat' | 'u20';

/** Team details as returned by `/team/{ids}`. */
export interface ApiTeam {
  id: string;
  name: string;
  country_iso?: string;
  stadium?: string;
  nickname_1?: string;
  nickname_2?: string;
  nickname_3?: string;
  regional_rank?: string;
  national_rank?: string;
  world_rank?: string;
  average_top15_csr?: string;
}

/** A senior or youth player. Skills are numbers, most other values strings. */
export type ApiPlayer = { id: string; name: string } & Record<string, string | number | null | unknown[]>;

export interface ResultSide {
  teamid: string;
  points: number | null;
  tries: number | null;
  stars: number | null;
  csr: number | null;
  intensity: number | null;
  players?: { id: string; position: number; rating: number }[];
}

export interface MatchResult {
  id: string;
  season: string;
  round: string;
  competition: string;
  botmatch: boolean;
  matchstart: string;
  home: ResultSide;
  guest: ResultSide;
}

export interface Standing {
  group: string;
  tier: string;
  standing: string;
  teamid: string;
  played: string;
  w: string;
  l: string;
  d: string;
  for: string;
  against: string;
  b1: string;
  b2: string;
  points: string | number;
}

export interface FinanceTransaction {
  id: string;
  type: string;
  category: string;
  detail: string;
  amount: number;
  balance: number;
}

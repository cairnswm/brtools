// The score by score timeline of a match, from its commentary.
import { apiGet } from '../api/client';
import { fixturePath, playerName, SIDES } from './matchData';
import type { RawMatchSummary } from '../api/convert';
import type { MatchData, Side } from '../types/match';
import type { Sheet } from './sheets';

interface CommentaryEvent {
  gametime: string | number;
  homescore: number | string;
  guestscore: number | string;
  commentary: string;
}

type ScoringKind = 'tries' | 'conversions' | 'penalties' | 'dropgoals';

interface RawScorer {
  id: string | number;
  minutes?: (string | number)[];
}

export interface Score {
  seconds: number;
  side: Side;
  points: number;
  kind: string;
  player: string;
  home: number;
  guest: number;
}

const gameClock = (seconds: number): string =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const kindOf = (points: number, commentary: string): [string, ScoringKind | null] => {
  if (points === 5) return ['Try', 'tries'];
  if (points === 2) return ['Conversion', 'conversions'];
  if (points === 3) return / drop/i.test(commentary) ? ['Drop goal', 'dropgoals'] : ['Penalty', 'penalties'];
  return ['Score', null];
};

/** Who the match summary says scored this kind of points around that minute. */
const scorerAt = (summary: RawMatchSummary | null, side: Side, kind: ScoringKind, seconds: number): string => {
  const events = summary?.[side]?.[kind];
  const scorers = (Array.isArray(events) ? [] : events?.player ?? []) as RawScorer[];
  const minute = seconds / 60;
  const near = scorers
    .flatMap((s) => (s.minutes ?? []).map((m) => ({ id: String(s.id), gap: Math.abs(Number(m) - minute) })))
    .sort((a, b) => a.gap - b.gap)[0];
  return near && near.gap <= 1.5 ? near.id : '';
};

export const loadTimeline = async (match: MatchData, memberKey: string): Promise<Score[]> => {
  const path = fixturePath(match.type, match.id);
  const [commentary, summary] = await Promise.all([
    apiGet<{ events?: Record<string, CommentaryEvent> }>(`${path}/commentary`, memberKey),
    apiGet<RawMatchSummary>(`${path}/match`, memberKey),
  ]);
  const events = Object.values(commentary.data?.events ?? {});
  if (events.length === 0) throw new Error('There is no commentary for this match');

  const scores: Score[] = [];
  const running: Record<Side, number> = { home: 0, guest: 0 };
  for (const event of events) {
    const now: Record<Side, number> = { home: Number(event.homescore), guest: Number(event.guestscore) };
    for (const side of SIDES) {
      const points = now[side] - running[side];
      if (points <= 0) continue;
      const seconds = Number(event.gametime);
      const [kind, list] = kindOf(points, event.commentary);
      const id = event.commentary.match(/\[player id=(\d+)/)?.[1] ?? (list ? scorerAt(summary.data ?? null, side, list, seconds) : '');
      running[side] = now[side];
      scores.push({ seconds, side, points, kind, player: playerName(match.players, id), home: now.home, guest: now.guest });
    }
  }
  return scores;
};

export const timelineSheet = (scores: Score[], teams: MatchData['teams']): Sheet => ({
  name: 'Timeline',
  headers: ['Time', `${teams.home.name} scorer`, `${teams.home.name} score type`, 'Home', 'Guest', `${teams.guest.name} score type`, `${teams.guest.name} scorer`],
  rows: scores.map((s) => [
    gameClock(s.seconds),
    s.side === 'home' ? s.player : '',
    s.side === 'home' ? s.kind : '',
    s.home,
    s.guest,
    s.side === 'guest' ? s.kind : '',
    s.side === 'guest' ? s.player : '',
  ]),
});

import { WORLD_CUP_GROUPS } from './worldCup';
import type { MatchResult, Standing } from '../types/tools';
import type { Sheet } from './sheets';

type Names = Record<string, string>;

/** A group as the game names it, e.g. EE1. */
export const levelOf = (standing: Standing): string => `${standing.group}${standing.tier}`;

const nation = (names: Names, id: string) => names[id] ?? `Team ${id}`;

export const standingsSheet = (standings: Standing[], names: Names): Sheet => ({
  name: 'Standings',
  headers: ['Group', 'Pos', 'Nation', 'Played', 'Won', 'Lost', 'Drawn', 'For', 'Against', 'Diff', 'Try bonus', 'Loss bonus', 'Points'],
  rows: [...standings]
    .sort((a, b) => levelOf(a).localeCompare(levelOf(b)) || Number(a.standing) - Number(b.standing))
    .map((s) => [
      levelOf(s), Number(s.standing), nation(names, s.teamid), Number(s.played), Number(s.w), Number(s.l), Number(s.d),
      Number(s.for), Number(s.against), Number(s.for) - Number(s.against), Number(s.b1), Number(s.b2), Number(s.points),
    ]),
});

export const worldCupSheet = (standings: Standing[], names: Names): Sheet => {
  const bySlot = Object.fromEntries(standings.map((s) => [`${levelOf(s)}.${s.standing}`, s.teamid]));
  return {
    name: 'World Cup groups',
    headers: ['Group', 'Standing', 'Nation'],
    rows: WORLD_CUP_GROUPS.flatMap(([group, slots]) =>
      slots.map((slot) => [group, slot, bySlot[slot] ? nation(names, bySlot[slot]) : 'Not decided']),
    ),
  };
};

export interface Star {
  position: number;
  id: string;
  rating: number;
  teamid: string;
}

/** The highest rated starter in each shirt number across the matches. */
export const topFifteen = (results: MatchResult[]): Star[] => {
  const best = new Map<number, Star>();
  for (const match of results) {
    for (const side of [match.home, match.guest]) {
      for (const { id, position, rating } of side.players ?? []) {
        if (position >= 1 && position <= 15 && rating > (best.get(position)?.rating ?? 0)) {
          best.set(position, { position, id, rating, teamid: side.teamid });
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => a.position - b.position);
};

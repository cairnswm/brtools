// The body of a friendly competition fixture request (Blackout Rugby's r=fcw).

export type Day = 'Monday' | 'Thursday';
export type Intensity = 'wnwim' | 'normal' | 'ltnt' | 'any';

export interface NewFixture {
  home: string;
  guest: string;
  type: Day;
  season: string;
  round: string;
  intensity: Intensity;
  /** 1 for a final; left out otherwise. */
  f?: 1;
}

export interface Pairing {
  home: string;
  guest: string;
}

/**
 * One match per line, "home away" team ids separated by spaces, tabs or a comma,
 * so two columns can be pasted from a spreadsheet.
 */
export const parsePairings = (text: string): { pairings: Pairing[]; invalid: string[] } => {
  const pairings: Pairing[] = [];
  const invalid: string[] = [];
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const ids = line.split(/[\s,;]+/);
    if (ids.length === 2 && ids.every((id) => /^\d+$/.test(id)) && ids[0] !== ids[1]) {
      pairings.push({ home: ids[0], guest: ids[1] });
    } else invalid.push(line);
  }
  return { pairings, invalid };
};

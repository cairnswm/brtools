// The CSR tracker and player statistics for a list of players.
import { formatBirthday } from './formatters';
import type { ApiPlayer } from '../types/tools';
import type { Sheet } from './sheets';

export const parseIds = (text: string): string[] => [...new Set(text.split(/[\s,;]+/).filter((id) => /^\d+$/.test(id)))];

const CAPS = ['leaguecaps', 'cupcaps', 'worldcupcaps', 'undertwentyworldcupcaps', 'nationalcaps', 'undertwentycaps'];

export const playerSheets = (
  ids: string[],
  players: Record<string, ApiPlayer>,
  teams: Record<string, string>,
  stats: Record<string, Record<string, string>>,
): Sheet[] => {
  const found = ids.flatMap((id) => (players[id] ? [players[id]] : []));
  const columns = [...new Set(Object.values(stats).flatMap((s) => Object.keys(s).filter((key) => key !== 'playerid')))];

  return [
    {
      name: 'CSR tracker',
      headers: [
        'ID', 'Name', 'Team', 'Salary', 'CSR', 'Age', 'Birthday', 'Height', 'Weight', 'Aggression', 'Discipline',
        'Leadership', 'Experience', 'Form', 'Energy', 'Capped for',
      ],
      rows: found.map((p) => [
        Number(p.id), p.name, teams[String(p.teamid)] ?? String(p.teamid ?? ''), Number(p.salary), Number(p.csr),
        Number(p.age), formatBirthday(String(p.birthday ?? '')), Number(p.height), Number(p.weight),
        Number(p.aggression), Number(p.discipline), Number(p.leadership), Number(p.experience), Number(p.form),
        Number(p.energy), String(p.capped_for ?? ''),
      ]),
    },
    {
      name: 'Career statistics',
      headers: ['ID', 'Name', 'Caps', ...columns],
      rows: found.flatMap((p) => {
        const s = stats[p.id];
        if (!s) return [];
        const caps = CAPS.reduce((sum, key) => sum + (Number(s[key]) || 0), 0);
        return [[Number(p.id), p.name, caps, ...columns.map((key) => Number(s[key]) || 0)]];
      }),
    },
  ];
};

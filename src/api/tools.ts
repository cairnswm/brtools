// Loaders shared by the tools. Each throws with a message fit to show the user.
import { apiErrorMessage, apiGet } from './client';
import type { Squad } from '../utils/teamExtract';
import type { ApiPlayer, ApiTeam, MatchResult, SideType, Standing } from '../types/tools';

export const requireData = async <T>(path: string, memberKey: string): Promise<T> => {
  const response = await apiGet<T>(path, memberKey);
  if (!response.data) throw new Error(apiErrorMessage(response) ?? 'Nothing was returned');
  return response.data;
};

const sidePath = (type: SideType): string => (type ? `/${type}` : '');

const chunks = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** Loads many records by id, a batch at a time; unknown ids are simply missing. */
const byIds = async <T>(ids: string[], load: (batch: string) => Promise<Record<string, T> | undefined>) => {
  const all: Record<string, T> = {};
  for (const batch of chunks([...new Set(ids)].filter(Boolean), 50)) {
    Object.assign(all, (await load(batch.join(','))) ?? {});
  }
  return all;
};

export const loadTeamDetails = (ids: string[], memberKey: string, type: SideType = '') =>
  byIds<ApiTeam>(ids, async (batch) =>
    (await apiGet<{ teams?: Record<string, ApiTeam> }>(`/team${sidePath(type)}/${batch}`, memberKey)).data?.teams);

export const loadPlayerDetails = (ids: string[], memberKey: string) =>
  byIds<ApiPlayer>(ids, async (batch) =>
    (await apiGet<{ players?: Record<string, ApiPlayer> }>(`/player/${batch}`, memberKey)).data?.players);

export const loadCareerStats = (ids: string[], memberKey: string) =>
  byIds<Record<string, string>>(ids, async (batch) =>
    (await apiGet<Record<string, Record<string, Record<string, string>>>>(`/player/${batch}/stats`, memberKey))
      .data?.['player statistics']);

export const loadSquad = async (teamId: string, memberKey: string, type: SideType = '', youth = false) => {
  const data = await requireData<{ players?: Record<string, ApiPlayer> }>(
    `/team${sidePath(type)}/${teamId}/${youth ? 'youth' : 'players'}`,
    memberKey,
  );
  return Object.values(data.players ?? {});
};

/** Team ids typed by a person, separated by commas, spaces or new lines. */
export const parseTeamIds = (text: string): string[] => {
  const list = [...new Set(text.split(/[\s,]+/).filter(Boolean))];
  if (list.length === 0 || list.some((id) => !/^\d+$/.test(id))) throw new Error('Enter team IDs, separated by commas');
  return list;
};

/** Each team with its players and youth, in the order asked for. National and under 20 teams have no youth. */
export const loadSquads = async (
  ids: string[], memberKey: string, type: SideType, { main, youth }: { main: boolean; youth: boolean },
): Promise<Squad[]> => {
  const teams = await loadTeamDetails(ids, memberKey, type);
  const squads: Squad[] = [];
  for (const id of ids) {
    if (!teams[id]) throw new Error(`Unknown team ID ${id}`);
    // A team with nobody in it must not stop the other teams from loading.
    const squad = (isYouth: boolean) =>
      loadSquad(id, memberKey, type, isYouth).catch((error: Error) => {
        if (/^No .*found$/i.test(error.message)) return [];
        throw error;
      });
    const [players, youthPlayers] = await Promise.all([
      main ? squad(false) : null,
      youth && !type ? squad(true) : null,
    ]);
    squads.push({ team: teams[id], players, youth: youthPlayers });
  }
  return squads;
};

export const loadResults = async (path: string, memberKey: string): Promise<MatchResult[]> =>
  (await requireData<{ results: MatchResult[] }>(path, memberKey)).results;

export const loadStandings = async (type: 'nat' | 'u20', memberKey: string, season?: string, semester?: string) => {
  const query = season && semester ? `?season=${season}&semester=${semester}` : '';
  const data = await requireData<{ standings?: Record<string, Standing> }>(
    `/international/${type}/standings${query}`,
    memberKey,
  );
  const standings = Object.values(data.standings ?? {});
  if (standings.length === 0) throw new Error('No standings for that season');
  return standings;
};

/** Nation names by international team id (1–34). */
export const loadNationNames = async (type: 'nat' | 'u20', memberKey: string): Promise<Record<string, string>> => {
  const data = await requireData<{ items: { international_id: number | string; name: string }[] }>(`/team/${type}`, memberKey);
  return Object.fromEntries(data.items.map((team) => [String(team.international_id), team.name]));
};

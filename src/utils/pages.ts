/**
 * Every page in the app, written as usage records it (ids become `:id`), so that
 * /usage can show the ones nobody visits. Add new routes here.
 */
const PAGES = [
  '/',
  '/home',
  '/settings',
  '/usage',
  '/stadium-calculator',
  '/team-export',
  '/export',
  '/prematch',
  '/market-sales',
  '/scouting',
  '/scouting/lookup',
  '/friendly-comps/results',
  '/friendly-comps/create',
  '/national/rankings',
  '/national/results',
  '/internationals',
  '/internationals/standings',
  '/internationals/world-cup',
  '/internationals/top-xv',
  '/internationals/nat/:id',
  '/internationals/nat/:id/player/:id',
  '/internationals/u20/:id',
  '/internationals/u20/:id/player/:id',
  '/team/:id',
  '/team/:id/players',
  '/team/:id/player/:id',
  '/team/:id/youth',
  '/team/:id/training',
  '/team/:id/standings',
  '/team/:id/fixtures',
  '/team/:id/finances',
  '/team/:id/scout',
];

export const PAGE_COUNT = PAGES.length;

/** The pages of the app that are not among `visited`. */
export const unusedPages = (visited: string[]): string[] => {
  const seen = new Set(visited.map((page) => page.replace(/(?<=.)\/$/, '')));
  return PAGES.filter((page) => !seen.has(page)).sort();
};

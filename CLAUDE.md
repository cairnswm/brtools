# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` (or `npm start`) — Vite dev server
- `npm run build` — production build to `dist/`
- `npm run lint` — ESLint
- No test runner is configured.

## Overview

BRTools is a React 18 + Vite + Tailwind SPA of tools for a rugby management game (Blood Rugby-style "BR"). It is a pure client app: all data comes from the CairnsGames_BlackoutRugby API (`src/config/api.js` → `API_BASE_URL`, override with `VITE_API_BASE_URL`), which proxies Blackout Rugby using the user's member/access key.

- **Base path is `/brtools/`**: set in both `vite.config.js` (`base`) and `<Router basename="/brtools">` in `src/App.jsx`. Keep them in sync.
- **Deploy**: pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and FTP-deploys `dist/`.
- Mixed JS/JSX and TS/TSX (`ExportPage.tsx`, `utils/*.ts`). `.github/copilot-instructions.md` sets conventions for new code: prefer TypeScript, define types for API request/response shapes, and always use `fetch`.

- Layout rules are in `DESIGN.md`: pages use the full screen width; the build fails on `container` or `max-w-*`.

## Architecture

State is held in React Context providers, each paired with a hook (`context/XContext.jsx` + `hooks/useX.js`; the hook throws if used outside its provider).

- `BRToolsProvider` (wraps the whole app in `App.jsx`) — owns the member key (persisted in `localStorage` as `brtools-member-key`), member data, and a shared team cache. API calls authenticate with an `x-access-key` request header.
- `TeamProvider` + `FixtureProvider` — mounted per-route around `/team/:teamId/*` (`pages/team/TeamDetails.jsx`, which hosts nested team pages: players, youth, fixtures, standings, training, office). `TeamContext` also holds player-stat averaging (top 15/top 22 by CSR) and sort options, and uses `xlsx` for Excel export.
- Feature areas each have their own provider mounted in the route: `ScoutingProvider` (`src/scouting/`), `InternationalsProvider` (`src/internationals/`, with its own components/hooks/pages). The internationals and scouting folders are self-contained feature modules; other pages live in `src/pages/`, shared UI in `src/components/`.
- API paths are `/{thing}/{id}/{detail}`, with `/{thing}/nat/{id}` and `/{thing}/u20/{id}` for internationals (`fixture`, `team`, `player`).
- API responses are `{ data }` or `{ error }`; `data` is Blackout Rugby's JSON, so `data.data.status === 'Ok'`. Match and reporter summaries are converted to the app's shapes by `api/convert.ts`; `api/client.ts` has the fetch helpers.
- The newer tools (finances, scout report, team extract, player lookup, friendly comps, national and international tables) build `Sheet` objects (`utils/sheets.ts`) in `utils/*.ts`; `components/tools/SheetTables.tsx` shows them and exports the same data to Excel. Form controls and `ToolPage` are in `components/tools/`, shared loaders in `api/tools.ts`, request state in `hooks/useTask.ts`.
- Ask for the access key only through `components/AccessKeyInput.tsx`; wrap a route in `components/RequireAccessKey.tsx` if its page is useless without a key. `BRToolsContext.keyProblem` says whether the saved key works; show the input when it does not.
- The home page tool menu is the `TOOLS` list in `components/IconMenu.jsx`; an entry with `items` is a sub menu.
- Blackout Rugby hides skills (zeros) on other managers' teams.
- `components/UsageTracker.tsx` records every page change with the API; admins see the totals at `/usage`. Add every new route to `utils/pages.ts`, which `/usage` uses to list unvisited pages.
- `components/accessElf.js` is a usage-tracking client (called from `App.jsx`); not related to game data.
- The code has pervasive `[Debug]` `console.log` calls in `App.jsx`/`main.jsx`.

## Commit messages

Follow `.github/commit-instructions.md`: no `feat:`/`bug:` prefixes.

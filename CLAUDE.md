# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` (or `npm start`) — Vite dev server
- `npm run build` — production build to `dist/`
- `npm run lint` — ESLint
- No test runner is configured.

## Overview

BRTools is a React 18 + Vite + Tailwind SPA of tools for a rugby management game (Blood Rugby-style "BR"). It is a pure client app: all data comes from a third-party REST API (`src/config/api.js` → `API_BASE_URL`) and the user's member/access key.

- **Base path is `/brtools/`**: set in both `vite.config.js` (`base`) and `<Router basename="/brtools">` in `src/App.jsx`. Keep them in sync.
- **Deploy**: pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and FTP-deploys `dist/`.
- Mixed JS/JSX and TS/TSX (`ExportPage.tsx`, `utils/*.ts`). `.github/copilot-instructions.md` sets conventions for new code: prefer TypeScript, define types for API request/response shapes, and always use `fetch`.

## Architecture

State is held in React Context providers, each paired with a hook (`context/XContext.jsx` + `hooks/useX.js`; the hook throws if used outside its provider).

- `BRToolsProvider` (wraps the whole app in `App.jsx`) — owns the member key (persisted in `localStorage` as `brtools-member-key`), member data, and a shared team cache. API calls authenticate with an `accesskey` request header.
- `TeamProvider` + `FixtureProvider` — mounted per-route around `/team/:teamId/*` (`pages/team/TeamDetails.jsx`, which hosts nested team pages: players, youth, fixtures, standings, training, office). `TeamContext` also holds player-stat averaging (top 15/top 22 by CSR) and sort options, and uses `xlsx` for Excel export.
- Feature areas each have their own provider mounted in the route: `ImportProvider` (`/import`), `ScoutingProvider` (`src/scouting/`), `InternationalsProvider` (`src/internationals/`, with its own components/hooks/pages). The internationals and scouting folders are self-contained feature modules; other pages live in `src/pages/`, shared UI in `src/components/`.
- API responses wrap payloads as `data.data` with `data.data.status === 'Ok'`.
- `components/accessElf.js` is a usage-tracking client (called from `App.jsx`); not related to game data.
- The code has pervasive `[Debug]` `console.log` calls in `App.jsx`/`main.jsx`.

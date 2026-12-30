import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { BRToolsProvider } from './context/BRToolsContext';
import { TeamProvider } from './context/TeamContext';
import { FixtureProvider } from './context/FixtureContext';
import { ScoutingProvider } from './scouting/context/ScoutingContext';
import { InternationalsProvider } from './internationals/context/InternationalsContext';
import LandingPage from './pages/LandingPage';
import HomePage from './pages/HomePage';
import StadiumCalculator from './pages/team/StadiumCalculator';
import TeamDetails from './pages/team/TeamDetails';
import SettingsPage from './pages/SettingsPage';
import UsagePage from './pages/UsagePage';
import MarketSalesPage from './pages/MarketSalesPage';
import UsageTracker from './components/UsageTracker';
import ScoutingPage from './pages/scouting/ScoutingPage';
import InternationalsPage from './internationals/pages/InternationalsPage';
import IntTeamDetailPage from './internationals/pages/IntTeamDetailPage';
import IntPlayerDetailPage from './internationals/pages/IntPlayerDetailPage';
import ExportPage from './pages/ExportPage';
import TeamExportPage from './pages/TeamExportPage';
import PrematchPage from './pages/PrematchPage';
import PlayerLookupPage from './pages/scouting/PlayerLookupPage';
import FriendlyResultsPage from './pages/friendly/FriendlyResultsPage';
import CreateFixturesPage from './pages/friendly/CreateFixturesPage';
import NationalRankPage from './pages/national/NationalRankPage';
import NationalResultsPage from './pages/national/NationalResultsPage';
import IntStandingsPage from './internationals/pages/IntStandingsPage';
import TopFifteenPage from './internationals/pages/TopFifteenPage';
import { useEffect } from 'react';
import { accessElf } from './components/accessElf';
import RequireAccessKey from './components/RequireAccessKey';

accessElf.setApiKey("b415c3e1-b415c3ee-4207-bad2-24ca2f5f4673");

const friendly = (page) => (
  <RequireAccessKey
    title="Friendly Comps"
    reason="Friendly Comps reads results and creates fixtures in Blackout Rugby as you, so it needs your access key."
  >
    {page}
  </RequireAccessKey>
);

const App = () => {
  useEffect(() => {
    console.log('[Debug] App.jsx: Component mounted')
    return () => console.log('[Debug] App.jsx: Component unmounted')
  }, [])
  accessElf.track();
  console.log('[Debug] App.jsx: Rendering component')
  return (
    <BRToolsProvider>
      <Router basename="/brtools">
        {console.log('[Debug] App.jsx: Router initialized')}
        <UsageTracker />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/stadium-calculator" element={<StadiumCalculator />} />
          <Route
            path="/scouting"
            element={
              <ScoutingProvider>
                <ScoutingPage />
              </ScoutingProvider>
            }
          />
          <Route
            path="/internationals"
            element={
              <InternationalsProvider>
                <InternationalsPage />
              </InternationalsProvider>
            }
          />
          <Route path="/internationals/standings" element={<IntStandingsPage key="standings" />} />
          <Route path="/internationals/world-cup" element={<IntStandingsPage key="world-cup" worldCup />} />
          <Route path="/internationals/top-xv" element={<TopFifteenPage />} />
          <Route
            path="/internationals/:type/:teamId"
            element={
              <InternationalsProvider>
                <IntTeamDetailPage />
              </InternationalsProvider>
            }
          />
          <Route
            path="/internationals/:type/:teamId/player/:playerId"
            element={
              <InternationalsProvider>
                <IntPlayerDetailPage />
              </InternationalsProvider>
            }
          />
          <Route path="/scouting/lookup" element={<PlayerLookupPage />} />
          <Route path="/friendly-comps/results" element={friendly(<FriendlyResultsPage />)} />
          <Route path="/friendly-comps/create" element={friendly(<CreateFixturesPage />)} />
          <Route path="/national/rankings" element={<NationalRankPage />} />
          <Route path="/national/results" element={<NationalResultsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/team-export" element={<TeamExportPage />} />
          <Route path="/export" element={<ExportPage />} />
          <Route path="/prematch" element={<PrematchPage />} />
          <Route path="/usage" element={<UsagePage />} />
          <Route path="/market-sales" element={<MarketSalesPage />} />
          <Route
            path="/team/:teamId/*"
            element={
              <TeamProvider>
                <FixtureProvider>
                  <TeamDetails />
                </FixtureProvider>
              </TeamProvider>
            }
          />
        </Routes>
      </Router>
    </BRToolsProvider>
  );
}

export default App

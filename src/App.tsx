import { Routes, Route, Navigate } from 'react-router-dom'
import { useGameStore } from '@/store'

// Pages
import StartScreen    from '@/pages/StartScreen'
import SaveSelect     from '@/pages/SaveSelect'
import GameLayout     from '@/pages/GameLayout'
import HomePage       from '@/pages/HomePage'
import SquadPage      from '@/pages/SquadPage'
import TacticsPage    from '@/pages/TacticsPage'
import SchedulePage   from '@/pages/SchedulePage'
import TransferPage   from '@/pages/TransferPage'
import ScoutingPage   from '@/pages/ScoutingPage'
import FinancePage    from '@/pages/FinancePage'
import LeaguePage     from '@/pages/LeaguePage'
import ClubPage       from '@/pages/ClubPage'
import TrainingPage   from '@/pages/TrainingPage'
import MatchPage      from '@/pages/MatchPage'
import InboxPage      from '@/pages/InboxPage'
import SettingsPage   from '@/pages/SettingsPage'
import StaffPage      from '@/pages/StaffPage'
import SeasonEndPage  from '@/pages/SeasonEndPage'
import PlayerDetailPage from '@/pages/PlayerDetailPage'
import StatisticsPageV2 from '@/pages/StatisticsPageV2'
// Phase 5 additions
import PressConferencePage from '@/pages/PressConferencePage'
import TimnasPage          from '@/pages/TimnasPage'
import AwardsPage          from '@/pages/AwardsPage'
import TutorialPage        from '@/pages/TutorialPage'
import ClubEditorPage      from '@/pages/ClubEditorPage'
import DebugPanel          from '@/components/DebugPanel'

function RequireGame({ children }: { children: React.ReactNode }) {
  const game = useGameStore(s => s.game)
  if (!game) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <>
      {/* Debug panel (always available via Ctrl+Shift+D) */}
      <RequireGameOptional>
        <DebugPanel />
      </RequireGameOptional>

      <Routes>
        {/* Landing */}
        <Route path="/"        element={<StartScreen />} />
        <Route path="/saves"   element={<SaveSelect />} />

        {/* Season end — outside GameLayout so no sidebar */}
        <Route path="/season-end" element={
          <RequireGame>
            <SeasonEndPage />
          </RequireGame>
        } />

        {/* Game (semua butuh game state) */}
        <Route path="/game" element={
          <RequireGame>
            <GameLayout />
          </RequireGame>
        }>
          <Route index                element={<HomePage />} />
          <Route path="squad"         element={<SquadPage />} />
          <Route path="tactics"       element={<TacticsPage />} />
          <Route path="schedule"      element={<SchedulePage />} />
          <Route path="match"         element={<MatchPage />} />
          <Route path="transfer"      element={<TransferPage />} />
          <Route path="scouting"      element={<ScoutingPage />} />
          <Route path="finance"       element={<FinancePage />} />
          <Route path="league"        element={<LeaguePage />} />
          <Route path="club"          element={<ClubPage />} />
          <Route path="club/editor"   element={<ClubEditorPage />} />
          <Route path="training"      element={<TrainingPage />} />
          <Route path="staff"         element={<StaffPage />} />
          <Route path="inbox"         element={<InboxPage />} />
          <Route path="settings"      element={<SettingsPage />} />
          <Route path="player/:id"    element={<PlayerDetailPage />} />
          <Route path="statistics"    element={<StatisticsPageV2 />} />
          <Route path="press"         element={<PressConferencePage />} />
          <Route path="timnas"        element={<TimnasPage />} />
          <Route path="awards"        element={<AwardsPage />} />
          <Route path="tutorial"      element={<TutorialPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

function RequireGameOptional({ children }: { children: React.ReactNode }) {
  const game = useGameStore(s => s.game)
  if (!game) return null
  return <>{children}</>
}

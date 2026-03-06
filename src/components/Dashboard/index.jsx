import { useMatches, useSettings } from '../../hooks/useMatches'
import { useSession } from '../../hooks/useSession'
import SessionControls from './SessionControls'
import TiltAlert from './TiltAlert'
import OverallStats from './OverallStats'
import HeroStats from './HeroStats'
import DisciplineMetrics from './DisciplineMetrics'
import LossBreakdown from './LossBreakdown'
import DeathPatterns from './DeathPatterns'
import ClimbingMath from './ClimbingMath'

export default function Dashboard() {
  const { matches, loading, error } = useMatches()
  const { settings } = useSettings()
  const {
    activeSession,
    totalPlayTime,
    loading: sessionLoading,
    startSession,
    endSession
  } = useSession()

  if (loading || sessionLoading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[50vh] gap-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <span className="text-base-content/60">Loading your data...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dota-card p-6 border-2 border-error">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <div className="font-bold dire-text">Error Loading Data</div>
            <div className="text-sm text-base-content/60">{error}</div>
          </div>
        </div>
      </div>
    )
  }

  // Get matches from current session
  const sessionMatches = activeSession
    ? matches.filter(m => m.session_id === activeSession.id)
    : []

  // Calculate consecutive losses in session
  let consecutiveLosses = 0
  for (const match of sessionMatches) {
    if (match.result === 'L') consecutiveLosses++
    else break
  }

  const lossThreshold = settings?.loss_threshold || 2
  const shouldShowTiltWarning = activeSession && consecutiveLosses >= lossThreshold

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold gold-text">Dashboard</h1>
          <p className="text-base-content/60">
            Weekend Warrior Mode • Target: <span className="gold-text font-semibold">{settings?.target_mmr || 4000}</span> MMR
          </p>
        </div>
      </div>

      {/* Session Controls - The main feature */}
      <SessionControls
        activeSession={activeSession}
        totalPlayTime={totalPlayTime}
        matches={sessionMatches}
        settings={settings}
        onStartSession={startSession}
        onEndSession={endSession}
      />

      {/* Tilt Alert (shows if in active session and should stop) */}
      {shouldShowTiltWarning && (
        <TiltAlert matches={matches} settings={settings} />
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <OverallStats matches={matches} settings={settings} />
        <ClimbingMath matches={matches} settings={settings} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <HeroStats matches={matches} />
        <DisciplineMetrics matches={matches} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LossBreakdown matches={matches} />
        <DeathPatterns matches={matches} />
      </div>

      {/* Empty State */}
      {matches.length === 0 && (
        <div className="dota-card p-12 text-center dota-glow">
          <div className="text-5xl mb-4">🎮</div>
          <h3 className="text-xl font-bold gold-text mb-2">No Matches Yet</h3>
          <p className="text-base-content/60">
            Start a session and add your first match to begin tracking your climb
          </p>
        </div>
      )}
    </div>
  )
}

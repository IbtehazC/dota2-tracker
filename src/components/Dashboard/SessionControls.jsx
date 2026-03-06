import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { formatDuration, formatTotalPlayTime } from '../../hooks/useSession'

export default function SessionControls({
  activeSession,
  totalPlayTime,
  matches,
  settings,
  onStartSession,
  onEndSession
}) {
  const [elapsed, setElapsed] = useState(0)
  const [showEndModal, setShowEndModal] = useState(false)
  const [sessionNotes, setSessionNotes] = useState('')

  // Update elapsed time every second when session is active
  useEffect(() => {
    if (!activeSession?.started_at) {
      setElapsed(0)
      return
    }

    const updateElapsed = () => {
      const start = new Date(activeSession.started_at)
      setElapsed(Date.now() - start.getTime())
    }

    updateElapsed()
    const interval = setInterval(updateElapsed, 1000)
    return () => clearInterval(interval)
  }, [activeSession])

  // Calculate consecutive losses from matches in current session
  const getSessionMatches = () => {
    if (!activeSession || !matches) return []
    return matches.filter(m => m.session_id === activeSession.id)
  }

  const sessionMatches = getSessionMatches()
  const consecutiveLosses = (() => {
    let count = 0
    for (const match of sessionMatches) {
      if (match.result === 'L') count++
      else break
    }
    return count
  })()

  const lossThreshold = settings?.loss_threshold || 2
  const fatigueLimit = settings?.session_fatigue_limit || 4
  const shouldStop = consecutiveLosses >= lossThreshold
  const isFatigued = (activeSession?.games_played || 0) >= fatigueLimit

  const handleEndSession = async () => {
    await onEndSession(sessionNotes)
    setShowEndModal(false)
    setSessionNotes('')
  }

  // No active session - show start button
  if (!activeSession) {
    return (
      <div className="dota-card p-8 text-center dota-glow">
        <div className="text-4xl mb-4">⚔️</div>
        <h2 className="text-2xl font-bold mb-2 gold-text">Ready to Play?</h2>
        <p className="text-base-content/60 mb-6">
          Start a session to track your games and MMR
        </p>

        <button
          onClick={onStartSession}
          className="dota-btn-primary px-8 py-3 text-lg rounded transition-all hover:scale-105"
        >
          START SESSION
        </button>

        {totalPlayTime > 0 && (
          <div className="mt-6 p-4 dota-stat">
            <div className="text-xs text-base-content/60 uppercase tracking-wide">Time Invested in Dota</div>
            <div className="text-xl font-bold dire-text mt-1">{formatTotalPlayTime(totalPlayTime)}</div>
          </div>
        )}
      </div>
    )
  }

  // Active session - show controls and stats
  return (
    <>
      <div className={`dota-card p-6 ${shouldStop ? 'tilt-warning border-2 border-error' : 'session-active'}`}>
        {/* Session Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <div className="text-xs text-base-content/60 uppercase tracking-wide flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
              Session Active
            </div>
            <div className="text-4xl font-mono font-bold gold-text mt-1">
              {formatDuration(elapsed)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-base-content/60 uppercase tracking-wide">Games</div>
            <div className="text-3xl font-bold">{activeSession.games_played || 0}</div>
          </div>
        </div>

        {/* Session Stats */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="dota-stat text-center">
            <div className="text-xs text-base-content/60 uppercase">Wins</div>
            <div className="text-2xl font-bold radiant-text">{activeSession.wins || 0}</div>
          </div>
          <div className="dota-stat text-center">
            <div className="text-xs text-base-content/60 uppercase">Losses</div>
            <div className="text-2xl font-bold dire-text">{activeSession.losses || 0}</div>
          </div>
          <div className="dota-stat text-center">
            <div className="text-xs text-base-content/60 uppercase">MMR</div>
            <div className={`text-2xl font-bold ${
              (activeSession.mmr_change || 0) >= 0 ? 'radiant-text' : 'dire-text'
            }`}>
              {(activeSession.mmr_change || 0) >= 0 ? '+' : ''}{activeSession.mmr_change || 0}
            </div>
          </div>
        </div>

        {/* Warnings */}
        {shouldStop && (
          <div className="bg-error/20 border border-error rounded p-4 mb-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🛑</span>
              <div>
                <div className="font-bold text-lg dire-text">STOP PLAYING!</div>
                <div className="text-sm text-base-content/80">
                  You've lost {consecutiveLosses} in a row. Take a break before you throw more MMR!
                </div>
              </div>
            </div>
          </div>
        )}

        {!shouldStop && isFatigued && (
          <div className="bg-warning/20 border border-warning rounded p-4 mb-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">😴</span>
              <div>
                <div className="font-bold text-warning">Consider Stopping</div>
                <div className="text-sm text-base-content/80">
                  You've played {activeSession.games_played} games. Fatigue compounds mistakes.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Link to="/add" className="dota-btn-primary flex-1 py-3 rounded text-center font-bold">
            ADD MATCH
          </Link>
          <button
            onClick={() => setShowEndModal(true)}
            className="dota-btn px-6 py-3 rounded"
          >
            END
          </button>
        </div>

        {/* Total Play Time */}
        {totalPlayTime > 0 && (
          <div className="text-center mt-4 text-xs text-base-content/50">
            Total Dota time: <span className="text-warning">{formatTotalPlayTime(totalPlayTime + elapsed)}</span>
          </div>
        )}
      </div>

      {/* End Session Modal */}
      {showEndModal && (
        <dialog className="modal modal-open">
          <div className="dota-card p-6 w-96 max-w-[90vw]">
            <h3 className="font-bold text-xl gold-text mb-4">End Session</h3>
            <div className="dota-stat mb-4">
              <div className="text-sm text-base-content/60">Session Summary</div>
              <div className="text-lg mt-1">
                {activeSession.games_played || 0} games •{' '}
                <span className="radiant-text">{activeSession.wins || 0}W</span> -{' '}
                <span className="dire-text">{activeSession.losses || 0}L</span> •{' '}
                <span className={(activeSession.mmr_change || 0) >= 0 ? 'radiant-text' : 'dire-text'}>
                  {(activeSession.mmr_change || 0) >= 0 ? '+' : ''}{activeSession.mmr_change || 0} MMR
                </span>
              </div>
            </div>
            <div className="form-control">
              <label className="text-sm text-base-content/60 mb-2">Session Notes (optional)</label>
              <textarea
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="How did the session go? Any insights?"
                className="w-full p-3 bg-base-300 border border-base-content/20 rounded h-24 resize-none"
              />
            </div>
            <div className="flex gap-3 mt-6">
              <button className="dota-btn flex-1 py-2 rounded" onClick={() => setShowEndModal(false)}>
                CANCEL
              </button>
              <button className="dota-btn-primary flex-1 py-2 rounded" onClick={handleEndSession}>
                END SESSION
              </button>
            </div>
          </div>
          <form method="dialog" className="modal-backdrop bg-black/50">
            <button onClick={() => setShowEndModal(false)}>close</button>
          </form>
        </dialog>
      )}
    </>
  )
}

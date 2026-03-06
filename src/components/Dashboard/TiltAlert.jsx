import { analyzeSession, calculateTiltStats } from '../../lib/tiltDetection'

export default function TiltAlert({ matches, settings }) {
  const session = analyzeSession(matches, settings)
  const tiltStats = calculateTiltStats(matches)

  if (!session.tiltWarning) {
    return null
  }

  return (
    <div className="alert alert-error shadow-lg mb-6">
      <div className="flex flex-col w-full">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🛑</span>
          <div>
            <h3 className="font-bold text-lg">SESSION OVER — Stop Playing!</h3>
            <p>You've lost {session.consecutiveLosses} games in a row. Take a break.</p>
          </div>
        </div>

        {tiltStats.gamesAfterTilt > 0 && (
          <div className="mt-4 stats stats-vertical lg:stats-horizontal bg-base-300/50 w-full">
            <div className="stat">
              <div className="stat-title">Games After Tilt Warning</div>
              <div className="stat-value text-error">{tiltStats.gamesAfterTilt}</div>
              <div className="stat-desc">Don't add to this number</div>
            </div>
            <div className="stat">
              <div className="stat-title">Win Rate When Tilted</div>
              <div className="stat-value text-error">{tiltStats.winRateAfterTilt}%</div>
              <div className="stat-desc">{tiltStats.winsAfterTilt}W - {tiltStats.lossesAfterTilt}L</div>
            </div>
            <div className="stat">
              <div className="stat-title">MMR Thrown</div>
              <div className="stat-value text-error">~{tiltStats.mmrThrown}</div>
              <div className="stat-desc">By not stopping</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

import { calculateClimbingProjection } from '../../lib/calculations'

export default function ClimbingMath({ matches, settings }) {
  const projection = calculateClimbingProjection(matches, settings)

  // Reference table for 24 games/month
  const referenceTable = [
    { wr: 50, mmr: 0, time: 'Never' },
    { wr: 55, mmr: 72, time: '~14 months' },
    { wr: 60, mmr: 144, time: '~7 months' },
    { wr: 65, mmr: 216, time: '~4.5 months' },
    { wr: 70, mmr: 288, time: '~3.5 months' }
  ]

  const progressPercent = Math.max(0, Math.min(100, projection.progress))

  return (
    <div className="dota-card p-6 dota-glow">
      <h2 className="font-bold text-xl mb-4 gold-text">Climbing Projection</h2>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-base-content/60">{projection.startingMmr}</span>
          <span className="font-bold mmr-display text-lg">{projection.currentMmr}</span>
          <span className="text-base-content/60">{projection.targetMmr}</span>
        </div>
        <div className="h-3 bg-base-300 rounded-full overflow-hidden border border-base-content/10">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progressPercent}%`,
              background: 'linear-gradient(90deg, #8b2a1d 0%, #c23c2a 50%, #8b2a1d 100%)'
            }}
          />
        </div>
        <div className="text-center text-sm mt-2 text-base-content/60">
          {projection.progress}% to target
        </div>
      </div>

      {/* Current Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="dota-stat text-center">
          <div className="text-xs text-base-content/60 uppercase">Win Rate</div>
          <div className={`text-xl font-bold ${
            projection.winRate >= 55 ? 'radiant-text' :
            projection.winRate >= 50 ? 'gold-text' : 'dire-text'
          }`}>
            {projection.winRate}%
          </div>
        </div>
        <div className="dota-stat text-center">
          <div className="text-xs text-base-content/60 uppercase">MMR/Month</div>
          <div className={`text-xl font-bold ${
            projection.netMmrPerMonth > 0 ? 'radiant-text' :
            projection.netMmrPerMonth < 0 ? 'dire-text' : 'text-base-content'
          }`}>
            {projection.netMmrPerMonth > 0 ? '+' : ''}{projection.netMmrPerMonth}
          </div>
        </div>
        <div className="dota-stat text-center">
          <div className="text-xs text-base-content/60 uppercase">Time to Goal</div>
          <div className="text-xl font-bold gold-text">
            {projection.monthsToTarget === 'Never' ? '∞' : `${projection.monthsToTarget}mo`}
          </div>
        </div>
      </div>

      {/* What It Takes */}
      {projection.monthsToTarget !== 'Never' && projection.winRateNeededFor6Months > projection.winRate && (
        <div className="dota-stat mb-4">
          <div className="text-xs text-base-content/60 uppercase">To reach {projection.targetMmr} in 6 months</div>
          <div className="text-lg font-bold mt-1">
            You need <span className="gold-text">{projection.winRateNeededFor6Months}%</span> win rate
          </div>
          <div className="text-xs text-base-content/50 mt-1">
            Convert ~1 extra loss into a win every 2 weekends
          </div>
        </div>
      )}

      {/* Reference Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-base-content/10">
              <th className="text-left py-2 text-base-content/60 font-medium">Win Rate</th>
              <th className="text-center py-2 text-base-content/60 font-medium">MMR/Month</th>
              <th className="text-center py-2 text-base-content/60 font-medium">Time to Goal</th>
            </tr>
          </thead>
          <tbody>
            {referenceTable.map(row => (
              <tr
                key={row.wr}
                className={`border-b border-base-content/5 ${
                  projection.winRate >= row.wr && projection.winRate < row.wr + 5
                    ? 'bg-primary/10'
                    : ''
                }`}
              >
                <td className="py-2">{row.wr}%</td>
                <td className={`text-center py-2 ${row.mmr > 0 ? 'radiant-text' : 'text-base-content/50'}`}>
                  {row.mmr > 0 ? `+${row.mmr}` : row.mmr}
                </td>
                <td className="text-center py-2">{row.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-base-content/50 mt-3 text-center">
        Based on 24 games/month (6 games/week)
      </div>
    </div>
  )
}

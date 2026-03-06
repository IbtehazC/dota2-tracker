import { useMatches, useSettings } from '../hooks/useMatches'
import { calculateWeeklyStats } from '../lib/calculations'

export default function WeeklySummary() {
  const { matches, loading } = useMatches()
  const { settings } = useSettings()

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    )
  }

  const weeklyStats = calculateWeeklyStats(matches)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Weekly Summary</h1>

      {weeklyStats.length === 0 ? (
        <div className="text-center py-12 bg-base-200 rounded-lg">
          <p className="text-base-content/60">No matches recorded yet</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Week</th>
                <th className="text-center">Games</th>
                <th className="text-center">W-L</th>
                <th className="text-center">Win Rate</th>
                <th className="text-center">MMR Change</th>
                <th className="text-center">Avg Deaths</th>
                <th className="text-center">Warmed Up</th>
                <th>Top Hero</th>
              </tr>
            </thead>
            <tbody>
              {weeklyStats.map((week, index) => {
                const weekDate = new Date(week.weekStart)
                const weekEnd = new Date(weekDate)
                weekEnd.setDate(weekDate.getDate() + 6)

                return (
                  <tr key={week.weekStart} className="hover">
                    <td>
                      <div className="font-medium">Week {weeklyStats.length - index}</div>
                      <div className="text-xs text-base-content/60">
                        {weekDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {' - '}
                        {weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    </td>
                    <td className="text-center">
                      <span className="font-bold">{week.games}</span>
                      <span className="text-base-content/60">/{settings?.games_per_week_target || 6}</span>
                    </td>
                    <td className="text-center">
                      <span className="text-success">{week.wins}</span>
                      {'-'}
                      <span className="text-error">{week.losses}</span>
                    </td>
                    <td className="text-center">
                      <span className={
                        week.winRate >= 55 ? 'text-success font-bold' :
                        week.winRate >= 50 ? 'text-warning' : 'text-error'
                      }>
                        {week.winRate}%
                      </span>
                    </td>
                    <td className="text-center">
                      <span className={week.mmrChange >= 0 ? 'text-success' : 'text-error'}>
                        {week.mmrChange >= 0 ? '+' : ''}{week.mmrChange}
                      </span>
                    </td>
                    <td className="text-center">{week.avgDeaths}</td>
                    <td className="text-center">
                      <span className={week.warmedUpPct >= 80 ? 'text-success' : 'text-warning'}>
                        {week.warmedUpPct}%
                      </span>
                    </td>
                    <td>{week.topHero}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Weekly Tips */}
      <div className="card bg-base-200">
        <div className="card-body">
          <h3 className="font-semibold mb-2">Weekly Review Tips</h3>
          <ul className="list-disc list-inside text-sm text-base-content/80 space-y-1">
            <li>Review your losses from the week — watch only your deaths</li>
            <li>Identify your #1 death pattern and focus on fixing it</li>
            <li>Check if warm-up is helping your win rate</li>
            <li>Note any patterns: better on Saturday vs Sunday?</li>
            <li>Did the 2-loss rule save you from tilt games?</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

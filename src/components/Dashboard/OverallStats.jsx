import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { calculateOverallStats, getProgressStats } from '../../lib/calculations'

export default function OverallStats({ matches, settings }) {
  const stats = calculateOverallStats(matches, settings)
  const progress = getProgressStats(matches, settings)

  const winRateColor = stats.winRate >= 55 ? 'radiant-text' :
                       stats.winRate >= 50 ? 'gold-text' : 'dire-text'

  const mmrChangeColor = stats.mmrChange > 0 ? 'radiant-text' :
                         stats.mmrChange < 0 ? 'dire-text' : 'text-base-content'

  // Pie chart data for win/loss
  const pieData = [
    { name: 'Wins', value: stats.wins, color: '#3fb950' },
    { name: 'Losses', value: stats.losses, color: '#f85149' },
  ]

  return (
    <div className="dota-card p-6 dota-glow">
      <h2 className="font-bold text-xl mb-4 gold-text">Overall Stats</h2>

      {/* Win Rate with Pie Chart */}
      <div className="flex items-center gap-6 mb-6">
        {/* Mini Pie Chart */}
        <div className="w-28 h-28 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={45}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    stroke="#0d1117"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Stats Text */}
        <div className="flex-1">
          <div className={`text-4xl font-bold ${winRateColor}`}>
            {stats.winRate.toFixed(1)}%
          </div>
          <div className="text-lg mt-1">
            <span className="radiant-text">{stats.wins}W</span>
            <span className="text-base-content/40 mx-2">—</span>
            <span className="dire-text">{stats.losses}L</span>
          </div>
          <div className="text-sm text-base-content/50 mt-1">
            {stats.totalGames} Total Games
          </div>
        </div>
      </div>

      {/* MMR Display */}
      <div className="dota-stat mb-4">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-xs text-base-content/60 uppercase tracking-wide">Current MMR</div>
            <div className="mmr-display">{stats.currentMmr}</div>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold ${mmrChangeColor}`}>
              {stats.mmrChange >= 0 ? '+' : ''}{stats.mmrChange}
            </div>
            <div className="text-xs text-base-content/50">from start</div>
          </div>
        </div>
      </div>

      {/* Performance Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="dota-stat">
          <div className="text-xs text-base-content/60 uppercase tracking-wide">Avg Deaths</div>
          <div className="text-xl font-bold text-base-content">{stats.avgDeaths}</div>
          <div className="text-xs mt-1">
            <span className="radiant-text">W: {stats.avgDeathsWins}</span>
            <span className="text-base-content/30 mx-1">|</span>
            <span className="dire-text">L: {stats.avgDeathsLosses}</span>
          </div>
        </div>
        <div className="dota-stat">
          <div className="text-xs text-base-content/60 uppercase tracking-wide">Avg GPM</div>
          <div className="text-xl font-bold gold-text">{stats.avgGpm}</div>
        </div>
      </div>

      {/* Weekly/Monthly Progress */}
      <div className="grid grid-cols-2 gap-3">
        <div className="dota-stat stat-win">
          <div className="text-xs text-base-content/60 uppercase tracking-wide">This Week</div>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold">{progress.week.games}</span>
            <span className="text-base-content/50 text-sm">/ {progress.week.target}</span>
          </div>
          <div className="text-xs mt-1">
            <span className="radiant-text">{progress.week.wins}W</span>
            <span className="text-base-content/30 mx-1">-</span>
            <span className="dire-text">{progress.week.losses}L</span>
            <span className={`ml-2 ${progress.week.mmrChange >= 0 ? 'radiant-text' : 'dire-text'}`}>
              ({progress.week.mmrChange >= 0 ? '+' : ''}{progress.week.mmrChange})
            </span>
          </div>
        </div>
        <div className="dota-stat stat-loss">
          <div className="text-xs text-base-content/60 uppercase tracking-wide">This Month</div>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold">{progress.month.games}</span>
            <span className="text-base-content/50 text-sm">/ {progress.month.target}</span>
          </div>
          <div className="text-xs mt-1">
            <span className="radiant-text">{progress.month.wins}W</span>
            <span className="text-base-content/30 mx-1">-</span>
            <span className="dire-text">{progress.month.losses}L</span>
            <span className={`ml-2 ${progress.month.mmrChange >= 0 ? 'radiant-text' : 'dire-text'}`}>
              ({progress.month.mmrChange >= 0 ? '+' : ''}{progress.month.mmrChange})
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

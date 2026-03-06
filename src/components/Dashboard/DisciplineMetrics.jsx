import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { calculateDisciplineMetrics } from '../../lib/calculations'

export default function DisciplineMetrics({ matches }) {
  const metrics = calculateDisciplineMetrics(matches)

  const tiltChartData = metrics.tilt.levels
    .filter(l => l.games > 0)
    .map(l => ({
      name: `${l.level}`,
      winRate: l.winRate,
      games: l.games,
      level: l.level
    }))

  const getTiltColor = (level) => {
    // Gradient from green (calm) to red (tilted)
    const colors = ['#40c057', '#84cc16', '#fab005', '#f97316', '#c23c2a']
    return colors[level - 1] || '#6b7280'
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="dota-card p-3">
          <p className="font-bold">Tilt Level {data.name}</p>
          <p className="text-sm">{data.winRate}% WR ({data.games} games)</p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="dota-card p-6 dota-glow">
      <h2 className="font-bold text-xl mb-4 gold-text">Discipline Metrics</h2>

      {/* Warm-up Stats */}
      <div className="mb-6">
        <h3 className="text-sm text-base-content/60 uppercase tracking-wide mb-3">Warm-Up Impact</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="dota-stat text-center stat-win">
            <div className="text-xs text-base-content/60 uppercase">With Warm-Up</div>
            <div className="text-2xl font-bold radiant-text mt-1">
              {metrics.warmup.warmupWinRate}%
            </div>
            <div className="text-xs text-base-content/50">
              {metrics.warmup.withWarmup} games
            </div>
          </div>
          <div className="dota-stat text-center stat-loss">
            <div className="text-xs text-base-content/60 uppercase">Without Warm-Up</div>
            <div className="text-2xl font-bold dire-text mt-1">
              {metrics.warmup.noWarmupWinRate}%
            </div>
            <div className="text-xs text-base-content/50">
              {metrics.warmup.withoutWarmup} games
            </div>
          </div>
        </div>
        {metrics.warmup.warmupWinRate > metrics.warmup.noWarmupWinRate && (
          <div className="mt-2 text-sm radiant-text text-center">
            Warm-up adds +{metrics.warmup.warmupWinRate - metrics.warmup.noWarmupWinRate}% to your win rate!
          </div>
        )}
      </div>

      {/* Tilt Analysis */}
      <div className="mb-6">
        <h3 className="text-sm text-base-content/60 uppercase tracking-wide mb-3">Win Rate by Tilt Level</h3>
        {tiltChartData.length > 0 ? (
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tiltChartData}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#8b949e', fontSize: 11 }}
                  axisLine={{ stroke: '#30363d' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={v => `${v}%`}
                  tick={{ fill: '#8b949e', fontSize: 11 }}
                  axisLine={{ stroke: '#30363d' }}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="winRate" radius={[4, 4, 0, 0]}>
                  {tiltChartData.map((entry, index) => (
                    <Cell key={index} fill={getTiltColor(entry.level)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="text-center py-4 text-base-content/60">
            No tilt data recorded yet
          </div>
        )}
        <div className="flex justify-between mt-4 text-sm">
          <div className="dota-stat flex-1 text-center mr-2">
            <div className="text-xs text-base-content/60">Avg Tilt (Wins)</div>
            <div className="font-bold radiant-text">{metrics.tilt.avgTiltWins}</div>
          </div>
          <div className="dota-stat flex-1 text-center ml-2">
            <div className="text-xs text-base-content/60">Avg Tilt (Losses)</div>
            <div className="font-bold dire-text">{metrics.tilt.avgTiltLosses}</div>
          </div>
        </div>
      </div>

      {/* Games After Tilt Warning */}
      {metrics.afterTiltWarning.games > 0 && (
        <div className="bg-error/10 border border-error/30 p-4 rounded">
          <h3 className="font-bold mb-3 dire-text">Games After Tilt Warning</h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-xl font-bold">{metrics.afterTiltWarning.games}</div>
              <div className="text-xs text-base-content/60">Games</div>
            </div>
            <div>
              <div className="text-xl font-bold dire-text">{metrics.afterTiltWarning.winRate}%</div>
              <div className="text-xs text-base-content/60">Win Rate</div>
            </div>
            <div>
              <div className="text-xl font-bold dire-text">~{Math.abs(metrics.afterTiltWarning.mmrThrown)}</div>
              <div className="text-xs text-base-content/60">MMR Lost</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

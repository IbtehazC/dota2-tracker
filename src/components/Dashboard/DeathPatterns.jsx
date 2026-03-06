import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { calculateDeathPatterns } from '../../lib/calculations'

// Dota-themed colors
const COLORS = ['#f85149', '#d29922', '#8b5cf6', '#58a6ff', '#f97316', '#ec4899', '#06b6d4', '#84cc16']

export default function DeathPatterns({ matches }) {
  const patterns = calculateDeathPatterns(matches)

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="dota-card p-3">
          <p className="font-bold dire-text">{data.pattern}</p>
          <p className="text-sm">{data.count} occurrences ({data.percentage}%)</p>
        </div>
      )
    }
    return null
  }

  if (patterns.length === 0) {
    return (
      <div className="dota-card p-6 dota-glow">
        <h2 className="font-bold text-xl mb-4 gold-text">Death Patterns</h2>
        <div className="text-center py-8 text-base-content/60">
          Start logging death patterns to identify your weaknesses
        </div>
      </div>
    )
  }

  return (
    <div className="dota-card p-6 dota-glow">
      <h2 className="font-bold text-xl mb-4 gold-text">Death Patterns</h2>

      {/* Bar Chart */}
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={patterns}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 90, bottom: 5 }}
          >
            <XAxis
              type="number"
              tick={{ fill: '#8b949e', fontSize: 11 }}
              axisLine={{ stroke: '#30363d' }}
              tickLine={{ stroke: '#30363d' }}
            />
            <YAxis
              type="category"
              dataKey="pattern"
              tick={{ fill: '#e6edf3', fontSize: 12 }}
              width={85}
              axisLine={{ stroke: '#30363d' }}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="count" radius={[0, 4, 4, 0]}>
              {patterns.map((entry, index) => (
                <Cell key={entry.pattern} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Pattern Highlight */}
      {patterns[0] && (
        <div className="mt-4 p-4 bg-error/10 border border-error/30 rounded">
          <div className="text-xs text-base-content/60 uppercase tracking-wide">
            #1 Death Pattern — Fix This First
          </div>
          <div className="text-xl font-bold dire-text mt-1">{patterns[0].pattern}</div>
          <div className="text-sm text-base-content/50 mt-1">
            {patterns[0].count} occurrences ({patterns[0].percentage}% of tagged deaths)
          </div>
        </div>
      )}

      {/* Pattern List */}
      <div className="space-y-2 mt-4">
        {patterns.slice(0, 5).map((item, index) => (
          <div key={item.pattern} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <span className="text-base-content/80">{item.pattern}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold">{item.count}</span>
              <span className="text-base-content/50">({item.percentage}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

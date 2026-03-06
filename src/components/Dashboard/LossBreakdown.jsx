import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { calculateLossBreakdown } from '../../lib/calculations'

// Dota-themed colors
const COLORS = [
  '#f85149', // Dire red
  '#d29922', // Warning gold
  '#8b5cf6', // Arcane purple
  '#58a6ff', // Info blue
  '#f97316', // Orange
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#84cc16', // Lime
]

export default function LossBreakdown({ matches }) {
  const breakdown = calculateLossBreakdown(matches)

  if (breakdown.total === 0) {
    return (
      <div className="dota-card p-6 dota-glow">
        <h2 className="font-bold text-xl mb-4 gold-text">Loss Reasons</h2>
        <div className="text-center py-8 text-base-content/60">
          No losses recorded yet
          <div className="text-sm mt-2 radiant-text">Keep it that way!</div>
        </div>
      </div>
    )
  }

  const chartData = breakdown.breakdown.filter(b => b.reason !== 'Not specified')

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="dota-card p-3">
          <p className="font-bold" style={{ color: payload[0].payload.fill }}>
            {data.reason}
          </p>
          <p className="text-sm">
            {data.count} games ({data.percentage}%)
          </p>
        </div>
      )
    }
    return null
  }

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percentage, reason }) => {
    if (percentage < 10) return null // Don't show labels for small slices

    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    return (
      <text
        x={x}
        y={y}
        fill="#e6edf3"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="11"
        fontWeight="bold"
      >
        {percentage}%
      </text>
    )
  }

  return (
    <div className="dota-card p-6 dota-glow">
      <h2 className="font-bold text-xl mb-4 gold-text">Loss Reasons</h2>

      {chartData.length > 0 ? (
        <>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="count"
                  nameKey="reason"
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={75}
                  paddingAngle={2}
                  label={renderCustomLabel}
                  labelLine={false}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.reason}
                      fill={COLORS[index % COLORS.length]}
                      stroke="#0d1117"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            {breakdown.breakdown.slice(0, 6).map((item, index) => (
              <div key={item.reason} className="flex items-center gap-2 text-sm">
                <div
                  className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="truncate text-base-content/80">{item.reason}</span>
                <span className="text-base-content/50 ml-auto">{item.count}</span>
              </div>
            ))}
          </div>

          {/* Controllable Losses */}
          <div className="mt-4 p-4 dota-stat">
            <div className="text-xs text-base-content/60 uppercase tracking-wide">
              Controllable Losses
            </div>
            <div className="text-2xl font-bold text-warning mt-1">
              {breakdown.controllablePercentage}%
            </div>
            <div className="text-xs text-base-content/50 mt-1">
              My Mistakes + Tilt — Focus here
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-4 text-base-content/60">
          Start logging loss reasons to see patterns
        </div>
      )}
    </div>
  )
}

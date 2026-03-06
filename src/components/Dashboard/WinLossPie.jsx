import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'

const COLORS = {
  win: '#3fb950',    // Radiant green
  loss: '#f85149',   // Dire red
}

export default function WinLossPie({ matches }) {
  if (!matches || matches.length === 0) {
    return null
  }

  const wins = matches.filter(m => m.result === 'W').length
  const losses = matches.filter(m => m.result === 'L').length
  const winRate = matches.length > 0 ? Math.round((wins / matches.length) * 100) : 0

  const data = [
    { name: 'Wins', value: wins, color: COLORS.win },
    { name: 'Losses', value: losses, color: COLORS.loss },
  ]

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="dota-card p-3">
          <p className="font-bold" style={{ color: data.color }}>
            {data.name}: {data.value}
          </p>
          <p className="text-sm text-base-content/60">
            {Math.round((data.value / matches.length) * 100)}%
          </p>
        </div>
      )
    }
    return null
  }

  const renderCustomLabel = ({ cx, cy }) => {
    return (
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-current"
      >
        <tspan x={cx} dy="-0.5em" fontSize="24" fontWeight="bold" fill="#c9a95e">
          {winRate}%
        </tspan>
        <tspan x={cx} dy="1.5em" fontSize="12" fill="#8b949e">
          Win Rate
        </tspan>
      </text>
    )
  }

  return (
    <div className="dota-card p-4 dota-glow">
      <h3 className="font-bold text-lg mb-4 gold-text">Win/Loss Ratio</h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={70}
              paddingAngle={2}
              dataKey="value"
              labelLine={false}
              label={renderCustomLabel}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  stroke="#0d1117"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-center gap-6 mt-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: COLORS.win }}></div>
          <span className="text-sm radiant-text">{wins}W</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: COLORS.loss }}></div>
          <span className="text-sm dire-text">{losses}L</span>
        </div>
      </div>
    </div>
  )
}

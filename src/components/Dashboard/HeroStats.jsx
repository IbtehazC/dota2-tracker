import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { calculateHeroStats } from '../../lib/calculations'

export default function HeroStats({ matches }) {
  const heroStats = calculateHeroStats(matches)
  const topHeroes = heroStats.slice(0, 8) // Top 8 heroes

  const getWinRateColor = (wr) => {
    if (wr >= 60) return '#3fb950' // Radiant green
    if (wr >= 50) return '#c9a95e' // Dota gold
    return '#f85149' // Dire red
  }

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="dota-card p-3">
          <p className="font-bold gold-text">{data.hero}</p>
          <p className="text-sm">
            {data.winRate}% WR ({data.wins}W - {data.losses}L)
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="dota-card p-6 dota-glow">
      <h2 className="font-bold text-xl mb-4 gold-text">Hero Performance</h2>

      {topHeroes.length === 0 ? (
        <div className="text-center py-8 text-base-content/60">
          No matches recorded yet
        </div>
      ) : (
        <>
          {/* Bar Chart */}
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topHeroes}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 80, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={v => `${v}%`}
                  tick={{ fill: '#8b949e', fontSize: 11 }}
                  axisLine={{ stroke: '#30363d' }}
                  tickLine={{ stroke: '#30363d' }}
                />
                <YAxis
                  type="category"
                  dataKey="hero"
                  tick={{ fill: '#e6edf3', fontSize: 12 }}
                  width={75}
                  axisLine={{ stroke: '#30363d' }}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="winRate" radius={[0, 4, 4, 0]}>
                  {topHeroes.map((entry, index) => (
                    <Cell key={index} fill={getWinRateColor(entry.winRate)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Hero Table */}
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-base-content/10">
                  <th className="text-left py-2 text-base-content/60 font-medium">Hero</th>
                  <th className="text-center py-2 text-base-content/60 font-medium">Games</th>
                  <th className="text-center py-2 text-base-content/60 font-medium">W-L</th>
                  <th className="text-center py-2 text-base-content/60 font-medium">WR</th>
                  <th className="text-center py-2 text-base-content/60 font-medium">Deaths</th>
                </tr>
              </thead>
              <tbody>
                {topHeroes.map(hero => (
                  <tr key={hero.hero} className="border-b border-base-content/5 hover:bg-base-content/5">
                    <td className="py-2 font-medium">{hero.hero}</td>
                    <td className="text-center py-2">{hero.games}</td>
                    <td className="text-center py-2">
                      <span className="radiant-text">{hero.wins}</span>
                      <span className="text-base-content/30 mx-1">-</span>
                      <span className="dire-text">{hero.losses}</span>
                    </td>
                    <td className="text-center py-2">
                      <span className={
                        hero.winRate >= 60 ? 'radiant-text' :
                        hero.winRate >= 50 ? 'gold-text' : 'dire-text'
                      }>
                        {hero.winRate}%
                      </span>
                    </td>
                    <td className="text-center py-2 text-base-content/70">{hero.avgDeaths}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

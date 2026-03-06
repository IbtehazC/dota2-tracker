import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMatches, useSettings } from '../../hooks/useMatches'

export default function MatchTable() {
  const { matches, loading, deleteMatch } = useMatches()
  const { settings } = useSettings()
  const [sortField, setSortField] = useState('created_at')
  const [sortDir, setSortDir] = useState('desc')
  const [filterHero, setFilterHero] = useState('')
  const [filterResult, setFilterResult] = useState('')

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    )
  }

  // Calculate running MMR for each match
  const startingMmr = settings?.starting_mmr || 3000
  let runningMmr = startingMmr
  const matchesWithMmr = [...matches]
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((match, index) => {
      runningMmr += match.mmr_change || 0
      return { ...match, running_mmr: runningMmr, game_num: index + 1 }
    })
    .reverse()

  // Filter matches
  let filteredMatches = matchesWithMmr
  if (filterHero) {
    filteredMatches = filteredMatches.filter(m =>
      m.hero_name.toLowerCase().includes(filterHero.toLowerCase())
    )
  }
  if (filterResult) {
    filteredMatches = filteredMatches.filter(m => m.result === filterResult)
  }

  // Sort matches
  const sortedMatches = [...filteredMatches].sort((a, b) => {
    let aVal = a[sortField]
    let bVal = b[sortField]
    if (sortField === 'created_at' || sortField === 'date') {
      aVal = new Date(aVal)
      bVal = new Date(bVal)
    }
    if (sortDir === 'asc') {
      return aVal > bVal ? 1 : -1
    }
    return aVal < bVal ? 1 : -1
  })

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null
    return <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  // Get unique heroes for filter
  const uniqueHeroes = [...new Set(matches.map(m => m.hero_name))].sort()

  const handleDelete = async (id) => {
    if (window.confirm('Delete this match?')) {
      await deleteMatch(id)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl font-bold">Match Log</h1>
        <Link to="/add" className="btn btn-primary">
          Add Match
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="form-control">
          <select
            value={filterHero}
            onChange={(e) => setFilterHero(e.target.value)}
            className="select select-bordered select-sm"
          >
            <option value="">All Heroes</option>
            {uniqueHeroes.map(hero => (
              <option key={hero} value={hero}>{hero}</option>
            ))}
          </select>
        </div>
        <div className="form-control">
          <select
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value)}
            className="select select-bordered select-sm"
          >
            <option value="">All Results</option>
            <option value="W">Wins</option>
            <option value="L">Losses</option>
          </select>
        </div>
        <div className="text-sm text-base-content/60 self-center">
          {sortedMatches.length} matches
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="table table-sm">
          <thead>
            <tr>
              <th onClick={() => handleSort('game_num')} className="cursor-pointer">
                # <SortIcon field="game_num" />
              </th>
              <th onClick={() => handleSort('date')} className="cursor-pointer">
                Date <SortIcon field="date" />
              </th>
              <th onClick={() => handleSort('hero_name')} className="cursor-pointer">
                Hero <SortIcon field="hero_name" />
              </th>
              <th>Result</th>
              <th onClick={() => handleSort('running_mmr')} className="cursor-pointer">
                MMR <SortIcon field="running_mmr" />
              </th>
              <th>K/D/A</th>
              <th onClick={() => handleSort('gpm')} className="cursor-pointer">
                GPM <SortIcon field="gpm" />
              </th>
              <th onClick={() => handleSort('duration_minutes')} className="cursor-pointer">
                Dur <SortIcon field="duration_minutes" />
              </th>
              <th onClick={() => handleSort('tilt_level')} className="cursor-pointer">
                Tilt <SortIcon field="tilt_level" />
              </th>
              <th>Loss Reason</th>
              <th>Death Pattern</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sortedMatches.map(match => (
              <tr key={match.id} className="hover">
                <td className="text-base-content/60">{match.game_num}</td>
                <td>
                  <div>{match.date || match.created_at?.split('T')[0]}</div>
                  <div className="text-xs text-base-content/60">{match.day_of_week}</div>
                </td>
                <td className="font-medium">{match.hero_name}</td>
                <td>
                  <span className={`badge ${match.result === 'W' ? 'badge-success' : 'badge-error'}`}>
                    {match.result}
                  </span>
                  <span className={`ml-2 text-sm ${match.mmr_change >= 0 ? 'text-success' : 'text-error'}`}>
                    {match.mmr_change >= 0 ? '+' : ''}{match.mmr_change}
                  </span>
                </td>
                <td className="font-mono">{match.running_mmr}</td>
                <td>
                  <span className="text-success">{match.kills}</span>/
                  <span className="text-error">{match.deaths}</span>/
                  <span className="text-info">{match.assists}</span>
                </td>
                <td>{match.gpm || '-'}</td>
                <td>{match.duration_minutes}m</td>
                <td>
                  {match.tilt_level && (
                    <span className={`badge badge-sm ${
                      match.tilt_level <= 2 ? 'badge-success' :
                      match.tilt_level === 3 ? 'badge-warning' : 'badge-error'
                    }`}>
                      {match.tilt_level}
                    </span>
                  )}
                </td>
                <td className="text-sm">{match.loss_reason || '-'}</td>
                <td className="text-sm">{match.death_pattern || '-'}</td>
                <td>
                  <div className="dropdown dropdown-end">
                    <label tabIndex={0} className="btn btn-ghost btn-xs">...</label>
                    <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-300 rounded-box w-32">
                      <li>
                        <Link to={`/edit/${match.id}`}>
                          Edit
                        </Link>
                      </li>
                      <li>
                        <a
                          href={`https://www.opendota.com/matches/${match.match_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          OpenDota
                        </a>
                      </li>
                      <li>
                        <button
                          onClick={() => handleDelete(match.id)}
                          className="text-error"
                        >
                          Delete
                        </button>
                      </li>
                    </ul>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sortedMatches.length === 0 && (
        <div className="text-center py-12">
          <p className="text-base-content/60 mb-4">No matches found</p>
          <Link to="/add" className="btn btn-primary">
            Add First Match
          </Link>
        </div>
      )}
    </div>
  )
}

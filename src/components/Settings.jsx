import { useState, useEffect } from 'react'
import { useSettings, useMatches } from '../hooks/useMatches'

export default function Settings() {
  const { settings, loading, saveSettings } = useSettings()
  const { matches, importMatches } = useMatches()
  const [formData, setFormData] = useState({
    steam_account_id: '',
    starting_mmr: 3000,
    target_mmr: 4000,
    games_per_week_target: 6,
    session_gap_hours: 2,
    loss_threshold: 2,
    session_fatigue_limit: 4
  })
  const [saved, setSaved] = useState(false)
  const [importStatus, setImportStatus] = useState(null)

  useEffect(() => {
    if (settings) {
      setFormData({
        steam_account_id: settings.steam_account_id || '',
        starting_mmr: settings.starting_mmr || 3000,
        target_mmr: settings.target_mmr || 4000,
        games_per_week_target: settings.games_per_week_target || 6,
        session_gap_hours: settings.session_gap_hours || 2,
        loss_threshold: settings.loss_threshold || 2,
        session_fatigue_limit: settings.session_fatigue_limit || 4
      })
    }
  }, [settings])

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'steam_account_id' ? value : parseInt(value) || 0
    }))
    setSaved(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await saveSettings(formData)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleImport = async () => {
    try {
      setImportStatus('loading')
      // Try to fetch the ranked_extended.json file
      const response = await fetch('/ranked_extended.json')
      if (!response.ok) {
        throw new Error('Could not load ranked_extended.json. Place it in the public folder.')
      }
      const data = await response.json()

      // Transform the data to match our schema
      const matchesToImport = (data.matches || data).map(match => ({
        match_id: match.match_id,
        hero_name: match.hero_name,
        hero_id: match.hero_id,
        result: match.win ? 'W' : 'L',
        kills: match.kills || 0,
        deaths: match.deaths || 0,
        assists: match.assists || 0,
        gpm: match.gpm,
        xpm: match.xpm,
        duration_minutes: Math.round((match.duration || 0) / 60),
        side: match.side,
        party_size: match.party_size,
        role: match.role,
        date: match.start_time
          ? new Date(match.start_time * 1000).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        day_of_week: match.start_time
          ? new Date(match.start_time * 1000).toLocaleDateString('en-US', { weekday: 'short' })
          : 'Sat',
        mmr_change: match.win ? 30 : -30,
        last_hits: match.last_hits
      }))

      const imported = await importMatches(matchesToImport)
      setImportStatus(`success:${imported.length}`)
    } catch (err) {
      setImportStatus(`error:${err.message}`)
    }
  }

  const handleExport = () => {
    const dataStr = JSON.stringify(matches, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'dota2_matches_export.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleClearData = async () => {
    if (window.confirm('Are you sure you want to delete ALL match data? This cannot be undone.')) {
      if (window.confirm('Really? This will delete everything. Type "DELETE" in your mind if you\'re sure.')) {
        localStorage.removeItem('dota2_tracker_data')
        window.location.reload()
      }
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>

      <form onSubmit={handleSubmit} className="card bg-base-200">
        <div className="card-body">
          <h2 className="card-title">Account Settings</h2>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Steam Account ID</span>
            </label>
            <input
              type="text"
              name="steam_account_id"
              value={formData.steam_account_id}
              onChange={handleChange}
              placeholder="e.g., 847681137"
              className="input input-bordered"
            />
            <label className="label">
              <span className="label-text-alt text-base-content/60">
                Used for fetching matches from OpenDota
              </span>
            </label>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Starting MMR</span>
            </label>
            <input
              type="number"
              name="starting_mmr"
              value={formData.starting_mmr}
              onChange={handleChange}
              className="input input-bordered"
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Target MMR</span>
            </label>
            <input
              type="number"
              name="target_mmr"
              value={formData.target_mmr}
              onChange={handleChange}
              className="input input-bordered"
            />
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Games Per Week Target</span>
            </label>
            <input
              type="number"
              name="games_per_week_target"
              value={formData.games_per_week_target}
              onChange={handleChange}
              min="1"
              max="50"
              className="input input-bordered"
            />
          </div>

          <div className="divider">Tilt Detection</div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Session Gap (hours)</span>
            </label>
            <input
              type="number"
              name="session_gap_hours"
              value={formData.session_gap_hours}
              onChange={handleChange}
              min="1"
              max="24"
              className="input input-bordered"
            />
            <label className="label">
              <span className="label-text-alt text-base-content/60">
                Hours between matches to count as a new session
              </span>
            </label>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Loss Threshold (consecutive losses)</span>
            </label>
            <input
              type="number"
              name="loss_threshold"
              value={formData.loss_threshold}
              onChange={handleChange}
              min="1"
              max="10"
              className="input input-bordered"
            />
            <label className="label">
              <span className="label-text-alt text-base-content/60">
                Number of consecutive losses before tilt warning
              </span>
            </label>
          </div>

          <div className="form-control">
            <label className="label">
              <span className="label-text">Session Fatigue Limit (games)</span>
            </label>
            <input
              type="number"
              name="session_fatigue_limit"
              value={formData.session_fatigue_limit}
              onChange={handleChange}
              min="1"
              max="20"
              className="input input-bordered"
            />
            <label className="label">
              <span className="label-text-alt text-base-content/60">
                Games per session before fatigue warning
              </span>
            </label>
          </div>

          <div className="card-actions justify-end mt-4">
            <button type="submit" className="btn btn-primary">
              Save Settings
            </button>
            {saved && (
              <span className="text-success self-center">Saved!</span>
            )}
          </div>
        </div>
      </form>

      {/* Data Management */}
      <div className="card bg-base-200">
        <div className="card-body">
          <h2 className="card-title">Data Management</h2>

          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Import Data</h3>
              <p className="text-sm text-base-content/60 mb-2">
                Import matches from ranked_extended.json (place file in public folder)
              </p>
              <button onClick={handleImport} className="btn btn-outline">
                Import Matches
              </button>
              {importStatus && (
                <div className={`mt-2 text-sm ${
                  importStatus.startsWith('success') ? 'text-success' :
                  importStatus.startsWith('error') ? 'text-error' : ''
                }`}>
                  {importStatus.startsWith('success')
                    ? `Imported ${importStatus.split(':')[1]} matches`
                    : importStatus.startsWith('error')
                    ? importStatus.split(':')[1]
                    : 'Importing...'
                  }
                </div>
              )}
            </div>

            <div>
              <h3 className="font-semibold mb-2">Export Data</h3>
              <p className="text-sm text-base-content/60 mb-2">
                Download all your match data as JSON
              </p>
              <button onClick={handleExport} className="btn btn-outline">
                Export Matches ({matches.length})
              </button>
            </div>

            <div className="divider"></div>

            <div>
              <h3 className="font-semibold mb-2 text-error">Danger Zone</h3>
              <button onClick={handleClearData} className="btn btn-error btn-outline">
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="card bg-base-200">
        <div className="card-body">
          <h2 className="card-title">About</h2>
          <p className="text-sm text-base-content/60">
            Dota 2 Climbing Dashboard — Weekend Warrior Edition
          </p>
          <p className="text-sm text-base-content/60">
            Built for tracking your climb with discipline enforcement,
            tilt detection, and comprehensive stats.
          </p>
          <div className="mt-4">
            <a
              href="https://www.opendota.com"
              target="_blank"
              rel="noopener noreferrer"
              className="link link-primary text-sm"
            >
              Powered by OpenDota API
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

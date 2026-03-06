import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMatches, useSettings } from '../../hooks/useMatches'
import { useSession } from '../../hooks/useSession'
import { fetchLastMatch, getHeroList } from '../../lib/opendota'

const LOSS_REASONS = [
  'Team Gap',
  'Bad Draft',
  'My Mistakes',
  'Tilt',
  'Smurf/Griefer',
  'Late Game Outscaled',
  'Lost Lane Hard',
  'Unwinnable'
]

const DEATH_PATTERNS = [
  'Positioning',
  'Map Awareness',
  'Spell Usage',
  'Item Timing',
  'Dove Too Deep',
  'No Vision',
  'Got Ganked',
  'Teamfight Error'
]

export default function QuickAddForm() {
  const navigate = useNavigate()
  const { matches, addMatch } = useMatches()
  const { settings } = useSettings()
  const { activeSession, updateSessionStats } = useSession()

  const [loading, setLoading] = useState(false)
  const [fetchError, setFetchError] = useState(null)
  const [fetchedData, setFetchedData] = useState(null)
  const [showTiltWarning, setShowTiltWarning] = useState(false)
  const [acknowledgedTilt, setAcknowledgedTilt] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    // Auto-filled from API
    match_id: null,
    hero_name: '',
    hero_id: null,
    result: '',
    kills: 0,
    deaths: 0,
    assists: 0,
    gpm: null,
    xpm: null,
    duration_minutes: 0,
    side: '',
    party_size: null,
    role: '',
    date: new Date().toISOString().split('T')[0],
    day_of_week: new Date().toLocaleDateString('en-US', { weekday: 'short' }),

    // Manual input
    mmr_change: 30,
    cs_10min: null,
    cs_15min: null,
    key_item_timing: null,
    warmed_up: false,
    session_game_num: 1,
    tilt_level: 2,
    loss_reason: '',
    death_pattern: '',
    notes: '',
    played_after_tilt_warning: false
  })

  // Check for tilt warning based on current session
  useEffect(() => {
    if (!activeSession) return

    // Get matches from current session
    const sessionMatches = matches.filter(m => m.session_id === activeSession.id)

    // Count consecutive losses
    let consecutiveLosses = 0
    for (const match of sessionMatches) {
      if (match.result === 'L') consecutiveLosses++
      else break
    }

    const lossThreshold = settings?.loss_threshold || 2
    if (consecutiveLosses >= lossThreshold) {
      setShowTiltWarning(true)
    }

    // Set session game number
    const sessionNum = (activeSession.games_played || 0) + 1
    setFormData(prev => ({ ...prev, session_game_num: sessionNum }))
  }, [matches, settings, activeSession])

  const handleFetchLastMatch = async () => {
    const accountId = settings?.steam_account_id || 847681137
    setLoading(true)
    setFetchError(null)

    try {
      const match = await fetchLastMatch(accountId)
      if (!match) {
        setFetchError('No recent ranked match found')
        return
      }

      // Check if this match is already in the database
      const exists = matches.some(m => m.match_id === match.match_id)
      if (exists) {
        setFetchError('This match is already recorded')
        return
      }

      setFetchedData(match)
      setFormData(prev => ({
        ...prev,
        match_id: match.match_id,
        hero_name: match.hero_name,
        hero_id: match.hero_id,
        result: match.result,
        kills: match.kills,
        deaths: match.deaths,
        assists: match.assists,
        gpm: match.gpm,
        xpm: match.xpm,
        duration_minutes: match.duration_minutes,
        side: match.side,
        party_size: match.party_size,
        role: match.role,
        date: match.date,
        day_of_week: match.day_of_week,
        mmr_change: match.result === 'W' ? 30 : -30
      }))
    } catch (err) {
      setFetchError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Check if acknowledging tilt warning
    if (showTiltWarning && !acknowledgedTilt) {
      setAcknowledgedTilt(true)
      setFormData(prev => ({ ...prev, played_after_tilt_warning: true }))
      return
    }

    try {
      const matchData = {
        ...formData,
        session_id: activeSession?.id || null,
        cs_10min: formData.cs_10min ? parseInt(formData.cs_10min) : null,
        cs_15min: formData.cs_15min ? parseInt(formData.cs_15min) : null,
        key_item_timing: formData.key_item_timing ? parseInt(formData.key_item_timing) : null
      }

      await addMatch(matchData)

      // Update session stats if we have an active session
      if (activeSession) {
        await updateSessionStats(formData.result, parseInt(formData.mmr_change) || 0)
      }

      navigate('/')
    } catch (err) {
      setFetchError(err.message)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  // Tilt warning modal
  if (showTiltWarning && !acknowledgedTilt) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="alert alert-error shadow-lg">
          <div className="flex flex-col w-full text-center">
            <span className="text-5xl mb-4">🛑</span>
            <h2 className="text-2xl font-bold mb-2">STOP PLAYING!</h2>
            <p className="mb-4">
              You've lost 2+ games in a row. Take a break.
            </p>
            <p className="text-sm opacity-80 mb-6">
              Your win rate after ignoring this warning: probably terrible.<br />
              Every game you play now is likely another -30 MMR.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => navigate('/')}
                className="btn btn-outline btn-lg"
              >
                You're right, I'll take a break
              </button>
              <button
                onClick={() => setAcknowledgedTilt(true)}
                className="btn btn-ghost btn-sm opacity-60"
              >
                I understand the risk, add match anyway
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Add Match</h1>

      {/* No Active Session Warning */}
      {!activeSession && (
        <div className="alert alert-warning mb-6">
          <span className="text-xl">📝</span>
          <div className="flex-1">
            <div className="font-bold">No active session</div>
            <div className="text-sm">Start a session on the Dashboard to track your games properly.</div>
          </div>
          <Link to="/" className="btn btn-sm btn-ghost">
            Go to Dashboard
          </Link>
        </div>
      )}

      {/* Quick Add Button */}
      {!fetchedData && (
        <div className="card bg-base-200 shadow-xl mb-6">
          <div className="card-body text-center">
            <h2 className="card-title justify-center text-xl mb-4">Quick Add Last Match</h2>
            <p className="text-base-content/60 mb-4">
              Fetch your most recent ranked match from OpenDota
            </p>
            <button
              onClick={handleFetchLastMatch}
              disabled={loading}
              className="btn btn-primary btn-lg"
            >
              {loading ? (
                <span className="loading loading-spinner"></span>
              ) : (
                'Fetch Last Match'
              )}
            </button>
            {fetchError && (
              <div className="alert alert-warning mt-4">
                <span>{fetchError}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Match Form */}
      {fetchedData && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Fetched Match Info */}
          <div className="card bg-base-200">
            <div className="card-body">
              <h3 className="font-semibold mb-2">Match Fetched</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-base-content/60">Hero:</span>
                  <div className="font-bold">{formData.hero_name}</div>
                </div>
                <div>
                  <span className="text-base-content/60">Result:</span>
                  <div className={`font-bold ${formData.result === 'W' ? 'text-success' : 'text-error'}`}>
                    {formData.result === 'W' ? 'Victory' : 'Defeat'}
                  </div>
                </div>
                <div>
                  <span className="text-base-content/60">K/D/A:</span>
                  <div className="font-bold">{formData.kills}/{formData.deaths}/{formData.assists}</div>
                </div>
                <div>
                  <span className="text-base-content/60">Duration:</span>
                  <div className="font-bold">{formData.duration_minutes} min</div>
                </div>
                <div>
                  <span className="text-base-content/60">GPM:</span>
                  <div className="font-bold">{formData.gpm || 'N/A'}</div>
                </div>
                <div>
                  <span className="text-base-content/60">XPM:</span>
                  <div className="font-bold">{formData.xpm || 'N/A'}</div>
                </div>
                <div>
                  <span className="text-base-content/60">Side:</span>
                  <div className="font-bold">{formData.side}</div>
                </div>
                <div>
                  <span className="text-base-content/60">Match ID:</span>
                  <div className="font-bold text-xs">{formData.match_id}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Manual Input Fields */}
          <div className="card bg-base-200">
            <div className="card-body">
              <h3 className="font-semibold mb-4">Complete Your Entry</h3>

              {/* MMR Change */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">MMR Change</span>
                </label>
                <div className="join">
                  <button
                    type="button"
                    className={`btn join-item ${formData.mmr_change > 0 ? 'btn-success' : ''}`}
                    onClick={() => setFormData(prev => ({ ...prev, mmr_change: 30 }))}
                  >
                    +30
                  </button>
                  <button
                    type="button"
                    className={`btn join-item ${formData.mmr_change < 0 ? 'btn-error' : ''}`}
                    onClick={() => setFormData(prev => ({ ...prev, mmr_change: -30 }))}
                  >
                    -30
                  </button>
                  <input
                    type="number"
                    name="mmr_change"
                    value={formData.mmr_change}
                    onChange={handleChange}
                    className="input input-bordered join-item w-24"
                  />
                </div>
              </div>

              {/* CS Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">CS @10min</span>
                  </label>
                  <input
                    type="number"
                    name="cs_10min"
                    value={formData.cs_10min || ''}
                    onChange={handleChange}
                    placeholder="Optional"
                    className="input input-bordered"
                  />
                </div>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">CS @15min</span>
                  </label>
                  <input
                    type="number"
                    name="cs_15min"
                    value={formData.cs_15min || ''}
                    onChange={handleChange}
                    placeholder="Optional"
                    className="input input-bordered"
                  />
                </div>
              </div>

              {/* Key Item Timing */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Key Item Timing (Blink/BKB/etc) - minutes</span>
                </label>
                <input
                  type="number"
                  name="key_item_timing"
                  value={formData.key_item_timing || ''}
                  onChange={handleChange}
                  placeholder="e.g., 12 for 12-minute Blink"
                  className="input input-bordered"
                />
              </div>

              {/* Warmed Up */}
              <div className="form-control">
                <label className="label cursor-pointer justify-start gap-4">
                  <input
                    type="checkbox"
                    name="warmed_up"
                    checked={formData.warmed_up}
                    onChange={handleChange}
                    className="checkbox checkbox-primary"
                  />
                  <span className="label-text">Did you warm up before this session?</span>
                </label>
              </div>

              {/* Tilt Level */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Tilt Level (1 = zen, 5 = tilted)</span>
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map(level => (
                    <button
                      key={level}
                      type="button"
                      className={`btn flex-1 ${
                        formData.tilt_level === level
                          ? level <= 2 ? 'btn-success' :
                            level === 3 ? 'btn-warning' : 'btn-error'
                          : 'btn-ghost'
                      }`}
                      onClick={() => setFormData(prev => ({ ...prev, tilt_level: level }))}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Loss Reason (only show for losses) */}
              {formData.result === 'L' && (
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Loss Reason</span>
                  </label>
                  <select
                    name="loss_reason"
                    value={formData.loss_reason}
                    onChange={handleChange}
                    className="select select-bordered"
                  >
                    <option value="">Select reason...</option>
                    {LOSS_REASONS.map(reason => (
                      <option key={reason} value={reason}>{reason}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Death Pattern */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Primary Death Pattern</span>
                </label>
                <select
                  name="death_pattern"
                  value={formData.death_pattern}
                  onChange={handleChange}
                  className="select select-bordered"
                >
                  <option value="">Select pattern...</option>
                  {DEATH_PATTERNS.map(pattern => (
                    <option key={pattern} value={pattern}>{pattern}</option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Notes</span>
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="What did you learn from this game?"
                  className="textarea textarea-bordered h-24"
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn btn-ghost flex-1"
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary flex-1">
              Save Match
            </button>
          </div>
        </form>
      )}

      {/* Additional Options */}
      <div className="text-center mt-6 space-y-2">
        <div>
          <button
            onClick={() => setFetchedData({ manual: true })}
            className="btn btn-ghost btn-sm"
          >
            Or enter manually
          </button>
        </div>
        <div>
          <Link to="/import" className="btn btn-ghost btn-sm">
            Import multiple matches →
          </Link>
        </div>
      </div>
    </div>
  )
}

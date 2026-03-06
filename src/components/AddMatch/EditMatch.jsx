import { useState, useEffect } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { useMatches } from '../../hooks/useMatches'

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

export default function EditMatch() {
  const navigate = useNavigate()
  const { matchId } = useParams()
  const { matches, updateMatch, loading: matchesLoading } = useMatches()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [formData, setFormData] = useState(null)

  // Find the match to edit
  useEffect(() => {
    if (!matchesLoading && matches.length > 0) {
      const match = matches.find(m => m.id === matchId)
      if (match) {
        setFormData({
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
          mmr_change: match.mmr_change || 0,
          cs_10min: match.cs_10min,
          cs_15min: match.cs_15min,
          key_item_timing: match.key_item_timing,
          warmed_up: match.warmed_up || false,
          session_game_num: match.session_game_num || 1,
          tilt_level: match.tilt_level || 2,
          loss_reason: match.loss_reason || '',
          death_pattern: match.death_pattern || '',
          notes: match.notes || ''
        })
      } else {
        setError('Match not found')
      }
    }
  }, [matchId, matches, matchesLoading])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await updateMatch(matchId, {
        mmr_change: parseInt(formData.mmr_change) || 0,
        cs_10min: formData.cs_10min ? parseInt(formData.cs_10min) : null,
        cs_15min: formData.cs_15min ? parseInt(formData.cs_15min) : null,
        key_item_timing: formData.key_item_timing ? parseInt(formData.key_item_timing) : null,
        warmed_up: formData.warmed_up,
        tilt_level: formData.tilt_level,
        loss_reason: formData.loss_reason,
        death_pattern: formData.death_pattern,
        notes: formData.notes
      })
      navigate('/matches')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  if (matchesLoading || !formData) {
    return (
      <div className="flex justify-center items-center min-h-[50vh]">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    )
  }

  if (error && !formData) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
        <Link to="/matches" className="btn btn-ghost mt-4">
          ← Back to Matches
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/matches" className="btn btn-ghost btn-sm">
          ← Back
        </Link>
        <h1 className="text-2xl font-bold">Edit Match</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Match Info (Read-only) */}
        <div className="dota-card p-4">
          <h3 className="font-semibold mb-3 text-base-content/60">Match Details (Read-only)</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-base-content/60">Hero</span>
              <div className="font-bold text-lg">{formData.hero_name}</div>
            </div>
            <div>
              <span className="text-base-content/60">Result</span>
              <div className={`font-bold text-lg ${formData.result === 'W' ? 'radiant-text' : 'dire-text'}`}>
                {formData.result === 'W' ? 'Victory' : 'Defeat'}
              </div>
            </div>
            <div>
              <span className="text-base-content/60">K/D/A</span>
              <div className="font-bold text-lg">{formData.kills}/{formData.deaths}/{formData.assists}</div>
            </div>
            <div>
              <span className="text-base-content/60">Duration</span>
              <div className="font-bold text-lg">{formData.duration_minutes} min</div>
            </div>
            <div>
              <span className="text-base-content/60">GPM / XPM</span>
              <div className="font-medium">{formData.gpm || '-'} / {formData.xpm || '-'}</div>
            </div>
            <div>
              <span className="text-base-content/60">Side</span>
              <div className="font-medium">{formData.side}</div>
            </div>
            <div>
              <span className="text-base-content/60">Role</span>
              <div className="font-medium capitalize">{formData.role}</div>
            </div>
            <div>
              <span className="text-base-content/60">Date</span>
              <div className="font-medium">{formData.date}</div>
            </div>
          </div>
          {formData.match_id && (
            <div className="mt-3 pt-3 border-t border-base-content/10">
              <a
                href={`https://www.opendota.com/matches/${formData.match_id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                View on OpenDota →
              </a>
            </div>
          )}
        </div>

        {/* Editable Fields */}
        <div className="dota-card p-6 space-y-6">
          <h3 className="font-semibold">Edit Your Analysis</h3>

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

          {/* Loss Reason (only for losses) */}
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
              <span className="label-text">Warmed up before this session?</span>
            </label>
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

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        )}

        {/* Submit */}
        <div className="flex gap-4">
          <Link to="/matches" className="btn btn-ghost flex-1">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="dota-btn-primary px-6 py-3 rounded flex-1 font-bold"
          >
            {loading ? (
              <span className="loading loading-spinner"></span>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

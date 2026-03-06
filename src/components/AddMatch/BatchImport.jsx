import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMatches, useSettings } from '../../hooks/useMatches'
import { useSession } from '../../hooks/useSession'
import { fetchRecentMatches } from '../../lib/opendota'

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

export default function BatchImport() {
  const navigate = useNavigate()
  const { matches, addMatch } = useMatches()
  const { settings } = useSettings()
  const { activeSession, updateSessionStats } = useSession()

  const [step, setStep] = useState('fetch') // 'fetch', 'select', 'review'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [fetchedMatches, setFetchedMatches] = useState([])
  const [selectedMatches, setSelectedMatches] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [matchLimit, setMatchLimit] = useState(10)
  const [savedCount, setSavedCount] = useState(0)

  // Form data for current match being reviewed
  const [formData, setFormData] = useState({
    mmr_change: 30,
    cs_10min: null,
    cs_15min: null,
    key_item_timing: null,
    warmed_up: false,
    tilt_level: 2,
    loss_reason: '',
    death_pattern: '',
    notes: ''
  })

  const handleFetchMatches = async () => {
    const accountId = settings?.steam_account_id || 847681137
    setLoading(true)
    setError(null)

    try {
      const recentMatches = await fetchRecentMatches(accountId, matchLimit)

      // Filter out already imported matches
      const existingIds = new Set(matches.map(m => m.match_id))
      const newMatches = recentMatches.filter(m => !existingIds.has(m.match_id))

      if (newMatches.length === 0) {
        setError('All recent matches are already imported!')
        return
      }

      setFetchedMatches(newMatches)
      setStep('select')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleMatchSelection = (matchId) => {
    setSelectedMatches(prev => {
      if (prev.includes(matchId)) {
        return prev.filter(id => id !== matchId)
      } else {
        return [...prev, matchId]
      }
    })
  }

  const selectAll = () => {
    setSelectedMatches(fetchedMatches.map(m => m.match_id))
  }

  const deselectAll = () => {
    setSelectedMatches([])
  }

  const startReview = () => {
    if (selectedMatches.length === 0) {
      setError('Please select at least one match to import')
      return
    }
    setCurrentIndex(0)
    initFormForMatch(0)
    setStep('review')
  }

  const handleSkipAllAndImport = async () => {
    if (selectedMatches.length === 0) {
      setError('Please select at least one match to import')
      return
    }
    setLoading(true)
    setError(null)

    const toImport = fetchedMatches.filter(m => selectedMatches.includes(m.match_id))
    let saved = 0

    let skipped = 0

    for (const match of toImport) {
      const matchData = {
        ...match,
        mmr_change: match.result === 'W' ? 30 : -30,
        cs_10min: null,
        cs_15min: null,
        key_item_timing: null,
        warmed_up: false,
        tilt_level: 2,
        loss_reason: '',
        death_pattern: '',
        notes: '',
        session_id: activeSession?.id || null,
        session_game_num: 1,
        played_after_tilt_warning: false
      }
      try {
        await addMatch(matchData)
        saved++
      } catch (err) {
        // Skip duplicates, keep going
        if (err.message?.includes('duplicate') || err.message?.includes('unique')) {
          skipped++
        } else {
          setError(`Imported ${saved}, skipped ${skipped}. Error: ${err.message}`)
          setLoading(false)
          return
        }
      }
      setSavedCount(saved)
    }

    setLoading(false)
    if (skipped > 0) {
      setError(`Imported ${saved} matches, skipped ${skipped} duplicates.`)
    } else {
      navigate('/')
    }
  }

  const initFormForMatch = (index) => {
    const matchesToReview = fetchedMatches.filter(m => selectedMatches.includes(m.match_id))
    const match = matchesToReview[index]
    if (match) {
      setFormData({
        mmr_change: match.result === 'W' ? 30 : -30,
        cs_10min: null,
        cs_15min: null,
        key_item_timing: null,
        warmed_up: false,
        tilt_level: 2,
        loss_reason: '',
        death_pattern: '',
        notes: ''
      })
    }
  }

  const getCurrentMatch = () => {
    const matchesToReview = fetchedMatches.filter(m => selectedMatches.includes(m.match_id))
    return matchesToReview[currentIndex]
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  const handleSaveAndNext = async () => {
    const currentMatch = getCurrentMatch()
    if (!currentMatch) return

    setLoading(true)
    try {
      const matchData = {
        ...currentMatch,
        ...formData,
        session_id: activeSession?.id || null,
        session_game_num: 1, // For batch imports, we don't track session game number
        played_after_tilt_warning: false,
        cs_10min: formData.cs_10min ? parseInt(formData.cs_10min) : null,
        cs_15min: formData.cs_15min ? parseInt(formData.cs_15min) : null,
        key_item_timing: formData.key_item_timing ? parseInt(formData.key_item_timing) : null
      }

      await addMatch(matchData)

      // Update session stats if active
      if (activeSession) {
        await updateSessionStats(currentMatch.result, parseInt(formData.mmr_change) || 0)
      }

      setSavedCount(prev => prev + 1)

      // Move to next match or finish
      const matchesToReview = fetchedMatches.filter(m => selectedMatches.includes(m.match_id))
      if (currentIndex < matchesToReview.length - 1) {
        setCurrentIndex(prev => prev + 1)
        initFormForMatch(currentIndex + 1)
      } else {
        // All done!
        navigate('/')
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSkip = () => {
    const matchesToReview = fetchedMatches.filter(m => selectedMatches.includes(m.match_id))
    if (currentIndex < matchesToReview.length - 1) {
      setCurrentIndex(prev => prev + 1)
      initFormForMatch(currentIndex + 1)
    } else {
      navigate('/')
    }
  }

  const matchesToReview = fetchedMatches.filter(m => selectedMatches.includes(m.match_id))
  const currentMatch = getCurrentMatch()

  // Step 1: Fetch matches
  if (step === 'fetch') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link to="/add" className="btn btn-ghost btn-sm">
            ← Back
          </Link>
          <h1 className="text-2xl font-bold">Import Recent Matches</h1>
        </div>

        <div className="dota-card p-6">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-4">Fetch Your Recent Matches</h2>
            <p className="text-base-content/60 mb-6">
              Fetch your last matches from OpenDota and import them one by one.
              You'll answer questions for each match before saving.
            </p>

            <div className="form-control max-w-xs mx-auto mb-6">
              <label className="label">
                <span className="label-text">Number of matches to fetch</span>
              </label>
              <select
                value={matchLimit}
                onChange={(e) => setMatchLimit(parseInt(e.target.value))}
                className="select select-bordered"
              >
                <option value={5}>Last 5 matches</option>
                <option value={10}>Last 10 matches</option>
                <option value={15}>Last 15 matches</option>
                <option value={20}>Last 20 matches</option>
                <option value={50}>Last 50 matches</option>
                <option value={100}>Last 100 matches</option>
              </select>
            </div>

            <button
              onClick={handleFetchMatches}
              disabled={loading}
              className="dota-btn-primary px-8 py-3 rounded text-lg font-bold"
            >
              {loading ? (
                <span className="loading loading-spinner"></span>
              ) : (
                'Fetch Matches'
              )}
            </button>

            {error && (
              <div className="alert alert-warning mt-4">
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Step 2: Select which matches to import
  if (step === 'select') {
    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => setStep('fetch')} className="btn btn-ghost btn-sm">
            ← Back
          </button>
          <h1 className="text-2xl font-bold">Select Matches to Import</h1>
        </div>

        <div className="dota-card p-4 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-base-content/60">
              {fetchedMatches.length} new matches found • {selectedMatches.length} selected
            </span>
            <div className="flex gap-2">
              <button onClick={selectAll} className="btn btn-ghost btn-sm">
                Select All
              </button>
              <button onClick={deselectAll} className="btn btn-ghost btn-sm">
                Deselect All
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-2 mb-6">
          {fetchedMatches.map((match) => (
            <div
              key={match.match_id}
              onClick={() => toggleMatchSelection(match.match_id)}
              className={`dota-card p-4 cursor-pointer transition-all ${
                selectedMatches.includes(match.match_id)
                  ? 'border-primary bg-primary/10'
                  : 'hover:border-base-content/30'
              }`}
            >
              <div className="flex items-center gap-4">
                <input
                  type="checkbox"
                  checked={selectedMatches.includes(match.match_id)}
                  onChange={() => {}}
                  className="checkbox checkbox-primary"
                />
                <div className="flex-1 grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
                  <div>
                    <span className="text-base-content/60 text-xs">Hero</span>
                    <div className="font-medium">{match.hero_name}</div>
                  </div>
                  <div>
                    <span className="text-base-content/60 text-xs">Result</span>
                    <div className={`font-bold ${match.result === 'W' ? 'radiant-text' : 'dire-text'}`}>
                      {match.result === 'W' ? 'Win' : 'Loss'}
                    </div>
                  </div>
                  <div>
                    <span className="text-base-content/60 text-xs">K/D/A</span>
                    <div className="font-medium">{match.kills}/{match.deaths}/{match.assists}</div>
                  </div>
                  <div>
                    <span className="text-base-content/60 text-xs">Duration</span>
                    <div className="font-medium">{match.duration_minutes}min</div>
                  </div>
                  <div>
                    <span className="text-base-content/60 text-xs">Date</span>
                    <div className="font-medium">{match.date}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="alert alert-warning mb-4">
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="dota-card p-4 mb-4 text-center">
            <span className="loading loading-spinner loading-md mr-2"></span>
            Importing {savedCount}/{selectedMatches.length} matches...
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate('/')}
            className="btn btn-ghost flex-1"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleSkipAllAndImport}
            disabled={selectedMatches.length === 0 || loading}
            className="dota-btn px-6 py-3 rounded flex-1 font-bold"
          >
            Skip All & Import
          </button>
          <button
            onClick={startReview}
            disabled={selectedMatches.length === 0 || loading}
            className="dota-btn-primary px-6 py-3 rounded flex-1 font-bold"
          >
            Review Each Match →
          </button>
        </div>
      </div>
    )
  }

  // Step 3: Review each match and fill in details
  if (step === 'review' && currentMatch) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">
            Match {currentIndex + 1} of {matchesToReview.length}
          </h1>
          <div className="text-base-content/60">
            {savedCount} saved
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-base-300 rounded-full h-2 mb-6">
          <div
            className="h-2 rounded-full transition-all"
            style={{
              width: `${((currentIndex + 1) / matchesToReview.length) * 100}%`,
              background: 'linear-gradient(90deg, var(--dota-red-dark), var(--dota-red))'
            }}
          />
        </div>

        {/* Match Info */}
        <div className="dota-card p-4 mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-base-content/60">Hero</span>
              <div className="font-bold text-lg">{currentMatch.hero_name}</div>
            </div>
            <div>
              <span className="text-base-content/60">Result</span>
              <div className={`font-bold text-lg ${currentMatch.result === 'W' ? 'radiant-text' : 'dire-text'}`}>
                {currentMatch.result === 'W' ? 'Victory' : 'Defeat'}
              </div>
            </div>
            <div>
              <span className="text-base-content/60">K/D/A</span>
              <div className="font-bold text-lg">{currentMatch.kills}/{currentMatch.deaths}/{currentMatch.assists}</div>
            </div>
            <div>
              <span className="text-base-content/60">Duration</span>
              <div className="font-bold text-lg">{currentMatch.duration_minutes} min</div>
            </div>
            <div>
              <span className="text-base-content/60">GPM / XPM</span>
              <div className="font-medium">{currentMatch.gpm} / {currentMatch.xpm}</div>
            </div>
            <div>
              <span className="text-base-content/60">Side</span>
              <div className="font-medium">{currentMatch.side}</div>
            </div>
            <div>
              <span className="text-base-content/60">Role</span>
              <div className="font-medium capitalize">{currentMatch.role}</div>
            </div>
            <div>
              <span className="text-base-content/60">Date</span>
              <div className="font-medium">{currentMatch.date}</div>
            </div>
          </div>
        </div>

        {/* Form Fields */}
        <div className="dota-card p-6 space-y-6">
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
          {currentMatch.result === 'L' && (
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

          {/* CS Stats - Optional */}
          <div className="collapse collapse-arrow bg-base-300 rounded">
            <input type="checkbox" />
            <div className="collapse-title font-medium text-sm">
              Optional: CS & Item Timing
            </div>
            <div className="collapse-content">
              <div className="grid grid-cols-3 gap-4 pt-2">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text text-xs">CS @10min</span>
                  </label>
                  <input
                    type="number"
                    name="cs_10min"
                    value={formData.cs_10min || ''}
                    onChange={handleChange}
                    className="input input-bordered input-sm"
                  />
                </div>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text text-xs">CS @15min</span>
                  </label>
                  <input
                    type="number"
                    name="cs_15min"
                    value={formData.cs_15min || ''}
                    onChange={handleChange}
                    className="input input-bordered input-sm"
                  />
                </div>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text text-xs">Key Item (min)</span>
                  </label>
                  <input
                    type="number"
                    name="key_item_timing"
                    value={formData.key_item_timing || ''}
                    onChange={handleChange}
                    className="input input-bordered input-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">Notes (optional)</span>
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="What did you learn from this game?"
              className="textarea textarea-bordered h-20"
            />
          </div>
        </div>

        {error && (
          <div className="alert alert-error mt-4">
            <span>{error}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4 mt-6">
          <button
            onClick={handleSkip}
            className="btn btn-ghost flex-1"
          >
            Skip
          </button>
          <button
            onClick={handleSaveAndNext}
            disabled={loading}
            className="dota-btn-primary px-6 py-3 rounded flex-1 font-bold"
          >
            {loading ? (
              <span className="loading loading-spinner"></span>
            ) : currentIndex === matchesToReview.length - 1 ? (
              'Save & Finish'
            ) : (
              'Save & Next →'
            )}
          </button>
        </div>
      </div>
    )
  }

  return null
}

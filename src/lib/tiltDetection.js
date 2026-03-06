// Default values (can be overridden via settings)
const DEFAULT_SESSION_GAP_HOURS = 2
const DEFAULT_LOSS_THRESHOLD = 2

// Analyze session from matches
export function analyzeSession(matches, settings) {
  const safeSettings = settings || {}
  const sessionGapHours = safeSettings.session_gap_hours || DEFAULT_SESSION_GAP_HOURS
  const lossThreshold = safeSettings.loss_threshold || DEFAULT_LOSS_THRESHOLD

  if (!matches || matches.length === 0) {
    return {
      isNewSession: true,
      sessionGames: 0,
      consecutiveLosses: 0,
      tiltWarning: false,
      sessionMatches: [],
      lossThreshold
    }
  }

  // Sort by date descending (newest first)
  const sortedMatches = [...matches].sort((a, b) =>
    new Date(b.created_at || b.date) - new Date(a.created_at || a.date)
  )

  const now = new Date()
  const lastMatchTime = new Date(sortedMatches[0].created_at || sortedMatches[0].date)
  const hoursSinceLastMatch = (now - lastMatchTime) / (1000 * 60 * 60)

  // If more than sessionGapHours since last match, it's a new session
  if (hoursSinceLastMatch > sessionGapHours) {
    return {
      isNewSession: true,
      sessionGames: 0,
      consecutiveLosses: 0,
      tiltWarning: false,
      sessionMatches: [],
      lossThreshold
    }
  }

  // Find all matches in current session
  const sessionMatches = []
  let prevMatchTime = lastMatchTime

  for (const match of sortedMatches) {
    const matchTime = new Date(match.created_at || match.date)
    const hoursBetween = Math.abs(prevMatchTime - matchTime) / (1000 * 60 * 60)

    if (hoursBetween <= sessionGapHours) {
      sessionMatches.push(match)
      prevMatchTime = matchTime
    } else {
      break
    }
  }

  // Count consecutive losses at the end of session
  let consecutiveLosses = 0
  for (const match of sessionMatches) {
    if (match.result === 'L') {
      consecutiveLosses++
    } else {
      break
    }
  }

  return {
    isNewSession: false,
    sessionGames: sessionMatches.length,
    consecutiveLosses,
    tiltWarning: consecutiveLosses >= lossThreshold,
    sessionMatches,
    lossThreshold
  }
}

// Get next session game number
export function getNextSessionGameNumber(matches, settings) {
  const session = analyzeSession(matches, settings)
  return session.isNewSession ? 1 : session.sessionGames + 1
}

// Check if user should stop playing
export function shouldStopPlaying(matches, settings) {
  const session = analyzeSession(matches, settings)
  return {
    shouldStop: session.tiltWarning,
    consecutiveLosses: session.consecutiveLosses,
    sessionGames: session.sessionGames,
    lossThreshold: session.lossThreshold,
    message: session.tiltWarning
      ? `You've lost ${session.consecutiveLosses} games in a row. Take a break!`
      : null
  }
}

// Calculate tilt stats over all matches
export function calculateTiltStats(matches) {
  const safeMatches = matches || []
  // Games played after tilt warning
  const gamesAfterTilt = safeMatches.filter(m => m.played_after_tilt_warning)
  const winsAfterTilt = gamesAfterTilt.filter(m => m.result === 'W').length
  const lossesAfterTilt = gamesAfterTilt.filter(m => m.result === 'L').length

  // Win rate at each tilt level
  const tiltLevelStats = {}
  for (let level = 1; level <= 5; level++) {
    const levelMatches = safeMatches.filter(m => m.tilt_level === level)
    const wins = levelMatches.filter(m => m.result === 'W').length
    tiltLevelStats[level] = {
      games: levelMatches.length,
      wins,
      losses: levelMatches.length - wins,
      winRate: levelMatches.length > 0 ? Math.round((wins / levelMatches.length) * 100) : 0
    }
  }

  // MMR thrown by playing after tilt warning
  const mmrThrown = gamesAfterTilt.reduce((sum, m) => {
    return sum + (m.result === 'L' ? -30 : 30)
  }, 0)

  return {
    gamesAfterTilt: gamesAfterTilt.length,
    winsAfterTilt,
    lossesAfterTilt,
    winRateAfterTilt: gamesAfterTilt.length > 0
      ? Math.round((winsAfterTilt / gamesAfterTilt.length) * 100)
      : 0,
    mmrThrown: Math.abs(mmrThrown),
    tiltLevelStats
  }
}

// Check if session exceeds recommended limit
export function checkSessionFatigue(matches, settings) {
  const safeSettings = settings || {}
  const limit = safeSettings.session_fatigue_limit || 4
  const session = analyzeSession(matches, settings)
  return {
    isFatigued: session.sessionGames >= limit,
    gamesPlayed: session.sessionGames,
    limit,
    message: session.sessionGames >= limit
      ? `You've played ${session.sessionGames} games this session. Consider taking a break to avoid fatigue.`
      : null
  }
}

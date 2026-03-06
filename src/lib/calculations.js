// Calculate overall stats from matches
export function calculateOverallStats(matches, settings) {
  const safeSettings = settings || {}
  if (!matches || matches.length === 0) {
    return {
      totalGames: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      currentMmr: safeSettings.starting_mmr || 3000,
      mmrChange: 0,
      avgDeaths: 0,
      avgDeathsWins: 0,
      avgDeathsLosses: 0,
      avgGpm: 0,
      avgKda: 0
    }
  }

  const wins = matches.filter(m => m.result === 'W').length
  const losses = matches.filter(m => m.result === 'L').length
  const totalGames = wins + losses

  const winMatches = matches.filter(m => m.result === 'W')
  const lossMatches = matches.filter(m => m.result === 'L')

  const avgDeaths = matches.reduce((sum, m) => sum + (m.deaths || 0), 0) / totalGames
  const avgDeathsWins = winMatches.length > 0
    ? winMatches.reduce((sum, m) => sum + (m.deaths || 0), 0) / winMatches.length
    : 0
  const avgDeathsLosses = lossMatches.length > 0
    ? lossMatches.reduce((sum, m) => sum + (m.deaths || 0), 0) / lossMatches.length
    : 0

  const avgGpm = matches.reduce((sum, m) => sum + (m.gpm || 0), 0) / totalGames

  // Calculate KDA: (K+A) / max(D, 1)
  const avgKda = matches.reduce((sum, m) => {
    const k = m.kills || 0
    const d = Math.max(m.deaths || 1, 1)
    const a = m.assists || 0
    return sum + (k + a) / d
  }, 0) / totalGames

  // Calculate MMR from match history
  const mmrChange = matches.reduce((sum, m) => sum + (m.mmr_change || 0), 0)
  const startingMmr = safeSettings.starting_mmr || 3000
  const currentMmr = startingMmr + mmrChange

  return {
    totalGames,
    wins,
    losses,
    winRate: totalGames > 0 ? (wins / totalGames) * 100 : 0,
    currentMmr,
    mmrChange,
    avgDeaths: Math.round(avgDeaths * 10) / 10,
    avgDeathsWins: Math.round(avgDeathsWins * 10) / 10,
    avgDeathsLosses: Math.round(avgDeathsLosses * 10) / 10,
    avgGpm: Math.round(avgGpm),
    avgKda: Math.round(avgKda * 100) / 100
  }
}

// Calculate hero stats
export function calculateHeroStats(matches) {
  const heroMap = {}

  for (const match of matches) {
    const hero = match.hero_name
    if (!heroMap[hero]) {
      heroMap[hero] = {
        hero,
        games: 0,
        wins: 0,
        losses: 0,
        totalDeaths: 0,
        totalKills: 0,
        totalAssists: 0
      }
    }
    heroMap[hero].games++
    if (match.result === 'W') {
      heroMap[hero].wins++
    } else {
      heroMap[hero].losses++
    }
    heroMap[hero].totalDeaths += match.deaths || 0
    heroMap[hero].totalKills += match.kills || 0
    heroMap[hero].totalAssists += match.assists || 0
  }

  return Object.values(heroMap)
    .map(h => ({
      ...h,
      winRate: h.games > 0 ? Math.round((h.wins / h.games) * 100) : 0,
      avgDeaths: h.games > 0 ? Math.round((h.totalDeaths / h.games) * 10) / 10 : 0,
      avgKda: h.games > 0
        ? Math.round(((h.totalKills + h.totalAssists) / Math.max(h.totalDeaths, 1)) * 100) / 100
        : 0
    }))
    .sort((a, b) => b.games - a.games)
}

// Calculate discipline metrics
export function calculateDisciplineMetrics(matches) {
  const withWarmup = matches.filter(m => m.warmed_up)
  const withoutWarmup = matches.filter(m => !m.warmed_up)

  const warmupWins = withWarmup.filter(m => m.result === 'W').length
  const noWarmupWins = withoutWarmup.filter(m => m.result === 'W').length

  // Tilt analysis by level
  const tiltLevels = [1, 2, 3, 4, 5].map(level => {
    const levelMatches = matches.filter(m => m.tilt_level === level)
    const wins = levelMatches.filter(m => m.result === 'W').length
    return {
      level,
      games: levelMatches.length,
      winRate: levelMatches.length > 0 ? Math.round((wins / levelMatches.length) * 100) : 0
    }
  })

  // Avg tilt for wins vs losses
  const winMatches = matches.filter(m => m.result === 'W' && m.tilt_level)
  const lossMatches = matches.filter(m => m.result === 'L' && m.tilt_level)
  const avgTiltWins = winMatches.length > 0
    ? winMatches.reduce((sum, m) => sum + m.tilt_level, 0) / winMatches.length
    : 0
  const avgTiltLosses = lossMatches.length > 0
    ? lossMatches.reduce((sum, m) => sum + m.tilt_level, 0) / lossMatches.length
    : 0

  // Games after tilt warning
  const gamesAfterTilt = matches.filter(m => m.played_after_tilt_warning)
  const tiltWarningWins = gamesAfterTilt.filter(m => m.result === 'W').length

  return {
    warmup: {
      withWarmup: withWarmup.length,
      withoutWarmup: withoutWarmup.length,
      warmupWinRate: withWarmup.length > 0 ? Math.round((warmupWins / withWarmup.length) * 100) : 0,
      noWarmupWinRate: withoutWarmup.length > 0 ? Math.round((noWarmupWins / withoutWarmup.length) * 100) : 0
    },
    tilt: {
      levels: tiltLevels,
      avgTiltWins: Math.round(avgTiltWins * 10) / 10,
      avgTiltLosses: Math.round(avgTiltLosses * 10) / 10
    },
    afterTiltWarning: {
      games: gamesAfterTilt.length,
      winRate: gamesAfterTilt.length > 0
        ? Math.round((tiltWarningWins / gamesAfterTilt.length) * 100)
        : 0,
      mmrThrown: gamesAfterTilt.reduce((sum, m) => sum + (m.result === 'L' ? 30 : -30), 0)
    }
  }
}

// Calculate loss breakdown
export function calculateLossBreakdown(matches) {
  const losses = matches.filter(m => m.result === 'L')
  const reasons = {}

  for (const match of losses) {
    const reason = match.loss_reason || 'Not specified'
    reasons[reason] = (reasons[reason] || 0) + 1
  }

  const controllableReasons = ['My Mistakes', 'Tilt']
  const controllable = losses.filter(m => controllableReasons.includes(m.loss_reason)).length

  return {
    total: losses.length,
    breakdown: Object.entries(reasons)
      .map(([reason, count]) => ({
        reason,
        count,
        percentage: losses.length > 0 ? Math.round((count / losses.length) * 100) : 0
      }))
      .sort((a, b) => b.count - a.count),
    controllablePercentage: losses.length > 0 ? Math.round((controllable / losses.length) * 100) : 0
  }
}

// Calculate death pattern breakdown
export function calculateDeathPatterns(matches) {
  const patterns = {}

  for (const match of matches) {
    if (match.death_pattern) {
      patterns[match.death_pattern] = (patterns[match.death_pattern] || 0) + 1
    }
  }

  const total = Object.values(patterns).reduce((sum, c) => sum + c, 0)

  return Object.entries(patterns)
    .map(([pattern, count]) => ({
      pattern,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)
}

// Calculate climbing projection
export function calculateClimbingProjection(matches, settings) {
  const safeSettings = settings || {}
  const startingMmr = safeSettings.starting_mmr || 3000
  const targetMmr = safeSettings.target_mmr || 4000
  const gamesPerMonth = (safeSettings.games_per_week_target || 6) * 4

  const totalGames = matches.length
  const wins = matches.filter(m => m.result === 'W').length
  const winRate = totalGames > 0 ? wins / totalGames : 0.5

  const mmrChange = matches.reduce((sum, m) => sum + (m.mmr_change || 0), 0)
  const currentMmr = startingMmr + mmrChange

  // Net MMR per month at current win rate
  // (winRate * gamesPerMonth * 30) - ((1 - winRate) * gamesPerMonth * 30)
  // = gamesPerMonth * 30 * (2 * winRate - 1)
  const netMmrPerMonth = Math.round(gamesPerMonth * 30 * (2 * winRate - 1))

  const mmrToTarget = targetMmr - currentMmr
  const monthsToTarget = netMmrPerMonth > 0
    ? Math.ceil(mmrToTarget / netMmrPerMonth)
    : Infinity

  // What win rate needed to reach target in 6 months
  const mmrNeeded = mmrToTarget
  const gamesIn6Months = gamesPerMonth * 6
  // wins * 30 - losses * 30 = mmrNeeded
  // wins - losses = mmrNeeded / 30
  // wins + losses = gamesIn6Months
  // 2 * wins = gamesIn6Months + mmrNeeded / 30
  const winsNeeded = (gamesIn6Months + mmrNeeded / 30) / 2
  const winRateNeeded = gamesIn6Months > 0 ? (winsNeeded / gamesIn6Months) * 100 : 50

  return {
    currentMmr,
    startingMmr,
    targetMmr,
    mmrChange,
    winRate: Math.round(winRate * 100),
    netMmrPerMonth,
    monthsToTarget: monthsToTarget === Infinity ? 'Never' : monthsToTarget,
    winRateNeededFor6Months: Math.round(winRateNeeded),
    progress: Math.round(((currentMmr - startingMmr) / (targetMmr - startingMmr)) * 100)
  }
}

// Calculate weekly stats
export function calculateWeeklyStats(matches) {
  const weeks = {}

  for (const match of matches) {
    const date = new Date(match.date || match.created_at)
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - date.getDay()) // Start of week (Sunday)
    const weekKey = weekStart.toISOString().split('T')[0]

    if (!weeks[weekKey]) {
      weeks[weekKey] = {
        weekStart: weekKey,
        matches: []
      }
    }
    weeks[weekKey].matches.push(match)
  }

  return Object.values(weeks)
    .map(week => {
      const wins = week.matches.filter(m => m.result === 'W').length
      const losses = week.matches.filter(m => m.result === 'L').length
      const mmrChange = week.matches.reduce((sum, m) => sum + (m.mmr_change || 0), 0)
      const avgDeaths = week.matches.reduce((sum, m) => sum + (m.deaths || 0), 0) / week.matches.length
      const warmedUp = week.matches.filter(m => m.warmed_up).length
      const heroCount = {}
      week.matches.forEach(m => {
        heroCount[m.hero_name] = (heroCount[m.hero_name] || 0) + 1
      })
      const topHero = Object.entries(heroCount)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A'

      return {
        weekStart: week.weekStart,
        games: week.matches.length,
        wins,
        losses,
        winRate: week.matches.length > 0 ? Math.round((wins / week.matches.length) * 100) : 0,
        mmrChange,
        avgDeaths: Math.round(avgDeaths * 10) / 10,
        warmedUpPct: week.matches.length > 0 ? Math.round((warmedUp / week.matches.length) * 100) : 0,
        topHero
      }
    })
    .sort((a, b) => new Date(b.weekStart) - new Date(a.weekStart))
}

// Get this week's and this month's progress
export function getProgressStats(matches, settings) {
  const safeSettings = settings || {}
  const now = new Date()
  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())
  startOfWeek.setHours(0, 0, 0, 0)

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const thisWeekMatches = matches.filter(m => {
    const date = new Date(m.date || m.created_at)
    return date >= startOfWeek
  })

  const thisMonthMatches = matches.filter(m => {
    const date = new Date(m.date || m.created_at)
    return date >= startOfMonth
  })

  const weekTarget = safeSettings.games_per_week_target || 6
  const monthTarget = weekTarget * 4

  return {
    week: {
      games: thisWeekMatches.length,
      target: weekTarget,
      wins: thisWeekMatches.filter(m => m.result === 'W').length,
      losses: thisWeekMatches.filter(m => m.result === 'L').length,
      mmrChange: thisWeekMatches.reduce((sum, m) => sum + (m.mmr_change || 0), 0)
    },
    month: {
      games: thisMonthMatches.length,
      target: monthTarget,
      wins: thisMonthMatches.filter(m => m.result === 'W').length,
      losses: thisMonthMatches.filter(m => m.result === 'L').length,
      mmrChange: thisMonthMatches.reduce((sum, m) => sum + (m.mmr_change || 0), 0)
    }
  }
}

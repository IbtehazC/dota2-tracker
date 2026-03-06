import { createClient } from '@supabase/supabase-js'

// You'll need to create a Supabase project and add these values
// For now, we'll use localStorage as a fallback
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null

// Local storage fallback when Supabase isn't configured
const STORAGE_KEY = 'dota2_tracker_data'

const getStoredData = () => {
  const data = localStorage.getItem(STORAGE_KEY)
  return data ? JSON.parse(data) : { matches: [], settings: null, sessions: [] }
}

const setStoredData = (data) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

// Database operations with localStorage fallback
export const db = {
  // Matches
  async getMatches() {
    if (supabase) {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    }
    return getStoredData().matches
  },

  async addMatch(match) {
    if (supabase) {
      const { data, error } = await supabase
        .from('matches')
        .insert([match])
        .select()
        .single()
      if (error) throw error
      return data
    }
    const stored = getStoredData()
    const newMatch = {
      ...match,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    }
    stored.matches.unshift(newMatch)
    setStoredData(stored)
    return newMatch
  },

  async updateMatch(id, updates) {
    if (supabase) {
      const { data, error } = await supabase
        .from('matches')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    }
    const stored = getStoredData()
    const index = stored.matches.findIndex(m => m.id === id)
    if (index !== -1) {
      stored.matches[index] = { ...stored.matches[index], ...updates }
      setStoredData(stored)
      return stored.matches[index]
    }
    return null
  },

  async deleteMatch(id) {
    if (supabase) {
      const { error } = await supabase
        .from('matches')
        .delete()
        .eq('id', id)
      if (error) throw error
      return true
    }
    const stored = getStoredData()
    stored.matches = stored.matches.filter(m => m.id !== id)
    setStoredData(stored)
    return true
  },

  // Settings
  async getSettings() {
    if (supabase) {
      // RLS automatically filters by user_id
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .maybeSingle()
      if (error) throw error
      return data
    }
    return getStoredData().settings || {
      steam_account_id: null,
      starting_mmr: 3000,
      target_mmr: 4000,
      games_per_week_target: 6,
      session_gap_hours: 2,
      loss_threshold: 2,
      session_fatigue_limit: 4
    }
  },

  async saveSettings(settings) {
    if (supabase) {
      // Check if settings exist for current user
      const { data: existing } = await supabase
        .from('settings')
        .select('id')
        .maybeSingle()

      if (existing) {
        // Update existing settings
        const { data, error } = await supabase
          .from('settings')
          .update(settings)
          .eq('id', existing.id)
          .select()
          .single()
        if (error) throw error
        return data
      } else {
        // Insert new settings (user_id auto-set by trigger)
        const { data, error } = await supabase
          .from('settings')
          .insert([settings])
          .select()
          .single()
        if (error) throw error
        return data
      }
    }
    const stored = getStoredData()
    stored.settings = { ...stored.settings, ...settings }
    setStoredData(stored)
    return stored.settings
  },

  // Sessions
  async getCurrentSession() {
    const matches = await this.getMatches()
    if (matches.length === 0) return null

    const lastMatch = matches[0]
    const lastMatchTime = new Date(lastMatch.created_at)
    const now = new Date()
    const hoursSinceLastMatch = (now - lastMatchTime) / (1000 * 60 * 60)

    // If more than 2 hours since last match, it's a new session
    if (hoursSinceLastMatch > 2) {
      return {
        games_played: 0,
        wins: 0,
        losses: 0,
        consecutive_losses: 0,
        tilt_warning_triggered: false
      }
    }

    // Calculate current session stats
    let sessionMatches = []
    for (const match of matches) {
      const matchTime = new Date(match.created_at)
      const hoursBetween = (lastMatchTime - matchTime) / (1000 * 60 * 60)
      if (hoursBetween <= 2) {
        sessionMatches.push(match)
      } else {
        break
      }
    }

    const wins = sessionMatches.filter(m => m.result === 'W').length
    const losses = sessionMatches.filter(m => m.result === 'L').length

    // Count consecutive losses at end of session
    let consecutiveLosses = 0
    for (const match of sessionMatches) {
      if (match.result === 'L') {
        consecutiveLosses++
      } else {
        break
      }
    }

    return {
      games_played: sessionMatches.length,
      wins,
      losses,
      consecutive_losses: consecutiveLosses,
      tilt_warning_triggered: consecutiveLosses >= 2
    }
  },

  // Sessions (manual tracking)
  async getActiveSession() {
    if (supabase) {
      // RLS automatically filters by user_id
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .eq('is_active', true)
        .maybeSingle()
      if (error) throw error
      return data
    }
    const stored = getStoredData()
    return stored.sessions?.find(s => s.is_active) || null
  },

  async startSession() {
    const newSession = {
      started_at: new Date().toISOString(),
      ended_at: null,
      is_active: true,
      games_played: 0,
      wins: 0,
      losses: 0,
      mmr_change: 0,
      notes: ''
    }

    if (supabase) {
      // End any existing active sessions first
      await supabase
        .from('sessions')
        .update({ is_active: false, ended_at: new Date().toISOString() })
        .eq('is_active', true)

      const { data, error } = await supabase
        .from('sessions')
        .insert([newSession])
        .select()
        .single()
      if (error) throw error
      return data
    }

    const stored = getStoredData()
    // End any existing active sessions
    stored.sessions = (stored.sessions || []).map(s =>
      s.is_active ? { ...s, is_active: false, ended_at: new Date().toISOString() } : s
    )
    const session = { ...newSession, id: crypto.randomUUID(), created_at: new Date().toISOString() }
    stored.sessions = [session, ...(stored.sessions || [])]
    setStoredData(stored)
    return session
  },

  async endSession(sessionId, notes = '') {
    const endData = {
      is_active: false,
      ended_at: new Date().toISOString(),
      notes
    }

    if (supabase) {
      const { data, error } = await supabase
        .from('sessions')
        .update(endData)
        .eq('id', sessionId)
        .select()
        .single()
      if (error) throw error
      return data
    }

    const stored = getStoredData()
    const index = stored.sessions.findIndex(s => s.id === sessionId)
    if (index !== -1) {
      stored.sessions[index] = { ...stored.sessions[index], ...endData }
      setStoredData(stored)
      return stored.sessions[index]
    }
    return null
  },

  async updateSessionStats(sessionId, matchResult, mmrChange) {
    if (supabase) {
      // Get current session stats
      const { data: session, error: fetchError } = await supabase
        .from('sessions')
        .select('games_played, wins, losses, mmr_change')
        .eq('id', sessionId)
        .single()
      if (fetchError) throw fetchError

      const updates = {
        games_played: (session.games_played || 0) + 1,
        wins: (session.wins || 0) + (matchResult === 'W' ? 1 : 0),
        losses: (session.losses || 0) + (matchResult === 'L' ? 1 : 0),
        mmr_change: (session.mmr_change || 0) + (mmrChange || 0)
      }

      const { data, error } = await supabase
        .from('sessions')
        .update(updates)
        .eq('id', sessionId)
        .select()
        .single()
      if (error) throw error
      return data
    }

    const stored = getStoredData()
    const index = stored.sessions.findIndex(s => s.id === sessionId)
    if (index !== -1) {
      const session = stored.sessions[index]
      stored.sessions[index] = {
        ...session,
        games_played: (session.games_played || 0) + 1,
        wins: (session.wins || 0) + (matchResult === 'W' ? 1 : 0),
        losses: (session.losses || 0) + (matchResult === 'L' ? 1 : 0),
        mmr_change: (session.mmr_change || 0) + (mmrChange || 0)
      }
      setStoredData(stored)
      return stored.sessions[index]
    }
    return null
  },

  async getSessions(limit = 20) {
    if (supabase) {
      const { data, error } = await supabase
        .from('sessions')
        .select('*')
        .order('started_at', { ascending: false })
        .limit(limit)
      if (error) throw error
      return data
    }
    const stored = getStoredData()
    return (stored.sessions || []).slice(0, limit)
  },

  async getTotalPlayTime() {
    const sessions = await this.getSessions(1000)
    let totalMs = 0
    for (const session of sessions) {
      if (session.started_at) {
        const end = session.ended_at ? new Date(session.ended_at) : new Date()
        const start = new Date(session.started_at)
        totalMs += end - start
      }
    }
    return totalMs
  },

  // Import matches from JSON
  async importMatches(matches) {
    if (supabase) {
      const { data, error } = await supabase
        .from('matches')
        .upsert(matches, { onConflict: 'match_id' })
        .select()
      if (error) throw error
      return data
    }
    const stored = getStoredData()
    const existingIds = new Set(stored.matches.map(m => m.match_id))
    const newMatches = matches
      .filter(m => !existingIds.has(m.match_id))
      .map(m => ({ ...m, id: crypto.randomUUID(), created_at: new Date().toISOString() }))
    stored.matches = [...newMatches, ...stored.matches]
    setStoredData(stored)
    return newMatches
  }
}

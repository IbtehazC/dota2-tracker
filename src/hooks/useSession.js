import { useState, useEffect, useCallback } from 'react'
import { db } from '../lib/supabase'

export function useSession() {
  const [activeSession, setActiveSession] = useState(null)
  const [sessions, setSessions] = useState([])
  const [totalPlayTime, setTotalPlayTime] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchActiveSession = useCallback(async () => {
    try {
      const session = await db.getActiveSession()
      setActiveSession(session)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const fetchSessions = useCallback(async () => {
    try {
      const data = await db.getSessions()
      setSessions(data)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const fetchTotalPlayTime = useCallback(async () => {
    try {
      const time = await db.getTotalPlayTime()
      setTotalPlayTime(time)
    } catch (err) {
      console.error('Failed to fetch total play time:', err)
    }
  }, [])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await Promise.all([fetchActiveSession(), fetchSessions(), fetchTotalPlayTime()])
      setLoading(false)
    }
    init()
  }, [fetchActiveSession, fetchSessions, fetchTotalPlayTime])

  const startSession = async () => {
    try {
      const session = await db.startSession()
      setActiveSession(session)
      setSessions(prev => [session, ...prev])
      return session
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const endSession = async (notes = '') => {
    if (!activeSession) return null
    try {
      const ended = await db.endSession(activeSession.id, notes)
      setActiveSession(null)
      setSessions(prev => prev.map(s => s.id === ended.id ? ended : s))
      await fetchTotalPlayTime()
      return ended
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const updateSessionStats = async (matchResult, mmrChange) => {
    if (!activeSession) return null
    try {
      const updated = await db.updateSessionStats(activeSession.id, matchResult, mmrChange)
      setActiveSession(updated)
      setSessions(prev => prev.map(s => s.id === updated.id ? updated : s))
      return updated
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  // Calculate consecutive losses in current session
  const getConsecutiveLosses = () => {
    if (!activeSession) return 0
    // This is tracked differently now - we look at the session's recent results
    // For now, we'll use a simple approach based on session stats
    // In a real implementation, you'd track this per-match within the session
    return 0 // Will be calculated from matches
  }

  // Get session duration in milliseconds
  const getSessionDuration = () => {
    if (!activeSession?.started_at) return 0
    const start = new Date(activeSession.started_at)
    return Date.now() - start.getTime()
  }

  return {
    activeSession,
    sessions,
    totalPlayTime,
    loading,
    error,
    startSession,
    endSession,
    updateSessionStats,
    getConsecutiveLosses,
    getSessionDuration,
    refetch: async () => {
      await Promise.all([fetchActiveSession(), fetchSessions(), fetchTotalPlayTime()])
    }
  }
}

// Format milliseconds to human-readable duration
export function formatDuration(ms) {
  if (!ms || ms < 0) return '0:00'

  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return `${hours}h ${minutes}m`
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

// Format total play time (for larger durations)
export function formatTotalPlayTime(ms) {
  if (!ms || ms < 0) return '0 hours'

  const totalHours = ms / (1000 * 60 * 60)

  if (totalHours < 1) {
    const minutes = Math.floor(ms / (1000 * 60))
    return `${minutes} minutes`
  }

  if (totalHours < 24) {
    return `${totalHours.toFixed(1)} hours`
  }

  const days = Math.floor(totalHours / 24)
  const remainingHours = Math.floor(totalHours % 24)
  return `${days}d ${remainingHours}h`
}

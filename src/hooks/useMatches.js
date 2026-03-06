import { useState, useEffect, useCallback } from 'react'
import { db } from '../lib/supabase'

export function useMatches() {
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchMatches = useCallback(async () => {
    try {
      setLoading(true)
      const data = await db.getMatches()
      setMatches(data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMatches()
  }, [fetchMatches])

  const addMatch = async (match) => {
    try {
      const newMatch = await db.addMatch(match)
      setMatches(prev => [newMatch, ...prev])
      return newMatch
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const updateMatch = async (id, updates) => {
    try {
      const updatedMatch = await db.updateMatch(id, updates)
      setMatches(prev => prev.map(m => m.id === id ? updatedMatch : m))
      return updatedMatch
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const deleteMatch = async (id) => {
    try {
      await db.deleteMatch(id)
      setMatches(prev => prev.filter(m => m.id !== id))
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  const importMatches = async (matchesData) => {
    try {
      const imported = await db.importMatches(matchesData)
      await fetchMatches() // Refresh all matches
      return imported
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  return {
    matches,
    loading,
    error,
    addMatch,
    updateMatch,
    deleteMatch,
    importMatches,
    refetch: fetchMatches
  }
}

export function useSettings() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await db.getSettings()
        setSettings(data)
      } catch (err) {
        console.error('Failed to fetch settings:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchSettings()
  }, [])

  const saveSettings = async (newSettings) => {
    try {
      const saved = await db.saveSettings(newSettings)
      setSettings(saved)
      return saved
    } catch (err) {
      console.error('Failed to save settings:', err)
      throw err
    }
  }

  return { settings, loading, saveSettings }
}

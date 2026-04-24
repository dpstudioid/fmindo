import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '@/store'
import { processWeek } from '@/engine/weekProcessor'
import { saveGame, saveCheckpoint } from '@/utils/saveSystem'
import type { WeekResult } from '@/engine/weekProcessor'

export interface WeekAdvanceState {
  isProcessing: boolean
  lastResult:   WeekResult | null
  notifications:Array<{ id: string; msg: string; type: 'success' | 'info' | 'warning' | 'error' }>
}

export function useWeekAdvance() {
  const game     = useGameStore(s => s.game)
  const settings = useGameStore(s => s.settings)
  const saveSlot = useGameStore(s => s.saveSlot)
  const navigate = useNavigate()

  const [state, setState] = useState<WeekAdvanceState>({
    isProcessing: false,
    lastResult:   null,
    notifications:[],
  })

  const advanceWeek = useCallback(async () => {
    if (!game || state.isProcessing) return null

    setState(s => ({ ...s, isProcessing: true }))

    // Save checkpoint before processing
    saveCheckpoint(game)

    // Process in a microtask so UI can update
    await new Promise<void>(resolve => setTimeout(resolve, 0))

    try {
      const result = processWeek(game)

      // Update store with new state
      useGameStore.setState({ game: result.newState })

      // Auto-save
      if (settings.autoSave) {
        saveGame(result.newState, saveSlot)
      }

      // Build notifications with IDs for display
      const notifs = result.notifications.map(n => ({
        ...n,
        id: Math.random().toString(36).slice(2),
      }))

      setState({
        isProcessing: false,
        lastResult:   result,
        notifications:notifs,
      })

      // Navigate to season end if season completed
      if (result.isSeasonEnd) {
        navigate('/season-end')
      }

      return result
    } catch (err) {
      console.error('Week processing failed:', err)
      setState(s => ({ ...s, isProcessing: false }))
      return null
    }
  }, [game, settings.autoSave, saveSlot, state.isProcessing, navigate])

  const clearNotifications = useCallback(() => {
    setState(s => ({ ...s, notifications: [] }))
  }, [])

  return { ...state, advanceWeek, clearNotifications }
}

import type { GameState, SaveMeta, GameSettings } from '@/types'
import { GAME_VERSION } from '@/constants'

const SAVE_KEY_PREFIX = 'fm_save_slot_'
const META_KEY        = 'fm_save_meta'
const SETTINGS_KEY    = 'fm_settings'
const HOF_KEY         = 'fm_hall_of_fame'
const CHECKPOINT_KEY  = 'fm_checkpoint'

// ─── SAVE / LOAD ──────────────────────────────────────────────────────────────

export function saveGame(state: GameState, slot: number): boolean {
  try {
    const data = JSON.stringify({ ...state, version: GAME_VERSION, savedAt: new Date().toISOString() })
    localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, data)
    updateSaveMeta(state, slot)
    return true
  } catch (e) {
    console.error('Save failed:', e)
    return false
  }
}

export function loadGame(slot: number): GameState | null {
  try {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`)
    if (!raw) return null
    const data = JSON.parse(raw) as GameState
    return migrateSave(data)
  } catch (e) {
    console.error('Load failed:', e)
    return null
  }
}

export function deleteSave(slot: number): void {
  localStorage.removeItem(`${SAVE_KEY_PREFIX}${slot}`)
  const metas = getAllSaveMetas()
  metas[slot - 1] = createEmptyMeta(slot)
  localStorage.setItem(META_KEY, JSON.stringify(metas))
}

// ─── META ─────────────────────────────────────────────────────────────────────

function updateSaveMeta(state: GameState, slot: number): void {
  const metas = getAllSaveMetas()
  const position = state.league.table
    .find(r => r.clubId === state.club.id)?.position ?? 0

  metas[slot - 1] = {
    slot,
    clubName:  state.club.name,
    badge:     state.club.badge,
    division:  state.division,
    season:    state.season,
    week:      state.week,
    position,
    budget:    state.club.finances.balance,
    savedAt:   new Date().toISOString(),
    playtimeSeconds: state.playtimeSeconds,
    isEmpty:   false,
  }
  localStorage.setItem(META_KEY, JSON.stringify(metas))
}

export function getAllSaveMetas(): SaveMeta[] {
  try {
    const raw = localStorage.getItem(META_KEY)
    if (!raw) return [createEmptyMeta(1), createEmptyMeta(2), createEmptyMeta(3)]
    return JSON.parse(raw) as SaveMeta[]
  } catch {
    return [createEmptyMeta(1), createEmptyMeta(2), createEmptyMeta(3)]
  }
}

function createEmptyMeta(slot: number): SaveMeta {
  return { slot, clubName: '', badge: '', division: 3, season: 1, week: 1,
    position: 0, budget: 0, savedAt: '', playtimeSeconds: 0, isEmpty: true }
}

// ─── CHECKPOINT (CRASH RECOVERY) ──────────────────────────────────────────────

export function saveCheckpoint(state: GameState): void {
  try {
    localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(state))
  } catch { /* silent fail */ }
}

export function loadCheckpoint(): GameState | null {
  try {
    const raw = localStorage.getItem(CHECKPOINT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function clearCheckpoint(): void {
  localStorage.removeItem(CHECKPOINT_KEY)
}

// ─── EXPORT / IMPORT ──────────────────────────────────────────────────────────

export function exportSave(slot: number): void {
  const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`)
  if (!raw) return

  const state = JSON.parse(raw) as GameState
  const filename = `fm_${state.club.name.replace(/\s+/g, '_')}_s${state.season}_w${state.week}.json`
  const blob = new Blob([raw], { type: 'application/json' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function importSave(file: File, slot: number): Promise<boolean> {
  return new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = e => {
      try {
        const data = JSON.parse(e.target?.result as string) as GameState
        if (validateSaveFile(data)) {
          const migrated = migrateSave(data)
          localStorage.setItem(`${SAVE_KEY_PREFIX}${slot}`, JSON.stringify(migrated))
          updateSaveMeta(migrated, slot)
          resolve(true)
        } else {
          resolve(false)
        }
      } catch {
        resolve(false)
      }
    }
    reader.readAsText(file)
  })
}

// ─── VALIDATE ─────────────────────────────────────────────────────────────────

function validateSaveFile(data: unknown): data is GameState {
  if (!data || typeof data !== 'object') return false
  const d = data as Record<string, unknown>
  return typeof d.version === 'string'
    && typeof d.season   === 'number'
    && typeof d.week     === 'number'
    && typeof d.club     === 'object'
    && Array.isArray(d.players)
}

// ─── MIGRATION ────────────────────────────────────────────────────────────────

function migrateSave(save: GameState): GameState {
  // Tambahkan field baru jika save dari versi lama
  if (!save.version || save.version < '0.1.0') {
    // migration placeholder
  }
  return { ...save, version: GAME_VERSION }
}

// ─── SETTINGS ─────────────────────────────────────────────────────────────────

export const DEFAULT_SETTINGS: GameSettings = {
  language:           'id',
  theme:              'dark',
  fontSize:           'normal',
  animations:         true,
  toastNotifications: true,
  matchSpeed:         'NORMAL',
  autoAdvance:        false,
  difficulty:         'NORMAL',
  confirmTransfer:    true,
  subSuggestions:     true,
  tacticWarnings:     true,
  showCPUStats:       false,
  autoSave:           true,
  autoSaveFrequency:  'AFTER_MATCH',
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch { return DEFAULT_SETTINGS }
}

export function saveSettings(settings: GameSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

// ─── STORAGE USAGE ────────────────────────────────────────────────────────────

export function getStorageUsage(): { used: number; total: number; slots: number[] } {
  const slotSizes = [1, 2, 3].map(slot => {
    const raw = localStorage.getItem(`${SAVE_KEY_PREFIX}${slot}`)
    return raw ? new Blob([raw]).size : 0
  })
  const used = slotSizes.reduce((s, v) => s + v, 0)
  return { used, total: 5 * 1024 * 1024, slots: slotSizes }
}

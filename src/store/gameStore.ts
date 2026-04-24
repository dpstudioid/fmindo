import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type {
  GameState, GameSettings, NewGameSetup,
  Player, Club, Lineup, Tactics,
  InboxMessage, WeeklyTraining, Achievement,
  LeagueTableRow,
} from '@/types'
import { saveGame, loadGame, saveCheckpoint, loadSettings, saveSettings } from '@/utils/saveSystem'
import { createPlayerClub } from '@/generators/clubGenerator'
import { generateSquad } from '@/generators/playerGenerator'
import { generateCPUClubs, generateCPUManagers, generateLeague, generateLeagueTable, generateReferees, sortLeagueTable } from '@/generators/leagueGenerator'
import { generateLeagueSchedule } from '@/generators/scheduleGenerator'
import { FORMATIONS, STARTING_BUDGET, TOTAL_WEEKS_PER_SEASON } from '@/constants'
import { nanoid } from '@/utils/nanoid'
import { ACHIEVEMENTS_TEMPLATE } from './achievementsTemplate'

// ─── STORE STATE ──────────────────────────────────────────────────────────────

interface GameStore {
  // Game state
  game:     GameState | null
  settings: GameSettings
  isLoading:boolean
  saveSlot: number

  // Actions — setup
  newGame:  (setup: NewGameSetup, slot: number) => void
  loadGame: (slot: number) => boolean

  // Actions — navigation
  advanceWeek:   () => void

  // Actions — squad
  setLineup:     (lineup: Lineup) => void
  setTactics:    (tactics: Tactics) => void

  // Actions — training
  setWeeklyTraining: (training: WeeklyTraining) => void

  // Actions — inbox
  markInboxRead:  (id: string) => void
  resolveInbox:   (id: string, action: string) => void

  // Actions — finance
  deductBalance:  (amount: number, description: string) => void
  addBalance:     (amount: number, description: string) => void

  // Actions — save
  save:       () => boolean
  saveToSlot: (slot: number) => boolean

  // Actions — settings
  updateSettings: (patch: Partial<GameSettings>) => void

  // Actions — generic update
  updateGame: (updater: (state: GameState) => GameState | void) => void

  // Selectors (convenience)
  getPlayer:  (id: string) => Player | undefined
  getClub:    (id: string) => Club   | undefined
  getMyPosition: () => number
}

// ─── DEFAULT TACTICS ──────────────────────────────────────────────────────────

function defaultTactics(): Tactics {
  return {
    formation:    '4-4-2',
    instructions: {
      mentality:   'BALANCED',
      pressing:    'MEDIUM',
      tempo:       'NORMAL',
      attackFocus: 'MIX',
    },
    setPieceTakers: {
      cornerRight:  null,
      cornerLeft:   null,
      freeKick:     null,
      penaltyMain:  null,
      penaltyBackup:null,
    },
    playerInstructions: [],
    tacticFamiliarity:  50,
    cornerVariant:      'FAR_POST',
    cornerDefense:      'ZONAL',
    wallSize:           4,
  }
}

// ─── INITIAL GAME STATE ───────────────────────────────────────────────────────

function buildInitialGame(setup: NewGameSetup, slot: number): GameState {
  const division: 1 | 2 | 3 = 3
  const season = 1
  const week   = 1

  // Buat klub player
  const playerClub = createPlayerClub({
    name:           setup.clubName,
    shortName:      setup.clubShortName,
    city:           setup.clubCity,
    region:         setup.clubRegion as Club['region'],
    badge:          setup.clubBadge,
    colorPrimary:   setup.clubColorPrimary,
    colorSecondary: setup.clubColorSecondary,
    motto:          setup.clubMotto,
    philosophy:     setup.clubPhilosophy as Club['philosophy'],
    difficulty:     setup.difficulty,
  })

  // Set budget berdasarkan difficulty
  playerClub.finances.balance = STARTING_BUDGET[setup.difficulty] ?? 50_000

  // Generate squad
  const players = generateSquad(20)

  // Generate lineup awal
  const formSlots  = FORMATIONS['4-4-2'].slots
  const lineupIds  = formSlots.map((_, i) => players[i]?.id ?? '').filter(Boolean)
  const benchIds   = players.slice(11, 18).map(p => p.id)

  const lineup: Lineup = {
    formation:  '4-4-2',
    playerIds:  lineupIds,
    benchIds,
    tactics:    defaultTactics(),
    captainId:  lineupIds[0] ?? null,
    viceCaptainId: lineupIds[1] ?? null,
  }

  // Generate CPU clubs
  const cpuClubs = generateCPUClubs(playerClub.id, division)
  const allClubs = [playerClub, ...cpuClubs]
  const allClubIds = allClubs.map(c => c.id)

  // Generate CPU players
  const cpuPlayers: Player[] = cpuClubs.flatMap(club =>
    generateSquad(20, club.region as never)
  )
  const allPlayers = [...players, ...cpuPlayers]

  // Generate league
  const league = generateLeague(allClubIds, division, season)

  // Generate schedule
  const schedule = generateLeagueSchedule(allClubIds, season, division)

  // CPU managers & referees
  const cpuManagers = generateCPUManagers(cpuClubs)
  const referees    = generateReferees(12)

  // Board expectation
  const boardExpectation = {
    minimum:       'Hindari degradasi',
    target:        'Finish top 8',
    dream:         'Masuk top 3 & promosi',
    minPosition:       14,
    targetPosition:     8,
    dreamPosition:      3,
    budgetIfMinMet:    5_000,
    budgetIfTargetMet: 15_000,
    budgetIfDreamMet:  30_000,
  }

  return {
    version:         '0.1.0',
    saveSlot:        slot,
    savedAt:         new Date().toISOString(),
    playtimeSeconds: 0,
    isDebugMode:     false,

    manager: {
      name:            setup.managerName,
      reputation:      10,
      totalWins:       0,
      totalDraws:      0,
      totalLosses:     0,
      totalMatches:    0,
      highestDivision: 3,
      titleWon:        0,
      legacyScore:     0,
    },

    club:      playerClub,
    players,
    staff:     [],
    lineup,
    scoutPool:     [],
    scoutMissions: [],
    scoutReports:  [],

    season,
    week,
    isTransferWindow: true,  // pra-musim = transfer window buka

    division,
    league,
    schedule,
    referees,
    cpuManagers,
    allClubs,
    allPlayers,
    rivalries: [],

    boardExpectation,
    weeklyTraining: null,
    inbox:          [buildWelcomeMessage(setup.managerName, setup.clubName)],
    transferBids:        [],
    transferHistory:     [],
    transferWindowBids:  0,
    seasonHistory:       [],
    financeHistory:      [],
    achievements:        ACHIEVEMENTS_TEMPLATE,
    hallOfFame: {
      bestSeason:         null,
      longestUnbeaten:    0,
      mostTitles:         0,
      highestDivision:    3,
      bestPlayer:         null,
      wonderkidsFound:    0,
      transferProfitBest: 0,
    },
  }
}

// ─── WELCOME MESSAGE ──────────────────────────────────────────────────────────

function buildWelcomeMessage(managerName: string, clubName: string): InboxMessage {
  return {
    id:       nanoid(),
    season:   1,
    week:     1,
    category: 'BOARD',
    priority: 'NORMAL',
    title:    `Selamat Datang, ${managerName}!`,
    body:     `Selamat bergabung sebagai manajer ${clubName}. Kami percaya Anda dapat membawa tim ini ke kejayaan. Mulailah dengan menyiapkan lineup dan strategi untuk musim pertama.`,
    isRead:   false,
    isUrgent: false,
    choices:  [{ label: 'Siap!', action: 'ACKNOWLEDGE', payload: {} }],
    chosenAction:  null,
    expiresWeek:   null,
  }
}

// ─── STORE ────────────────────────────────────────────────────────────────────

export const useGameStore = create<GameStore>()(
  immer((set, get) => ({
    game:      null,
    settings:  loadSettings(),
    isLoading: false,
    saveSlot:  1,

    // ── SETUP ──────────────────────────────────────────────────────────────

    newGame(setup, slot) {
      set(state => { state.isLoading = true })
      const game = buildInitialGame(setup, slot)
      set(s => {
        s.game     = game
        s.saveSlot = slot
        s.isLoading = false
      })
      saveGame(game, slot)
    },

    loadGame(slot) {
      const game = loadGame(slot)
      if (!game) return false
      set(s => {
        s.game    = game
        s.saveSlot = slot
      })
      return true
    },

    // ── ADVANCE WEEK (simple — used by MatchPage directly) ────────────────
    advanceWeek() {
      set(s => {
        if (!s.game) return
        s.game.week += 1
        if (s.game.week > TOTAL_WEEKS_PER_SEASON) {
          s.game.week   = 1
          s.game.season += 1
        }
        s.game.isTransferWindow =
          s.game.week <= 2 ||
          s.game.week === 19
      })
    },

    // ── LINEUP ─────────────────────────────────────────────────────────────

    setLineup(lineup) {
      set(s => {
        if (!s.game) return
        s.game.lineup = lineup
      })
    },

    setTactics(tactics) {
      set(s => {
        if (!s.game) return
        s.game.lineup.tactics = tactics
      })
    },

    // ── TRAINING ───────────────────────────────────────────────────────────

    setWeeklyTraining(training) {
      set(s => {
        if (!s.game) return
        s.game.weeklyTraining = training
      })
    },

    // ── INBOX ──────────────────────────────────────────────────────────────

    markInboxRead(id) {
      set(s => {
        if (!s.game) return
        const msg = s.game.inbox.find(m => m.id === id)
        if (msg) msg.isRead = true
      })
    },

    resolveInbox(id, action) {
      set(s => {
        if (!s.game) return
        const msg = s.game.inbox.find(m => m.id === id)
        if (msg) {
          msg.chosenAction = action
          msg.isRead       = true
        }
      })
    },

    // ── FINANCE ────────────────────────────────────────────────────────────

    deductBalance(amount, description) {
      set(s => {
        if (!s.game) return
        s.game.club.finances.balance           -= amount
        s.game.club.finances.seasonExpenditure += amount
        s.game.financeHistory.push({
          season:  s.game.season,
          week:    s.game.week,
          balance: s.game.club.finances.balance,
          income:  0,
          expense: amount,
        })
      })
    },

    addBalance(amount, _description) {
      set(s => {
        if (!s.game) return
        s.game.club.finances.balance     += amount
        s.game.club.finances.seasonIncome += amount
        s.game.financeHistory.push({
          season:  s.game.season,
          week:    s.game.week,
          balance: s.game.club.finances.balance,
          income:  amount,
          expense: 0,
        })
      })
    },

    // ── SAVE ───────────────────────────────────────────────────────────────

    save() {
      const { game, saveSlot } = get()
      if (!game) return false
      return saveGame(game, saveSlot)
    },

    saveToSlot(slot) {
      const { game } = get()
      if (!game) return false
      set(s => { if (s.game) s.game.saveSlot = slot })
      return saveGame(get().game!, slot)
    },

    // ── SETTINGS ───────────────────────────────────────────────────────────

    updateSettings(patch) {
      set(s => { s.settings = { ...s.settings, ...patch } })
      saveSettings(get().settings)
    },

    // ── GENERIC UPDATE ─────────────────────────────────────────────────────────

    updateGame(updater) {
      set(s => {
        if (!s.game) return
        const result = updater(s.game as GameState)
        if (result !== undefined) {
          s.game = result
        }
      })
    },

    // ── SELECTORS ──────────────────────────────────────────────────────────

    getPlayer(id) {
      return get().game?.players.find(p => p.id === id)
    },

    getClub(id) {
      return get().game?.allClubs.find(c => c.id === id)
    },

    getMyPosition() {
      const game = get().game
      if (!game) return 0
      const sorted = sortLeagueTable(game.league.table)
      return sorted.find(r => r.clubId === game.club.id)?.position ?? 0
    },
  }))
)

// ─── SELECTORS (standalone) ───────────────────────────────────────────────────

export const selectGame     = (s: GameStore) => s.game
export const selectPlayers  = (s: GameStore) => s.game?.players ?? []
export const selectClub     = (s: GameStore) => s.game?.club
export const selectLineup   = (s: GameStore) => s.game?.lineup
export const selectInbox    = (s: GameStore) => s.game?.inbox ?? []
export const selectUnreadCount = (s: GameStore) =>
  s.game?.inbox.filter(m => !m.isRead).length ?? 0
export const selectSettings = (s: GameStore) => s.settings
export const selectWeek     = (s: GameStore) => s.game?.week ?? 1
export const selectSeason   = (s: GameStore) => s.game?.season ?? 1
export const selectDivision = (s: GameStore) => s.game?.division ?? 3
export const selectBalance  = (s: GameStore) => s.game?.club.finances.balance ?? 0
export const selectSchedule = (s: GameStore) => s.game?.schedule ?? []
export const selectLeague   = (s: GameStore) => s.game?.league

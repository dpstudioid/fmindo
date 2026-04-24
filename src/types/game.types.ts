import type { Player, PlayerRegion } from './player.types'
import type { Club, Lineup } from './club.types'
import type { League, Season, BoardExpectation, CPUManager } from './league.types'
import type { ScheduledMatch, Referee } from './match.types'
import type { Staff, ScoutingMission, ScoutReport } from './staff.types'

// ─── INBOX ────────────────────────────────────────────────────────────────────

export type InboxCategory =
  | 'BOARD'
  | 'PLAYER'
  | 'SCOUTING'
  | 'TRANSFER'
  | 'SYSTEM'
  | 'MEDIA'

export type InboxPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'

export interface InboxChoice {
  label:   string
  action:  string  // action identifier untuk diproses
  payload: Record<string, unknown>
}

export interface InboxMessage {
  id:        string
  season:    number
  week:      number
  category:  InboxCategory
  priority:  InboxPriority
  title:     string
  body:      string
  isRead:    boolean
  isUrgent:  boolean
  choices:   InboxChoice[]
  chosenAction: string | null
  expiresWeek:  number | null  // pesan expired jika tidak dijawab
}

// ─── TRAINING ─────────────────────────────────────────────────────────────────

export type TeamTrainingProgram =
  | 'FITNESS'
  | 'ATTACKING'
  | 'DEFENDING'
  | 'SET_PIECES'
  | 'TACTICAL'
  | 'GK_TRAINING'
  | 'REST'

export type TrainingIntensity = 'LIGHT' | 'NORMAL' | 'HARD'

export type IndividualTrainingProgram =
  | 'INTENSIVE_SHOOTING'
  | 'CROSSING_DRIBBLING'
  | 'DEFENSIVE_MASTERY'
  | 'VISION_TRAINING'
  | 'STRENGTH_POWER'
  | 'GK_REFLEXES'
  | 'STAMINA_BOOST'
  | 'LEADERSHIP_WORKSHOP'
  | 'POSITION_TRAINING'

export interface TeamTraining {
  program:   TeamTrainingProgram
  intensity: TrainingIntensity
}

export interface IndividualTraining {
  playerId: string
  program:  IndividualTrainingProgram
}

export interface WeeklyTraining {
  week:       number
  season:     number
  team:       TeamTraining
  individual: IndividualTraining[]  // max sesuai level fasilitas
}

// ─── ACHIEVEMENT ──────────────────────────────────────────────────────────────

export interface Achievement {
  id:          string
  title:       string
  description: string
  category:    'LEAGUE' | 'CAREER' | 'FINANCIAL' | 'SCOUTING' | 'PLAYER' | 'UNIQUE'
  isUnlocked:  boolean
  unlockedSeason: number | null
  unlockedWeek:   number | null
}

// ─── TRANSFER ─────────────────────────────────────────────────────────────────

export interface TransferBid {
  id:         string
  playerId:   string
  fromClubId: string
  toClubId:   string
  fee:        number
  status:     'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COUNTERED'
  counterFee: number | null
  season:     number
  week:       number
}

export interface TransferRecord {
  playerId:   string
  fromClubId: string | null  // null = dari scouting
  toClubId:   string
  fee:        number
  season:     number
  week:       number
  type:       'BUY' | 'SELL' | 'LOAN_IN' | 'LOAN_OUT' | 'FREE'
}

// ─── PLAYER MANAGER ──────────────────────────────────────────────────────────

export interface PlayerManager {
  name:         string
  reputation:   number  // 1–100
  totalWins:    number
  totalDraws:   number
  totalLosses:  number
  totalMatches: number
  highestDivision: number
  titleWon:     number
  legacyScore:  number
}

// ─── RIVALITAS ────────────────────────────────────────────────────────────────

export interface Rivalry {
  clubId1:       string
  clubId2:       string
  rivalryScore:  number
  isOfficial:    boolean   // threshold tercapai
  historicMoments: string[]
  headToHead: {
    wins:   number
    draws:  number
    losses: number
    gf:     number
    ga:     number
  }
}

// ─── GAME STATE ───────────────────────────────────────────────────────────────

export interface GameState {
  // Meta
  version:     string
  saveSlot:    number
  savedAt:     string
  playtimeSeconds: number
  isDebugMode: boolean

  // Identitas manager
  manager:     PlayerManager

  // Klub player
  club:        Club
  players:     Player[]  // semua pemain di squad
  staff:       Staff[]
  lineup:      Lineup
  scoutPool:   Player[]   // pemain ditemukan scout, belum direkrut
  scoutMissions: ScoutingMission[]
  scoutReports:  ScoutReport[]

  // Waktu
  season:      number
  week:        number     // 1–34
  isTransferWindow: boolean

  // Liga
  division:    1 | 2 | 3
  league:      League
  schedule:    ScheduledMatch[]
  referees:    Referee[]
  cpuManagers: CPUManager[]
  allClubs:    Club[]     // semua klub di liga (termasuk CPU)
  allPlayers:  Player[]   // semua pemain di semua klub (untuk transfer market)
  rivalries:   Rivalry[]

  // Board
  boardExpectation: BoardExpectation

  // Latihan
  weeklyTraining: WeeklyTraining | null

  // Inbox
  inbox:       InboxMessage[]

  // Transfer
  transferBids:    TransferBid[]
  transferHistory: TransferRecord[]
  transferWindowBids: number  // berapa kali sudah transaksi di window ini

  // History
  seasonHistory: Season[]
  financeHistory: Array<{
    season: number
    week:   number
    balance: number
    income:  number
    expense: number
  }>

  // Achievement
  achievements:   Achievement[]
  hallOfFame: {
    bestSeason:      { points: number; season: number } | null
    longestUnbeaten: number
    mostTitles:      number
    highestDivision: number
    bestPlayer:      { name: string; skill: number; goals: number } | null
    wonderkidsFound: number
    transferProfitBest: number
  }
}

// ─── SAVE META ────────────────────────────────────────────────────────────────

export interface SaveMeta {
  slot:       number
  clubName:   string
  badge:      string
  division:   number
  season:     number
  week:       number
  position:   number
  budget:     number
  savedAt:    string
  playtimeSeconds: number
  isEmpty:    boolean
}

// ─── SETTINGS ─────────────────────────────────────────────────────────────────

export interface GameSettings {
  language:      'id' | 'en'
  theme:         'dark' | 'light'
  fontSize:      'small' | 'normal' | 'large'
  animations:    boolean
  toastNotifications: boolean
  matchSpeed:    'SLOW' | 'NORMAL' | 'FAST' | 'INSTANT'
  autoAdvance:   boolean
  difficulty:    'EASY' | 'NORMAL' | 'HARD' | 'LEGEND'
  confirmTransfer: boolean
  subSuggestions:  boolean
  tacticWarnings:  boolean
  showCPUStats:    boolean
  autoSave:        boolean
  autoSaveFrequency: 'AFTER_MATCH' | 'EVERY_5_MIN' | 'BOTH'
}

// ─── INITIAL SETUP ────────────────────────────────────────────────────────────

export interface NewGameSetup {
  managerName:  string
  clubName:     string
  clubShortName:string
  clubCity:     string
  clubRegion:   PlayerRegion
  clubBadge:    string
  clubColorPrimary:   string
  clubColorSecondary: string
  clubMotto:    string
  clubPhilosophy: string
  difficulty:   'EASY' | 'NORMAL' | 'HARD' | 'LEGEND'
}

import type { PlayerMatchPerformance } from './player.types'

// ─── CUACA ────────────────────────────────────────────────────────────────────

export type Weather =
  | 'CLEAR'
  | 'CLOUDY'
  | 'LIGHT_RAIN'
  | 'HEAVY_RAIN'
  | 'HOT'
  | 'WINDY'
  | 'STORM'

export type PitchCondition =
  | 'PERFECT'
  | 'GOOD'
  | 'FAIR'
  | 'POOR'
  | 'VERY_POOR'

// ─── EVENT PERTANDINGAN ───────────────────────────────────────────────────────

export type MatchEventType =
  | 'GOAL'
  | 'MISS'
  | 'GREAT_SAVE'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'INJURY'
  | 'SUBSTITUTION'
  | 'PENALTY_SCORED'
  | 'PENALTY_MISSED'
  | 'PENALTY_SAVED'
  | 'CORNER'
  | 'FREE_KICK'
  | 'OFFSIDE'
  | 'NEUTRAL'
  | 'HALFTIME'
  | 'FULLTIME'

export type ShotType =
  | 'DIRECT_SHOT'
  | 'HEADER'
  | 'ONE_ON_ONE'
  | 'LONG_RANGE'
  | 'SET_PIECE'
  | 'PENALTY'

export interface MatchEvent {
  id:         string
  minute:     number
  type:       MatchEventType
  teamId:     string   // siapa yang melakukan
  playerId:   string | null
  assistId:   string | null
  shotType:   ShotType | null
  narrative:  string
  homeScore:  number   // skor setelah event ini
  awayScore:  number
}

// ─── STATISTIK PERTANDINGAN ───────────────────────────────────────────────────

export interface MatchStats {
  possession:      number  // persentase
  shots:           number
  shotsOnTarget:   number
  corners:         number
  yellowCards:     number
  redCards:        number
  fouls:           number
  offsides:        number
  distanceCovered: number  // km
}

// ─── HASIL PERTANDINGAN ───────────────────────────────────────────────────────

export type MatchResult = 'WIN' | 'DRAW' | 'LOSS' | 'PENDING'

export interface MatchReport {
  matchId:    string
  homeScore:  number
  awayScore:  number
  result:     MatchResult   // dari perspektif tim player
  events:     MatchEvent[]
  homeStats:  MatchStats
  awayStats:  MatchStats
  performances: PlayerMatchPerformance[]
  manOfMatch: string | null  // player ID
  weather:    Weather
  pitchCondition: PitchCondition
  refereeId:  string
  attendance: number
}

// ─── JADWAL ───────────────────────────────────────────────────────────────────

export type CompetitionType =
  | 'LEAGUE'
  | 'PIALA_NUSANTARA'
  | 'PIALA_SUPER'
  | 'PRESEASON'
  | 'AKADEMI_CUP'

export interface ScheduledMatch {
  id:          string
  season:      number
  week:        number
  competition: CompetitionType
  homeClubId:  string
  awayClubId:  string
  isPlayed:    boolean
  report:      MatchReport | null
  isPostponed: boolean
}

// ─── WASIT ────────────────────────────────────────────────────────────────────

export interface Referee {
  id:          string
  name:        string
  strictness:  number   // 1–10
  homeBias:    number   // 1–10
  consistency: number   // 1–10
  reputation:  'Junior' | 'Senior' | 'Controversial' | 'Elite'
  seasonStats: {
    matchesOfficiated: number
    yellowCards:       number
    redCards:          number
    penaltiesGiven:    number
    controversialCalls:number
  }
}

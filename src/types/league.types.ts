// ─── DIVISI ───────────────────────────────────────────────────────────────────

export type Division = 1 | 2 | 3

// ─── KLASEMEN ─────────────────────────────────────────────────────────────────

export interface LeagueTableRow {
  clubId:   string
  played:   number
  won:      number
  drawn:    number
  lost:     number
  gf:       number   // goals for
  ga:       number   // goals against
  gd:       number   // goal difference
  points:   number
  form:     Array<'W' | 'D' | 'L'>  // 5 laga terakhir
  position: number
}

// ─── LIGA ─────────────────────────────────────────────────────────────────────

export interface League {
  id:         string
  division:   Division
  season:     number
  table:      LeagueTableRow[]
  topScorers: Array<{ playerId: string; clubId: string; goals: number }>
  topAssists: Array<{ playerId: string; clubId: string; assists: number }>
}

// ─── MUSIM ────────────────────────────────────────────────────────────────────

export interface Season {
  number:    number
  division:  Division
  startWeek: number
  endWeek:   number
  champion:  string | null   // club ID
  promoted:  string[]
  relegated: string[]
  awards: {
    mvp:            string | null  // player ID
    topScorer:      string | null
    topAssist:      string | null
    bestGK:         string | null
    youngPlayer:    string | null
    bestManager:    string | null
  }
}

// ─── BOARD EXPECTATIONS ───────────────────────────────────────────────────────

export interface BoardExpectation {
  minimum:  string   // e.g. "Hindari degradasi"
  target:   string   // e.g. "Finish top 6"
  dream:    string   // e.g. "Promosi ke Divisi 1"
  minPosition:    number
  targetPosition: number
  dreamPosition:  number
  budgetIfMinMet:    number  // budget tambahan musim depan jika minimum tercapai
  budgetIfTargetMet: number
  budgetIfDreamMet:  number
}

// ─── CPU MANAGER ─────────────────────────────────────────────────────────────

export type ManagerPersonality =
  | 'AGGRESSIVE'
  | 'DEFENSIVE'
  | 'PRAGMATIC'
  | 'PHILOSOPHER'
  | 'HOTHEAD'
  | 'GENTLEMAN'

export interface CPUManager {
  id:          string
  name:        string
  clubId:      string
  personality: ManagerPersonality
  experience:  number   // tahun
  reputation:  number   // 1–100
  favTactic:   string
  pressStyle:  'AGGRESSIVE' | 'RESERVED' | 'DIPLOMATIC'
  transferPref:'YOUTH' | 'BIG_SPEND' | 'FREE_AGENT' | 'BALANCED'
  headToHead:  Record<string, { wins: number; draws: number; losses: number }>
}

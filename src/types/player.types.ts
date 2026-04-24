// ─── ENUMS ────────────────────────────────────────────────────────────────────

export type Position =
  | 'GK'
  | 'RB' | 'CB' | 'LB'
  | 'CDM' | 'CM' | 'CAM'
  | 'RM' | 'LM' | 'RW' | 'LW'
  | 'ST' | 'CF'
  | 'RWB' | 'LWB'

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'ATK'

export type PlayerDevelopmentType =
  | 'LATE_BLOOMER'
  | 'EARLY_BLOOMER'
  | 'INSTANT_PRODIGY'
  | 'CONSISTENT_GROWER'

export type InjuryType =
  | 'NONE'
  | 'MUSCLE_STRAIN'
  | 'BRUISE'
  | 'MINOR_KNOCK'
  | 'HAMSTRING'
  | 'ANKLE_SPRAIN'
  | 'KNEE_CARTILAGE'
  | 'ACL'
  | 'FRACTURE'
  | 'CONCUSSION'

export type InjurySeverity = 'NONE' | 'LIGHT' | 'MEDIUM' | 'SEVERE'

export type PlayerRegion =
  | 'jawa'
  | 'sunda'
  | 'batak'
  | 'minang'
  | 'bugis'
  | 'melayu'
  | 'maluku_papua'
  | 'betawi'

// ─── SKILLS ───────────────────────────────────────────────────────────────────

export interface PlayerSkills {
  goalkeeping: number  // 1–20
  defending:   number
  playmaking:  number
  scoring:     number
  winger:      number
  passing:     number
  physical:    number
  // Secondary (tidak dilatih langsung)
  leadership:  number
  experience:  number
  stamina:     number
}

// ─── STATUS DINAMIS ────────────────────────────────────────────────────────────

export interface PlayerDynamicStatus {
  condition:     number   // 0–100%
  form:          number   // 1–10
  moral:         number   // 1–10
  injuryType:    InjuryType
  injurySeverity:InjurySeverity
  injuryWeeksLeft: number
  injuryHistory: InjuryRecord[]
}

export interface InjuryRecord {
  season:    number
  week:      number
  type:      InjuryType
  severity:  InjurySeverity
  weeksOut:  number
}

// ─── STATISTIK ─────────────────────────────────────────────────────────────────

export interface PlayerSeasonStats {
  season:      number
  appearances: number
  goals:       number
  assists:     number
  yellowCards: number
  redCards:    number
  avgRating:   number
  cleanSheets: number  // untuk GK
  minutesPlayed: number
}

export interface PlayerCareerStats {
  totalApps:    number
  totalGoals:   number
  totalAssists: number
  totalYellow:  number
  totalRed:     number
  avgRating:    number
  nationalCaps: number
  seasons:      PlayerSeasonStats[]
}

// ─── KONTRAK ──────────────────────────────────────────────────────────────────

export interface PlayerContract {
  weeklySalary:   number
  contractYears:  number   // sisa tahun
  signingBonus:   number
  releaseClause:  number | null
  loyaltyBonus:   number | null  // dibayar jika masih di klub setelah kontrak selesai
  performanceBonus: number | null
  noTransferClause: boolean
  minAppearanceClause: number | null  // min laga per musim atau bisa pergi gratis
}

// ─── PEMAIN ───────────────────────────────────────────────────────────────────

export interface Player {
  id:           string
  name:         string
  region:       PlayerRegion
  birthCity:    string
  position:     Position
  secondaryPositions: Position[]
  age:          number
  nationality:  'Indonesia'
  developmentType: PlayerDevelopmentType
  potential:    number  // 1–20, hidden (hanya terlihat dengan youth coach bagus)
  potentialRevealed: boolean

  skills:       PlayerSkills
  skillsAtSeasonStart: PlayerSkills  // untuk tracking perkembangan

  status:       PlayerDynamicStatus

  contract:     PlayerContract
  marketValue:  number
  isTransferListed: boolean
  isOnLoan:     boolean
  loanClub:     string | null

  careerStats:  PlayerCareerStats

  // XP untuk naik level tiap skill
  skillXP:      Record<keyof PlayerSkills, number>

  // Mentor
  mentorId:     string | null  // ID veteran yang membimbing
  studentId:    string | null  // ID pemain yang dibimbing

  // Meta
  joinedSeason: number
  joinedWeek:   number
  transferFeeWhenJoined: number
}

// ─── HELPER TYPES ─────────────────────────────────────────────────────────────

export type SkillKey = keyof PlayerSkills

export interface PlayerMatchPerformance {
  playerId:  string
  rating:    number
  goals:     number
  assists:   number
  yellowCards: number
  redCard:   boolean
  minutesPlayed: number
  wasSubstituted: boolean
  conditionEnd: number
  isGK?:     boolean
  cleanSheet?: boolean
}

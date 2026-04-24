import type { Position } from './player.types'

// ─── FILOSOFI KLUB ────────────────────────────────────────────────────────────

export type ClubPhilosophy =
  | 'AKADEMI_FIRST'
  | 'BIG_SPENDING'
  | 'LOKAL_PRIDE'
  | 'TOTAL_FOOTBALL'
  | 'DEFENSIVE_FORTRESS'
  | 'COUNTER_ATTACK'
  | 'STAR_SYSTEM'
  | 'BALANCED'

export type ClubRegion =
  | 'sumatera'
  | 'jawa'
  | 'kalimantan'
  | 'sulawesi'
  | 'bali_ntt'
  | 'maluku_papua'
  | 'jabodetabek'

// ─── INFRASTRUKTUR ────────────────────────────────────────────────────────────

export interface ClubInfrastructure {
  stadiumLevel:    1 | 2 | 3 | 4
  stadiumName:     string
  stadiumCapacity: number
  trainingLevel:   1 | 2 | 3 | 4
  academyLevel:    0 | 1 | 2 | 3 | 4
  medicalLevel:    1 | 2 | 3
}

// ─── KEUANGAN ─────────────────────────────────────────────────────────────────

export interface ClubFinances {
  balance:          number
  weeklyWage:       number  // total gaji semua pemain + staff
  weeklyIncome:     number  // rata-rata pemasukan per pekan
  transferBudget:   number  // alokasi khusus transfer
  seasonIncome:     number  // akumulasi pemasukan musim ini
  seasonExpenditure:number  // akumulasi pengeluaran musim ini
  debtWeeks:        number  // berapa pekan berturut defisit
  sponsorIncome:    number  // per pekan dari sponsor
  merchandiseIncome:number  // per pekan dari merchandise
}

export interface FinanceTransaction {
  week:        number
  season:      number
  type:        'INCOME' | 'EXPENSE'
  category:    'TICKET' | 'PRIZE' | 'SPONSOR' | 'MERCHANDISE' | 'TRANSFER_IN' | 'TRANSFER_OUT' | 'WAGE' | 'MAINTENANCE' | 'TRAINING' | 'SCOUTING' | 'UPGRADE' | 'OTHER'
  amount:      number
  description: string
}

// ─── SPONSOR ──────────────────────────────────────────────────────────────────

export type SponsorTier = 'NATIONAL' | 'REGIONAL' | 'LOCAL'
export type SponsorSlot = 'MAIN' | 'SUPPORTING_1' | 'SUPPORTING_2' | 'SUPPORTING_3' | 'ACADEMY'

export interface Sponsor {
  id:           string
  name:         string
  category:     string
  tier:         SponsorTier
  slot:         SponsorSlot
  weeklyValue:  number
  contractSeasons: number
  minPosition:  number | null  // posisi akhir liga minimum
  degradationClause: boolean   // kontrak batal jika degradasi
  performanceBonus: number     // bonus jika juara
}

// ─── KLUB ─────────────────────────────────────────────────────────────────────

export interface Club {
  id:           string
  name:         string
  shortName:    string   // 3 huruf
  city:         string
  region:       ClubRegion
  badge:        string   // emoji
  colorPrimary: string   // hex
  colorSecondary: string
  foundedYear:  number
  motto:        string
  philosophy:   ClubPhilosophy

  infrastructure: ClubInfrastructure
  finances:       ClubFinances
  sponsors:       Sponsor[]
  financeHistory: FinanceTransaction[]

  reputation:     number   // 1–100
  internationalReputation: number  // 1–100
  fanBase:        number   // jumlah suporter
  fanMood:        number   // 1–10
  fanLoyalty:     number   // 1–10

  // Rivalitas
  rivalClubIds:   string[]
}

// ─── LINEUP & TAKTIK ─────────────────────────────────────────────────────────

export type Formation =
  | '4-4-2'
  | '4-3-3'
  | '3-5-2'
  | '4-2-3-1'
  | '5-3-2'
  | '4-1-4-1'
  | '3-4-3'

export type Mentality =
  | 'VERY_DEFENSIVE'
  | 'DEFENSIVE'
  | 'BALANCED'
  | 'ATTACKING'
  | 'VERY_ATTACKING'

export type PressingIntensity =
  | 'NONE'
  | 'MEDIUM'
  | 'HIGH'
  | 'GEGENPRESSING'

export type Tempo =
  | 'SLOW_BUILDUP'
  | 'NORMAL'
  | 'DIRECT'
  | 'LONG_BALL'

export type AttackFocus =
  | 'LEFT_WING'
  | 'MIX_LEFT'
  | 'CENTER'
  | 'MIX'
  | 'RIGHT_WING'
  | 'MIX_RIGHT'

export interface TeamInstructions {
  mentality:       Mentality
  pressing:        PressingIntensity
  tempo:           Tempo
  attackFocus:     AttackFocus
}

export interface SetPieceTakers {
  cornerRight:    string | null  // player ID
  cornerLeft:     string | null
  freeKick:       string | null
  penaltyMain:    string | null
  penaltyBackup:  string | null
}

export interface PlayerInstruction {
  playerId:       string
  aggressiveness: 'LOW' | 'NORMAL' | 'HIGH'
  freedom:        'STRICT' | 'NORMAL' | 'FREE'
}

export interface Tactics {
  formation:         Formation
  instructions:      TeamInstructions
  setPieceTakers:    SetPieceTakers
  playerInstructions:PlayerInstruction[]
  tacticFamiliarity: number  // 0–100
  cornerVariant:     'FAR_POST' | 'SHORT' | 'NEAR_POST'
  cornerDefense:     'ZONAL' | 'MAN_MARKING'
  wallSize:          3 | 4 | 5 | 6
}

export interface Lineup {
  formation:  Formation
  playerIds:  string[]  // 11 IDs, ordered by position
  benchIds:   string[]  // max 7 subs
  tactics:    Tactics
  captainId:  string | null
  viceCaptainId: string | null
}

// ─── POSISI DI FORMASI ────────────────────────────────────────────────────────

export interface FormationSlot {
  index:    number
  position: Position
  x:        number  // 0–100 (percentage)
  y:        number  // 0–100 (percentage)
}

export type FormationDefinition = {
  label:   string
  slots:   FormationSlot[]
}

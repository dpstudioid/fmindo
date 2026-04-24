// ─── GAME VERSION ─────────────────────────────────────────────────────────────

export const GAME_VERSION = '0.1.0'

// ─── WAKTU ────────────────────────────────────────────────────────────────────

export const TOTAL_WEEKS_PER_SEASON  = 34
export const PRESEASON_WEEKS         = 2
export const FIRST_HALF_MATCHDAYS    = 15
export const MID_SEASON_WEEK         = 19
export const SECOND_HALF_MATCHDAYS   = 15

// Divisi → jumlah matchday
export const MATCHDAYS_PER_DIVISION: Record<number, number> = {
  3: 30,
  2: 26,
  1: 22,
}

// Divisi → jumlah tim
export const TEAMS_PER_DIVISION: Record<number, number> = {
  3: 16,
  2: 14,
  1: 12,
}

// ─── KEUANGAN ─────────────────────────────────────────────────────────────────

export const STARTING_BUDGET: Record<string, number> = {
  EASY:   80_000,
  NORMAL: 50_000,
  HARD:   35_000,
  LEGEND: 20_000,
}

export const PRIZE_MONEY = {
  WIN:           500,
  DRAW:          200,
  DIVISION_3_CHAMPION:  30_000,
  DIVISION_2_CHAMPION:  60_000,
  DIVISION_1_CHAMPION: 150_000,
  DIVISION_3_RUNNER_UP: 15_000,
  DIVISION_2_RUNNER_UP: 30_000,
  DIVISION_1_RUNNER_UP: 60_000,
  PROMOTION_BONUS:      10_000,
  PIALA_CHAMPION:       75_000,
  PIALA_RUNNER_UP:      30_000,
  PIALA_SEMI:           12_000,
  PIALA_QUARTER:         5_000,
}

export const TICKET_PRICE_PER_DIVISION: Record<number, number> = {
  3: 50_000,   // dalam IDR atau unit game
  2: 80_000,
  1: 120_000,
}

export const MERCHANDISE_BASE_RATE = 0.03  // 3% fan base beli per pekan

// ─── PEMAIN ───────────────────────────────────────────────────────────────────

export const MAX_SQUAD_SIZE     = 25
export const MIN_SQUAD_SIZE     = 16
export const LINEUP_SIZE        = 11
export const MAX_BENCH_SIZE     = 7
export const MAX_SUBSTITUTIONS  = 3

export const SKILL_MIN = 1
export const SKILL_MAX = 20

export const XP_PER_LEVEL_MULTIPLIER = 150  // XP butuh = level × 150

export const CONDITION_DECAY_MATCH  = 18    // kondisi turun per 90 menit
export const CONDITION_RECOVERY_REST = 20   // kondisi naik per minggu istirahat

// ─── SKILL WEIGHTS PER POSISI (untuk menghitung overall) ──────────────────────

export const SKILL_WEIGHTS_BY_POSITION: Record<string, Partial<Record<string, number>>> = {
  GK:  { goalkeeping: 0.50, defending: 0.20, physical: 0.15, passing: 0.10, playmaking: 0.05 },
  CB:  { defending: 0.40, physical: 0.25, playmaking: 0.15, passing: 0.10, goalkeeping: 0.10 },
  RB:  { defending: 0.30, winger: 0.25, physical: 0.20, passing: 0.15, playmaking: 0.10 },
  LB:  { defending: 0.30, winger: 0.25, physical: 0.20, passing: 0.15, playmaking: 0.10 },
  CDM: { defending: 0.35, playmaking: 0.25, physical: 0.20, passing: 0.15, scoring: 0.05 },
  CM:  { playmaking: 0.30, passing: 0.25, defending: 0.20, physical: 0.15, scoring: 0.10 },
  CAM: { playmaking: 0.35, scoring: 0.25, passing: 0.20, winger: 0.15, physical: 0.05 },
  RM:  { winger: 0.30, playmaking: 0.25, scoring: 0.20, passing: 0.15, physical: 0.10 },
  LM:  { winger: 0.30, playmaking: 0.25, scoring: 0.20, passing: 0.15, physical: 0.10 },
  RW:  { winger: 0.35, scoring: 0.30, playmaking: 0.15, passing: 0.10, physical: 0.10 },
  LW:  { winger: 0.35, scoring: 0.30, playmaking: 0.15, passing: 0.10, physical: 0.10 },
  ST:  { scoring: 0.40, physical: 0.25, winger: 0.15, playmaking: 0.10, passing: 0.10 },
  CF:  { scoring: 0.35, playmaking: 0.25, winger: 0.20, physical: 0.10, passing: 0.10 },
  RWB: { winger: 0.30, defending: 0.25, physical: 0.20, passing: 0.15, playmaking: 0.10 },
  LWB: { winger: 0.30, defending: 0.25, physical: 0.20, passing: 0.15, playmaking: 0.10 },
}

// ─── USIA ─────────────────────────────────────────────────────────────────────

export const AGE_MULTIPLIER: Record<number, number> = {
  15: 1.6, 16: 1.7, 17: 1.8, 18: 1.7, 19: 1.6,
  20: 1.5, 21: 1.4, 22: 1.3, 23: 1.2, 24: 1.1,
  25: 1.05, 26: 1.0, 27: 0.95, 28: 0.88, 29: 0.78,
  30: 0.65, 31: 0.50, 32: 0.35, 33: 0.22, 34: 0.12,
}

export const RETIREMENT_AGE: Record<string, { min: number; max: number }> = {
  GK:  { min: 36, max: 43 },
  CB:  { min: 34, max: 39 },
  CDM: { min: 34, max: 38 },
  RB:  { min: 33, max: 37 },
  LB:  { min: 33, max: 37 },
  CM:  { min: 33, max: 37 },
  CAM: { min: 33, max: 37 },
  RM:  { min: 32, max: 36 },
  LM:  { min: 32, max: 36 },
  RW:  { min: 32, max: 35 },
  LW:  { min: 32, max: 35 },
  ST:  { min: 33, max: 36 },
  CF:  { min: 33, max: 36 },
}

// ─── INFRASTRUKTUR ────────────────────────────────────────────────────────────

export const STADIUM_DATA = {
  1: { capacity: 2_000,  maintenance: 500,   upgradeCost: 0 },
  2: { capacity: 5_000,  maintenance: 1_200, upgradecost: 80_000 },
  3: { capacity: 12_000, maintenance: 2_500, upgradesCost: 250_000 },
  4: { capacity: 30_000, maintenance: 5_000, upgradeCost: 800_000 },
}

export const TRAINING_DATA = {
  1: { slots: 2, xpBonus: 0,    upgradeCost: 0 },
  2: { slots: 3, xpBonus: 0.10, upgradeCost: 100_000 },
  3: { slots: 4, xpBonus: 0.20, upgradeCost: 300_000 },
  4: { slots: 5, xpBonus: 0.35, upgradeCost: 700_000 },
}

export const ACADEMY_DATA = {
  0: { playersPerSeason: 0, minTier: null,         upgradeCost: 0 },
  1: { playersPerSeason: 3, minTier: 'ORDINARY',   upgradeCost: 50_000 },
  2: { playersPerSeason: 5, minTier: 'PROMISING',  upgradeCost: 150_000 },
  3: { playersPerSeason: 7, minTier: 'TALENTED',   upgradeCost: 400_000 },
}

export const MEDICAL_DATA = {
  1: { recoveryBonus: 0,    injuryReduction: 0,    upgradeCost: 0 },
  2: { recoveryBonus: 0.25, injuryReduction: 0.10, upgradeCost: 60_000 },
  3: { recoveryBonus: 0.50, injuryReduction: 0.25, upgradeCost: 200_000 },
}

// ─── MATCH ENGINE ─────────────────────────────────────────────────────────────

export const HOME_ADVANTAGE        = 4.0
export const MOMENTUM_MAX          = 8
export const MOMENTUM_MIN          = -8
export const MOMENTUM_DECAY        = 0.92
export const GOAL_PROB_MIN         = 0.05
export const GOAL_PROB_MAX         = 0.80
export const TICKS_PER_MATCH       = 30   // setiap 3 menit
export const INJURY_TIME_MIN       = 1
export const INJURY_TIME_MAX_HALF1 = 4
export const INJURY_TIME_MAX_HALF2 = 6

export const BASE_SHOT_PROBABILITIES = {
  ONE_ON_ONE:   0.52,
  HEADER:       0.32,
  DIRECT_SHOT:  0.30,
  SET_PIECE:    0.25,
  LONG_RANGE:   0.13,
  PENALTY:      0.75,
}

// ─── SCOUTING ─────────────────────────────────────────────────────────────────

export const SCOUTING_REGION_CONFIG = {
  sumatera:     { cost: 2_000, durationMin: 2, durationMax: 3, gemsChance: 0.12 },
  jawa:         { cost: 2_500, durationMin: 2, durationMax: 3, gemsChance: 0.15 },
  kalimantan:   { cost: 3_000, durationMin: 3, durationMax: 4, gemsChance: 0.13 },
  sulawesi:     { cost: 3_000, durationMin: 3, durationMax: 4, gemsChance: 0.14 },
  bali_ntt:     { cost: 2_500, durationMin: 2, durationMax: 3, gemsChance: 0.16 },
  maluku_papua: { cost: 4_000, durationMin: 4, durationMax: 5, gemsChance: 0.20 },
  jabodetabek:  { cost: 5_000, durationMin: 1, durationMax: 2, gemsChance: 0.08 },
}

export const PLAYER_TIER_PROBABILITIES = {
  ORDINARY:  0.60,
  PROMISING: 0.25,
  TALENTED:  0.12,
  WONDERKID: 0.03,
}

// ─── SEASON INFLATION ─────────────────────────────────────────────────────────

export const SEASON_INFLATION_RATE = 1.08  // 8% per musim

// ─── MAX STAFF PER DIVISI ─────────────────────────────────────────────────────

export const MAX_STAFF_PER_DIVISION: Record<number, number> = {
  3: 3,
  2: 5,
  1: 8,
}

import type { Club, Player, Staff } from '@/types'
import { PRIZE_MONEY, TICKET_PRICE_PER_DIVISION, MERCHANDISE_BASE_RATE, SEASON_INFLATION_RATE } from '@/constants'
import { randInt } from '@/utils/mathUtils'

// ─── WEEKLY WAGES ────────────────────────────────────────────────────────────

export function calculateTotalWeeklyWages(players: Player[], staff: Staff[]): number {
  const playerWages = players.reduce((s, p) => s + p.contract.weeklySalary, 0)
  const staffWages  = staff.reduce((s, st) => s + st.weeklySalary, 0)
  return playerWages + staffWages
}

// ─── TICKET REVENUE ───────────────────────────────────────────────────────────

export function calculateTicketRevenue(
  club:      Club,
  division:  1 | 2 | 3,
  isDerby:   boolean,
  weather:   string,
  recentForm:'W' | 'D' | 'L'[],
): number {
  const capacity = club.infrastructure.stadiumCapacity
  const price    = TICKET_PRICE_PER_DIVISION[division] ?? 50_000

  let occupancy = 0.40
  occupancy += ((club.fanMood - 5) / 10) * 0.25
  if (isDerby)                 occupancy += 0.30
  if (weather === 'HEAVY_RAIN') occupancy -= 0.15
  if (weather === 'STORM')      occupancy -= 0.25

  // Recent form boost
  const formStr = Array.isArray(recentForm) ? recentForm.join('') : ''
  if (formStr.includes('WWW')) occupancy += 0.10
  if (formStr.includes('LLL')) occupancy -= 0.08

  occupancy = Math.min(1.0, Math.max(0.05, occupancy))
  return Math.round(capacity * occupancy * (price / 1000))  // scaled to game units
}

// ─── MERCHANDISE REVENUE ──────────────────────────────────────────────────────

export function calculateMerchandiseRevenue(club: Club): number {
  const base = club.fanBase * MERCHANDISE_BASE_RATE
  const moodBonus = club.fanMood >= 8 ? 1.3 : club.fanMood >= 6 ? 1.0 : 0.75
  return Math.round(base * moodBonus * 150 / 1000)  // scaled
}

// ─── PRIZE MONEY ─────────────────────────────────────────────────────────────

export function getMatchPrizeMoney(result: 'WIN' | 'DRAW' | 'LOSS'): number {
  return result === 'WIN' ? PRIZE_MONEY.WIN : result === 'DRAW' ? PRIZE_MONEY.DRAW : 0
}

export function getSeasonPrizeMoney(
  position: number,
  division: 1 | 2 | 3,
  isChampion: boolean,
  isRunnerUp: boolean,
): number {
  if (isChampion) return division === 1 ? PRIZE_MONEY.DIVISION_1_CHAMPION : division === 2 ? PRIZE_MONEY.DIVISION_2_CHAMPION : PRIZE_MONEY.DIVISION_3_CHAMPION
  if (isRunnerUp) return division === 1 ? PRIZE_MONEY.DIVISION_1_RUNNER_UP : division === 2 ? PRIZE_MONEY.DIVISION_2_RUNNER_UP : PRIZE_MONEY.DIVISION_3_RUNNER_UP
  if (position <= 3) return PRIZE_MONEY.PROMOTION_BONUS
  return 0
}

// ─── MAINTENANCE COST ────────────────────────────────────────────────────────

export function getWeeklyMaintenanceCost(club: Club): number {
  const stadiumMaintenance = [500, 1_200, 2_500, 5_000][club.infrastructure.stadiumLevel - 1] ?? 500
  const trainingMaintenance = club.infrastructure.trainingLevel * 200
  return stadiumMaintenance + trainingMaintenance
}

// ─── INFLATION ───────────────────────────────────────────────────────────────

export function applySeasonInflation(players: Player[]): Player[] {
  return players.map(p => ({
    ...p,
    marketValue: Math.round(p.marketValue * SEASON_INFLATION_RATE / 500) * 500,
    contract: {
      ...p.contract,
      // Gaji tidak naik otomatis — pemain yang minta naik sendiri
    },
  }))
}

// ─── DEBT CHECK ───────────────────────────────────────────────────────────────

export function checkDebtStatus(club: Club): { isInDebt: boolean; weeksCritical: boolean } {
  const isInDebt     = club.finances.balance < 0
  const weeksCritical= club.finances.debtWeeks >= 4
  return { isInDebt, weeksCritical }
}

// ─── FAN MOOD UPDATE ──────────────────────────────────────────────────────────

export function updateFanMood(
  currentMood: number,
  result:      'WIN' | 'DRAW' | 'LOSS',
  isDerby:     boolean,
): number {
  const change = result === 'WIN'  ? (isDerby ? 1.5 : 0.5)
    : result === 'DRAW' ? 0
    : (isDerby ? -1.0 : -0.5)

  return Math.min(10, Math.max(1, currentMood + change))
}

// ─── SPONSOR INCOME ──────────────────────────────────────────────────────────

export function calculateSponsorIncome(club: Club): number {
  return club.sponsors.reduce((sum, s) => sum + s.weeklyValue, 0)
}



import type { GameState, Club, Player, League, Season } from '@/types'
import {
  generateCPUClubs, generateCPUManagers, generateLeague,
  generateReferees, sortLeagueTable,
} from '@/generators/leagueGenerator'
import { generateLeagueSchedule } from '@/generators/scheduleGenerator'
import { generateSquad } from '@/generators/playerGenerator'
import { calculateMarketValue } from '@/generators/playerGenerator'
import { applySeasonalDecline, applySecondaryGrowth, agePlayer } from './playerEngine'
import { SEASON_INFLATION_RATE, TEAMS_PER_DIVISION } from '@/constants'
import { randInt } from '@/utils/mathUtils'
import { nanoid } from '@/utils/nanoid'

// ─── SEASON END RESULT ────────────────────────────────────────────────────────

export interface SeasonEndResult {
  position:   number
  isChampion: boolean
  isPromoted: boolean
  isDegraded: boolean
  newDivision:1 | 2 | 3
  prizeMoney: number
  topScorer:  { name: string; goals: number } | null
  topAssist:  { name: string; assists: number } | null
  mvp:        { name: string; rating: number } | null
  seasonRecord: Season
}

// ─── ANALYSE SEASON END ───────────────────────────────────────────────────────

export function analyseSeasonEnd(state: GameState): SeasonEndResult {
  const sorted   = sortLeagueTable(state.league.table)
  const myRow    = sorted.find(r => r.clubId === state.club.id)
  const position = myRow?.position ?? sorted.length
  const total    = sorted.length

  const promSlots = state.division === 3 ? 3 : 2
  const degSlots  = 3

  const isChampion = position === 1
  const isPromoted = position <= promSlots && state.division > 1
  const isDegraded = position > total - degSlots && state.division < 3

  let newDivision = state.division as 1 | 2 | 3
  if (isPromoted) newDivision = (state.division - 1) as 1 | 2 | 3
  if (isDegraded) newDivision = (state.division + 1) as 1 | 2 | 3

  // Prize money
  const PRIZE: Record<string, number> = {
    div3_champion: 30_000, div2_champion: 60_000, div1_champion: 150_000,
    div3_runner:   15_000, div2_runner:   30_000,  div1_runner:   60_000,
    promoted:      10_000,
  }
  let prizeMoney = 0
  if (isChampion) prizeMoney = PRIZE[`div${state.division}_champion`] ?? 0
  else if (position === 2) prizeMoney = PRIZE[`div${state.division}_runner`] ?? 0
  else if (isPromoted) prizeMoney = PRIZE.promoted

  // Stats
  const myMatches = state.schedule.filter(m =>
    m.isPlayed &&
    (m.homeClubId === state.club.id || m.awayClubId === state.club.id)
  )

  const goalMap: Record<string, number>   = {}
  const assistMap: Record<string, number> = {}
  const ratingMap: Record<string, number[]> = {}

  for (const match of myMatches) {
    if (!match.report) continue
    for (const perf of match.report.performances) {
      if (!state.players.some(p => p.id === perf.playerId)) continue
      goalMap[perf.playerId]   = (goalMap[perf.playerId]   ?? 0) + perf.goals
      assistMap[perf.playerId] = (assistMap[perf.playerId] ?? 0) + perf.assists
      if (!ratingMap[perf.playerId]) ratingMap[perf.playerId] = []
      ratingMap[perf.playerId].push(perf.rating)
    }
  }

  const topScorerEntry = Object.entries(goalMap).sort((a, b) => b[1] - a[1])[0]
  const topAssistEntry = Object.entries(assistMap).sort((a, b) => b[1] - a[1])[0]
  const avgRatings     = Object.entries(ratingMap).map(([id, rs]) => [id, rs.reduce((s, v) => s + v, 0) / rs.length] as [string, number])
  const mvpEntry       = avgRatings.sort((a, b) => b[1] - a[1])[0]

  const findName = (id: string) => state.players.find(p => p.id === id)?.name ?? '—'

  const topScorer = topScorerEntry ? { name: findName(topScorerEntry[0]), goals: topScorerEntry[1] } : null
  const topAssist = topAssistEntry ? { name: findName(topAssistEntry[0]), assists: topAssistEntry[1] } : null
  const mvp       = mvpEntry       ? { name: findName(mvpEntry[0]),  rating: Math.round(mvpEntry[1] * 10) / 10 } : null

  const seasonRecord: Season = {
    number:   state.season,
    division: state.division,
    startWeek:1,
    endWeek:  state.week,
    champion: isChampion ? state.club.id : sorted[0]?.clubId ?? null,
    promoted: sorted.slice(0, promSlots).map(r => r.clubId),
    relegated:sorted.slice(total - degSlots).map(r => r.clubId),
    awards: {
      mvp:         mvpEntry?.[0] ?? null,
      topScorer:   topScorerEntry?.[0] ?? null,
      topAssist:   topAssistEntry?.[0] ?? null,
      bestGK:      null,
      youngPlayer: null,
      bestManager: null,
    },
  }

  return { position, isChampion, isPromoted, isDegraded, newDivision, prizeMoney, topScorer, topAssist, mvp, seasonRecord }
}

// ─── BUILD NEW SEASON ─────────────────────────────────────────────────────────

export function buildNewSeason(state: GameState, result: SeasonEndResult): GameState {
  const { newDivision, prizeMoney } = result
  const newSeason = state.season + 1

  // Age + develop + decline all players
  let players = state.players.map(p => {
    let updated = agePlayer(p)
    updated = applySeasonalDecline(updated)
    updated = applySecondaryGrowth(updated)
    // Reduce contract years
    updated = {
      ...updated,
      contract: {
        ...updated.contract,
        contractYears: Math.max(0, updated.contract.contractYears - 1),
      },
      skillsAtSeasonStart: { ...updated.skills },
      marketValue: calculateMarketValue(updated, newDivision),
    }
    return updated
  })

  // Remove players whose contracts expired (contractYears = 0) — they leave
  const leavingPlayers = players.filter(p => p.contract.contractYears <= 0)
  players = players.filter(p => p.contract.contractYears > 0)

  // Generate new CPU clubs for new division
  const cpuClubs   = generateCPUClubs(state.club.id, newDivision)
  const allClubIds = [state.club.id, ...cpuClubs.map(c => c.id)]

  // Generate new CPU players
  const cpuPlayers = cpuClubs.flatMap(club =>
    generateSquad(18)
  )

  // Apply inflation to all player values
  const allPlayers = [...players, ...cpuPlayers].map(p => ({
    ...p,
    marketValue: Math.round(p.marketValue * SEASON_INFLATION_RATE / 500) * 500,
    contract: {
      ...p.contract,
      weeklySalary: Math.round(p.contract.weeklySalary * (1 + (newDivision < state.division ? 0.15 : 0.05)) / 100) * 100,
    },
  }))

  // New league & schedule
  const newLeague   = generateLeague(allClubIds, newDivision, newSeason)
  const newSchedule = generateLeagueSchedule(allClubIds, newSeason, newDivision)
  const newManagers = generateCPUManagers(cpuClubs)
  const newReferees = generateReferees(12)

  // Update club
  const updatedClub: Club = {
    ...state.club,
    finances: {
      ...state.club.finances,
      balance:          state.club.finances.balance + prizeMoney,
      seasonIncome:     0,
      seasonExpenditure:0,
      debtWeeks:        0,
    },
    // Upgrade reputation on promotion
    reputation: result.isPromoted
      ? Math.min(100, state.club.reputation + 15)
      : result.isDegraded
        ? Math.max(0, state.club.reputation - 12)
        : state.club.reputation + (result.isChampion ? 10 : 2),
    fanBase: result.isPromoted
      ? Math.round(state.club.fanBase * 1.20)
      : result.isDegraded
        ? Math.round(state.club.fanBase * 0.85)
        : Math.round(state.club.fanBase * 1.05),
  }

  // Board expectation for new division
  const boardExpectation = buildBoardExpectation(newDivision, TEAMS_PER_DIVISION[newDivision])

  // Update manager stats
  const updatedManager = {
    ...state.manager,
    highestDivision: Math.min(state.manager.highestDivision, newDivision),
    titleWon:        state.manager.titleWon + (result.isChampion ? 1 : 0),
    legacyScore:     calculateLegacyScore(state.manager, result),
  }

  const newState: GameState = {
    ...state,
    version:     state.version,
    season:      newSeason,
    week:        1,
    division:    newDivision,
    club:        updatedClub,
    players,
    allClubs:    [updatedClub, ...cpuClubs],
    allPlayers:  allPlayers,
    cpuManagers: newManagers,
    referees:    newReferees,
    league:      newLeague,
    schedule:    newSchedule,
    manager:     updatedManager,
    isTransferWindow: true,
    weeklyTraining:   null,
    transferWindowBids: 0,
    boardExpectation,
    seasonHistory: [...state.seasonHistory, result.seasonRecord],
    // Keep inbox, staff, achievements, hallOfFame
  }

  return newState
}

// ─── BOARD EXPECTATION ────────────────────────────────────────────────────────

function buildBoardExpectation(division: 1 | 2 | 3, totalTeams: number) {
  const labels: Record<number, { min: string; target: string; dream: string }> = {
    3: { min: 'Hindari degradasi', target: 'Finish top 8',  dream: 'Masuk top 3 & promosi' },
    2: { min: 'Hindari degradasi', target: 'Finish top 6',  dream: 'Promosi ke Liga Premier' },
    1: { min: 'Hindari degradasi', target: 'Finish top 4',  dream: 'Juara Liga Premier' },
  }
  const { min, target, dream } = labels[division]

  return {
    minimum:       min,
    target,
    dream,
    minPosition:        totalTeams - 3,
    targetPosition:     Math.ceil(totalTeams / 2),
    dreamPosition:      division === 1 ? 1 : 3,
    budgetIfMinMet:    5_000,
    budgetIfTargetMet: 15_000,
    budgetIfDreamMet:  40_000,
  }
}

// ─── LEGACY SCORE ─────────────────────────────────────────────────────────────

function calculateLegacyScore(manager: GameState['manager'], result: SeasonEndResult): number {
  let delta = 0
  if (result.isChampion)  delta += 500
  if (result.isPromoted)  delta += 200
  if (result.isDegraded)  delta -= 150
  delta += manager.totalWins * 5
  return Math.max(0, manager.legacyScore + delta)
}

// ─── CONTRACT EXPIRY CHECK ────────────────────────────────────────────────────

export function getExpiringContracts(players: Player[]): Player[] {
  return players.filter(p => p.contract.contractYears <= 1)
}

export function renewContract(
  player:       Player,
  weeklySalary: number,
  years:        number,
): Player {
  return {
    ...player,
    contract: {
      ...player.contract,
      weeklySalary,
      contractYears: years,
    },
    status: {
      ...player.status,
      moral: Math.min(10, player.status.moral + 1.0),
    },
  }
}

import type {
  GameState, Player, ScheduledMatch,
  MatchReport, InboxMessage,
  WeeklyTraining,
} from '@/types'
import { simulateMatch, generateWeather } from './matchEngine'
import {
  applyTeamTraining, applyIndividualTraining,
  applyFormFluctuation, applyInjuryRecovery,
  applySeasonalDecline, applySecondaryGrowth, agePlayer,
} from './playerEngine'
import {
  calculateTotalWeeklyWages, getWeeklyMaintenanceCost,
  updateFanMood, getMatchPrizeMoney, calculateSponsorIncome,
  calculateMerchandiseRevenue,
} from './economyEngine'
import { checkAchievements } from './achievementEngine'
import { generateWeeklyEvents } from './eventEngine'
import { sortLeagueTable } from '@/generators/leagueGenerator'
import { getMatchdayMatches } from '@/generators/scheduleGenerator'
import { calculateMarketValue } from '@/generators/playerGenerator'
import { nanoid } from '@/utils/nanoid'
import { pickRandom, randInt } from '@/utils/mathUtils'
import {
  TOTAL_WEEKS_PER_SEASON, PRESEASON_WEEKS,
} from '@/constants'

// ─── WEEK RESULT ──────────────────────────────────────────────────────────────

export interface WeekResult {
  newState:       GameState
  matchReports:   MatchReport[]
  inboxMessages:  InboxMessage[]
  notifications:  Array<{ msg: string; type: 'success' | 'info' | 'warning' | 'error' }>
  isSeasonEnd:    boolean
}

// ─── MAIN WEEK PROCESSOR ─────────────────────────────────────────────────────

export function processWeek(state: GameState): WeekResult {
  let s = deepClone(state)
  const reports:       MatchReport[]  = []
  const inbox:         InboxMessage[] = []
  const notifications: WeekResult['notifications'] = []

  // ── 1. TRAINING ────────────────────────────────────────────────────────────
  if (s.weeklyTraining) {
    s = applyWeeklyTraining(s, s.weeklyTraining)
  }

  // ── 2. INJURY RECOVERY ─────────────────────────────────────────────────────
  s.players = s.players.map(p =>
    applyInjuryRecovery(p, s.club.infrastructure.medicalLevel)
  )

  // ── 3. FORM FLUCTUATION ────────────────────────────────────────────────────
  s.players = s.players.map(p => applyFormFluctuation(p))

  // ── 4. SIMULATE MATCHES ────────────────────────────────────────────────────
  const weekMatches = getMatchdayMatches(s.schedule, s.week, s.season)
  for (const match of weekMatches) {
    const result = processMatch(s, match)
    if (result) {
      reports.push(result.report)
      s = result.newState
      const notif = buildMatchNotification(result.report, match, s)
      if (notif) notifications.push(notif)
    }
  }

  // ── 5. WEEKLY FINANCES ──────────────────────────────────────────────────────
  s = processWeeklyFinances(s, inbox, notifications)

  // ── 6. MARKET VALUES UPDATE ────────────────────────────────────────────────
  s.players = s.players.map(p => ({
    ...p,
    marketValue: calculateMarketValue(p, s.division),
  }))

  // ── 7. EVENTS ──────────────────────────────────────────────────────────────
  const eventMessages = generateWeeklyEvents(s)
  inbox.push(...eventMessages)

  // ── 8. ADVANCE WEEK ────────────────────────────────────────────────────────
  s.week += 1
  s.weeklyTraining = null  // reset — must set new training each week

  // ── 9. TRANSFER WINDOW CHECK ───────────────────────────────────────────────
  s.isTransferWindow = s.week <= PRESEASON_WEEKS || s.week === 19

  // ── 10. SEASON END CHECK ───────────────────────────────────────────────────
  let isSeasonEnd = false
  if (s.week > TOTAL_WEEKS_PER_SEASON) {
    const seasonEndResult = processSeasonEnd(s, inbox, notifications)
    s = seasonEndResult.newState
    isSeasonEnd = true
  }

  // ── 11. CHECK ACHIEVEMENTS ─────────────────────────────────────────────────
  s = checkAchievements(s)

  // ── 12. SAVE TIMESTAMP ─────────────────────────────────────────────────────
  s.savedAt = new Date().toISOString()
  s.playtimeSeconds += 1

  // Attach new inbox messages
  s.inbox = [...s.inbox, ...inbox]

  return { newState: s, matchReports: reports, inboxMessages: inbox, notifications, isSeasonEnd }
}

// ─── TRAINING ─────────────────────────────────────────────────────────────────

function applyWeeklyTraining(state: GameState, training: WeeklyTraining): GameState {
  let players = applyTeamTraining(
    state.players,
    training.team,
    state.staff,
    state.club.infrastructure.trainingLevel,
  )

  for (const ind of training.individual) {
    const idx = players.findIndex(p => p.id === ind.playerId)
    if (idx >= 0) {
      players[idx] = applyIndividualTraining(
        players[idx],
        ind,
        state.staff,
        state.club.infrastructure.trainingLevel,
      )
    }
  }

  return { ...state, players }
}

// ─── MATCH PROCESSING ─────────────────────────────────────────────────────────

interface MatchProcessResult {
  report:   MatchReport
  newState: GameState
}

function processMatch(state: GameState, match: ScheduledMatch): MatchProcessResult | null {
  const isMyMatch = match.homeClubId === state.club.id || match.awayClubId === state.club.id
  const isHome    = match.homeClubId === state.club.id
  const weather   = generateWeather(state.club.region, state.week)
  const referee   = pickRandom(state.referees)

  // Get clubs & players
  const homeClub = state.allClubs.find(c => c.id === match.homeClubId)
  const awayClub = state.allClubs.find(c => c.id === match.awayClubId)
  if (!homeClub || !awayClub) return null

  const homePlayers = isHome
    ? state.players
    : state.allPlayers.filter(p => {
        // CPU squad — use available players from allPlayers
        return !state.players.some(mp => mp.id === p.id)
      }).slice(0, 20)

  const awayPlayers = !isHome && isMyMatch
    ? state.players
    : state.allPlayers.filter(p => !state.players.some(mp => mp.id === p.id)).slice(20, 40)

  // Build lineups
  const homeLineupIds = isHome
    ? state.lineup.playerIds
    : generateCPULineup(homePlayers)

  const awayLineupIds = (!isHome && isMyMatch)
    ? state.lineup.playerIds
    : generateCPULineup(awayPlayers)

  const homeLineup = {
    ...state.lineup,
    playerIds: homeLineupIds,
    benchIds:  isHome ? state.lineup.benchIds : homePlayers.slice(11, 18).map(p => p.id),
  }
  const awayLineup = {
    ...state.lineup,
    playerIds: awayLineupIds,
    benchIds:  (!isHome && isMyMatch) ? state.lineup.benchIds : awayPlayers.slice(11, 18).map(p => p.id),
  }

  const result = simulateMatch({
    homeClub, awayClub,
    homePlayers, awayPlayers,
    homeLineup, awayLineup,
    weather, pitchCondition: 'GOOD', referee,
  })

  let newState = { ...state }

  // Mark match as played
  newState.schedule = state.schedule.map(m =>
    m.id === match.id ? { ...m, isPlayed: true, report: result.report } : m
  )

  // Update league table if it's a league match
  if (match.competition === 'LEAGUE') {
    newState = updateLeagueTable(newState, match, result.homeGoals, result.awayGoals)
  }

  // If player's match: update condition, prize money, fan mood
  if (isMyMatch) {
    const myGoals  = isHome ? result.homeGoals : result.awayGoals
    const oppGoals = isHome ? result.awayGoals : result.homeGoals
    const matchResult = myGoals > oppGoals ? 'WIN' : myGoals === oppGoals ? 'DRAW' : 'LOSS'

    // Prize money
    const prize = getMatchPrizeMoney(matchResult)
    newState.club = {
      ...newState.club,
      finances: {
        ...newState.club.finances,
        balance:       newState.club.finances.balance + prize,
        seasonIncome:  newState.club.finances.seasonIncome + prize,
      },
      fanMood: updateFanMood(newState.club.fanMood, matchResult, false),
    }

    // Update player condition after match
    newState.players = newState.players.map(p => {
      const perf = result.report.performances.find(pf => pf.playerId === p.id)
      if (!perf) return p
      return {
        ...p,
        status: {
          ...p.status,
          condition: Math.max(5, p.status.condition - 15 - randInt(0, 5)),
          form: Math.min(10, Math.max(1,
            p.status.form + (matchResult === 'WIN' ? 0.5 : matchResult === 'DRAW' ? 0 : -0.5)
          )),
          moral: Math.min(10, Math.max(1,
            p.status.moral + (matchResult === 'WIN' ? 0.5 : matchResult === 'DRAW' ? 0 : -0.3)
          )),
        },
        careerStats: {
          ...p.careerStats,
          totalApps:    p.careerStats.totalApps + 1,
          totalGoals:   p.careerStats.totalGoals + perf.goals,
          totalAssists: p.careerStats.totalAssists + perf.assists,
          totalYellow:  p.careerStats.totalYellow + perf.yellowCards,
          totalRed:     p.careerStats.totalRed + (perf.redCard ? 1 : 0),
          avgRating: p.careerStats.totalApps > 0
            ? (p.careerStats.avgRating * p.careerStats.totalApps + perf.rating) / (p.careerStats.totalApps + 1)
            : perf.rating,
        },
      }
    })

    // Track manager record
    newState.manager = {
      ...newState.manager,
      totalMatches: newState.manager.totalMatches + 1,
      totalWins:    newState.manager.totalWins + (matchResult === 'WIN' ? 1 : 0),
      totalDraws:   newState.manager.totalDraws + (matchResult === 'DRAW' ? 1 : 0),
      totalLosses:  newState.manager.totalLosses + (matchResult === 'LOSS' ? 1 : 0),
    }
  }

  return { report: result.report, newState }
}

function generateCPULineup(players: Player[]): string[] {
  // Simple CPU lineup: best 11 by overall
  const sorted = [...players].sort((a, b) => {
    const aScore = Object.values(a.skills).reduce((s, v) => s + (v as number), 0)
    const bScore = Object.values(b.skills).reduce((s, v) => s + (v as number), 0)
    return bScore - aScore
  })
  return sorted.slice(0, 11).map(p => p.id)
}

// ─── LEAGUE TABLE UPDATE ──────────────────────────────────────────────────────

export function updateLeagueTable(
  state:    GameState,
  match:    ScheduledMatch,
  homeGoals:number,
  awayGoals:number,
): GameState {
  const table = state.league.table.map(row => {
    if (row.clubId === match.homeClubId) {
      const won   = homeGoals > awayGoals ? 1 : 0
      const drawn = homeGoals === awayGoals ? 1 : 0
      const lost  = homeGoals < awayGoals ? 1 : 0
      const pts   = won * 3 + drawn
      const form  = [...row.form, won ? 'W' : drawn ? 'D' : 'L'].slice(-5) as Array<'W'|'D'|'L'>
      return {
        ...row, played: row.played + 1,
        won: row.won + won, drawn: row.drawn + drawn, lost: row.lost + lost,
        gf: row.gf + homeGoals, ga: row.ga + awayGoals,
        gd: row.gd + homeGoals - awayGoals,
        points: row.points + pts, form,
      }
    }
    if (row.clubId === match.awayClubId) {
      const won   = awayGoals > homeGoals ? 1 : 0
      const drawn = awayGoals === homeGoals ? 1 : 0
      const lost  = awayGoals < homeGoals ? 1 : 0
      const pts   = won * 3 + drawn
      const form  = [...row.form, won ? 'W' : drawn ? 'D' : 'L'].slice(-5) as Array<'W'|'D'|'L'>
      return {
        ...row, played: row.played + 1,
        won: row.won + won, drawn: row.drawn + drawn, lost: row.lost + lost,
        gf: row.gf + awayGoals, ga: row.ga + homeGoals,
        gd: row.gd + awayGoals - homeGoals,
        points: row.points + pts, form,
      }
    }
    return row
  })

  return {
    ...state,
    league: { ...state.league, table: sortLeagueTable(table) },
  }
}

// ─── WEEKLY FINANCES ──────────────────────────────────────────────────────────

function processWeeklyFinances(
  state: GameState,
  inbox: InboxMessage[],
  notifications: WeekResult['notifications'],
): GameState {
  const wages       = calculateTotalWeeklyWages(state.players, state.staff)
  const maintenance = getWeeklyMaintenanceCost(state.club)
  const sponsor     = calculateSponsorIncome(state.club)
  const merch       = calculateMerchandiseRevenue(state.club)

  const totalOut = wages + maintenance
  const totalIn  = sponsor + merch

  const newBalance = state.club.finances.balance - totalOut + totalIn
  const isDeficit  = newBalance < 0
  const newDebtWeeks = isDeficit ? state.club.finances.debtWeeks + 1 : 0

  if (isDeficit) {
    notifications.push({ msg: `⚠️ Defisit pekan ini! Balance: ${newBalance.toLocaleString()}`, type: 'warning' })
  }

  if (newDebtWeeks >= 4) {
    inbox.push(buildInboxMessage('SYSTEM', 'URGENT',
      '⚠️ Peringatan Keuangan Kritis',
      `Klub telah defisit selama ${newDebtWeeks} pekan berturut-turut. Jika tidak diperbaiki, board akan mengambil tindakan.`,
      []
    ))
  }

  return {
    ...state,
    club: {
      ...state.club,
      finances: {
        ...state.club.finances,
        balance:          newBalance,
        weeklyWage:       wages,
        seasonIncome:     state.club.finances.seasonIncome + totalIn,
        seasonExpenditure:state.club.finances.seasonExpenditure + totalOut,
        debtWeeks:        newDebtWeeks,
        sponsorIncome:    sponsor,
        merchandiseIncome:merch,
      },
    },
    financeHistory: [
      ...state.financeHistory,
      { season: state.season, week: state.week, balance: newBalance, income: totalIn, expense: totalOut },
    ],
  }
}

// ─── SEASON END ───────────────────────────────────────────────────────────────

export function processSeasonEnd(
  state: GameState,
  inbox: InboxMessage[],
  notifications: WeekResult['notifications'],
): { newState: GameState } {
  const sorted   = sortLeagueTable(state.league.table)
  const myRow    = sorted.find(r => r.clubId === state.club.id)
  const position = myRow?.position ?? sorted.length

  const totalTeams = sorted.length
  const promSlots  = state.division === 3 ? 3 : 2
  const degSlots   = 3

  const isChampion  = position === 1
  const isPromoted  = position <= promSlots && state.division < 3
  const isDegraded  = position > totalTeams - degSlots && state.division > 1

  let newDivision = state.division as 1 | 2 | 3
  if (isPromoted && state.division > 1) newDivision = (state.division - 1) as 1 | 2 | 3
  if (isDegraded  && state.division < 3) newDivision = (state.division + 1) as 1 | 2 | 3

  // Notifications
  if (isChampion)  notifications.push({ msg: '🏆 JUARA! Musim yang luar biasa!', type: 'success' })
  if (isPromoted && !isChampion) notifications.push({ msg: `⬆️ PROMOSI ke Divisi ${newDivision}!`, type: 'success' })
  if (isDegraded)  notifications.push({ msg: `⬇️ Degradasi ke Divisi ${newDivision}`, type: 'error' })

  // Inbox messages
  if (isPromoted) {
    inbox.push(buildInboxMessage('BOARD', 'HIGH',
      isChampion ? '🏆 Selamat! Anda Menjadi Juara!' : '⬆️ Promosi Berhasil!',
      isChampion
        ? `FC ${state.club.name} meraih gelar juara dengan ${myRow?.points ?? 0} poin. Fantastis!`
        : `Selamat! Tim Anda berhasil promosi ke Divisi ${newDivision} musim depan.`,
      [{ label: 'Terima kasih!', action: 'ACKNOWLEDGE', payload: {} }]
    ))
  }

  if (isDegraded) {
    inbox.push(buildInboxMessage('BOARD', 'URGENT',
      '⬇️ Degradasi — Evaluasi Diperlukan',
      `Tim finish di posisi ${position} dan harus turun ke Divisi ${newDivision}. Board mengharapkan kebangkitan segera.`,
      [{ label: 'Mengerti', action: 'ACKNOWLEDGE', payload: {} }]
    ))
  }

  // Apply seasonal player changes
  const updatedPlayers = state.players.map(p => {
    let updated = applySeasonalDecline(p)
    updated = applySecondaryGrowth(updated)
    updated = agePlayer(updated)
    updated = { ...updated, skillsAtSeasonStart: { ...updated.skills } }
    return updated
  })

  // Record season history
  const seasonRecord = {
    number:    state.season,
    division:  state.division,
    startWeek: 1,
    endWeek:   state.week - 1,
    champion:  isChampion ? state.club.id : sorted[0]?.clubId ?? null,
    promoted:  sorted.slice(0, promSlots).map(r => r.clubId),
    relegated: sorted.slice(-degSlots).map(r => r.clubId),
    awards: { mvp: null, topScorer: null, topAssist: null, bestGK: null, youngPlayer: null, bestManager: null },
  }

  // Update manager stats
  const newManager = {
    ...state.manager,
    highestDivision: Math.min(state.manager.highestDivision, newDivision),
    titleWon: state.manager.titleWon + (isChampion ? 1 : 0),
  }

  // Reset for new season
  const newState: GameState = {
    ...state,
    players:       updatedPlayers,
    week:          1,
    season:        state.season + 1,
    division:      newDivision,
    manager:       newManager,
    isTransferWindow: true,
    weeklyTraining:   null,
    seasonHistory: [...state.seasonHistory, seasonRecord],
    club: {
      ...state.club,
      finances: {
        ...state.club.finances,
        seasonIncome:      0,
        seasonExpenditure: 0,
      },
    },
  }

  return { newState }
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function buildInboxMessage(
  category: InboxMessage['category'],
  priority: InboxMessage['priority'],
  title:    string,
  body:     string,
  choices:  InboxMessage['choices'],
): InboxMessage {
  return {
    id:           nanoid(),
    season:       0,  // will be set by caller context
    week:         0,
    category,
    priority,
    title,
    body,
    isRead:       false,
    isUrgent:     priority === 'URGENT',
    choices,
    chosenAction: null,
    expiresWeek:  null,
  }
}

function buildMatchNotification(
  report:   MatchReport,
  match:    ScheduledMatch,
  state:    GameState,
): WeekResult['notifications'][0] | null {
  const isMyMatch = match.homeClubId === state.club.id || match.awayClubId === state.club.id
  if (!isMyMatch) return null

  const isHome    = match.homeClubId === state.club.id
  const myGoals   = isHome ? report.homeScore : report.awayScore
  const oppGoals  = isHome ? report.awayScore : report.homeScore
  const result    = myGoals > oppGoals ? 'WIN' : myGoals === oppGoals ? 'DRAW' : 'LOSS'
  const oppClub   = state.allClubs.find(c => c.id === (isHome ? match.awayClubId : match.homeClubId))

  if (result === 'WIN') return {
    msg: `🏆 Menang! ${myGoals}-${oppGoals} vs ${oppClub?.shortName ?? 'Lawan'} (+3 poin)`,
    type: 'success',
  }
  if (result === 'DRAW') return {
    msg: `🤝 Seri ${myGoals}-${oppGoals} vs ${oppClub?.shortName ?? 'Lawan'} (+1 poin)`,
    type: 'info',
  }
  return {
    msg: `😔 Kalah ${myGoals}-${oppGoals} vs ${oppClub?.shortName ?? 'Lawan'}`,
    type: 'error',
  }
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj))
}

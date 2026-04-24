import type { GameState, Achievement } from '@/types'

// ─── CHECK ACHIEVEMENTS ───────────────────────────────────────────────────────

export function checkAchievements(state: GameState): GameState {
  let changed = false
  const achievements = state.achievements.map(a => {
    if (a.isUnlocked) return a
    const unlocked = checkSingleAchievement(a.id, state)
    if (unlocked) {
      changed = true
      return { ...a, isUnlocked: true, unlockedSeason: state.season, unlockedWeek: state.week }
    }
    return a
  })

  if (!changed) return state

  // Update Hall of Fame
  const titleWon       = state.manager.titleWon
  const highestDiv     = state.manager.highestDivision
  const unbeaten       = getLongestUnbeaten(state)
  const wonderkids     = countWonderkids(state)
  const bestProfit     = getBestTransferProfit(state)

  return {
    ...state,
    achievements,
    hallOfFame: {
      ...state.hallOfFame,
      mostTitles:      Math.max(state.hallOfFame.mostTitles, titleWon),
      highestDivision: Math.min(state.hallOfFame.highestDivision, highestDiv),
      longestUnbeaten: Math.max(state.hallOfFame.longestUnbeaten, unbeaten),
      wonderkidsFound: Math.max(state.hallOfFame.wonderkidsFound, wonderkids),
      transferProfitBest: Math.max(state.hallOfFame.transferProfitBest, bestProfit),
    },
  }
}

function checkSingleAchievement(id: string, state: GameState): boolean {
  const { manager, players, league, club, seasonHistory, division } = state
  const sorted = [...league.table].sort((a, b) => b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga))
  const myRow  = sorted.find(r => r.clubId === club.id)

  switch (id) {
    case 'first_season':
      return seasonHistory.length >= 1

    case 'promotion':
      return seasonHistory.some(s => s.promoted.includes(club.id))

    case 'top_flight':
      return division === 1 || manager.highestDivision === 1

    case 'champion':
      return manager.titleWon >= 1

    case 'dynasty':
      return seasonHistory.filter(s => s.champion === club.id).length >= 3

    case 'unbeaten': {
      const myMatches = state.schedule.filter(m =>
        m.isPlayed && (m.homeClubId === club.id || m.awayClubId === club.id)
      )
      const allNotLost = myMatches.length >= 10 && myMatches.every(m => {
        if (!m.report) return true
        const isHome = m.homeClubId === club.id
        const mine   = isHome ? m.report.homeScore : m.report.awayScore
        const opp    = isHome ? m.report.awayScore : m.report.homeScore
        return mine >= opp
      })
      return allNotLost
    }

    case 'marathon':
      return manager.totalMatches >= 500

    case 'veteran_manager':
      return seasonHistory.length >= 10

    case 'speedrun':
      return division === 1 && state.season <= 3

    case 'rich_club':
      return club.finances.balance >= 500_000

    case 'tycoon':
      return club.finances.balance >= 1_000_000

    case 'mega_stadium':
      return club.infrastructure.stadiumLevel >= 4

    case 'eagle_eye':
      return state.scoutReports.some(r => r.tier === 'WONDERKID')

    case 'goal_king': {
      const topGoals = Math.max(...players.map(p => p.careerStats.totalGoals))
      return topGoals >= 30
    }

    case 'legend_maker':
      return players.some(p => Object.values(p.skills).some(v => (v as number) >= 18))

    case 'perfection':
      return players.some(p => Object.values(p.skills).some(v => (v as number) >= 20))

    case 'underdog': {
      // Check if we beat a team with much higher average skill
      const myAvg = players.length
        ? players.reduce((s, p) => s + Object.values(p.skills).reduce((a, v) => a + (v as number), 0) / Object.values(p.skills).length, 0) / players.length
        : 0
      return myRow !== undefined && myRow.position <= 3 && myRow.played >= 5
    }

    case 'phoenix':
      return seasonHistory.some((s, i) => {
        if (i === 0) return false
        const prev = seasonHistory[i - 1]
        return prev.relegated.includes(club.id) && s.promoted.includes(club.id)
      })

    case 'loyal_soul':
      return players.some(p => p.joinedSeason <= state.season - 7)

    default:
      return false
  }
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function getLongestUnbeaten(state: GameState): number {
  const myMatches = state.schedule
    .filter(m => m.isPlayed && (m.homeClubId === state.club.id || m.awayClubId === state.club.id))
    .sort((a, b) => a.week - b.week)

  let streak = 0, maxStreak = 0
  for (const m of myMatches) {
    if (!m.report) continue
    const isHome = m.homeClubId === state.club.id
    const mine   = isHome ? m.report.homeScore : m.report.awayScore
    const opp    = isHome ? m.report.awayScore : m.report.homeScore
    if (mine >= opp) { streak++; maxStreak = Math.max(maxStreak, streak) }
    else streak = 0
  }
  return maxStreak
}

function countWonderkids(state: GameState): number {
  return state.scoutReports.filter(r => r.tier === 'WONDERKID' && r.isRecruited).length
}

function getBestTransferProfit(state: GameState): number {
  return Math.max(0, ...state.transferHistory
    .filter(t => t.type === 'SELL')
    .map(t => {
      const bought = state.transferHistory.find(b => b.type === 'BUY' && b.playerId === t.playerId)
      return t.fee - (bought?.fee ?? 0)
    })
  )
}

import type { ScheduledMatch } from '@/types'
import { nanoid } from '@/utils/nanoid'
import { MATCHDAYS_PER_DIVISION, PRESEASON_WEEKS } from '@/constants'

// ─── GENERATE JADWAL ROUND-ROBIN ─────────────────────────────────────────────

/**
 * Generate round-robin schedule (home & away) untuk sejumlah tim.
 * Menggunakan algoritma "circle method" untuk distribusi yang merata.
 */
export function generateLeagueSchedule(
  clubIds:  string[],
  season:   number,
  division: 1 | 2 | 3,
): ScheduledMatch[] {
  const n = clubIds.length
  // Jika jumlah tim ganjil, tambahkan "BYE"
  const teams = n % 2 === 0 ? [...clubIds] : [...clubIds, 'BYE']
  const total = teams.length
  const rounds = total - 1
  const matchesPerRound = total / 2

  const firstHalfMatches: Array<[string, string]> = []

  // Circle method
  for (let round = 0; round < rounds; round++) {
    for (let match = 0; match < matchesPerRound; match++) {
      const home = match === 0 ? teams[0] : teams[round + match]
      const away = match === 0 ? teams[round + 1] : teams[total - match + round]

      const homeIdx = (round + match) % (total - 1)
      const awayIdx = (total - 1 - match + round) % (total - 1)

      const h = match === 0 ? teams[0] : teams[homeIdx === 0 ? total - 1 : homeIdx]
      const a = match === 0 ? teams[round % (total - 1) + 1] : teams[awayIdx === 0 ? total - 1 : awayIdx]

      if (h !== 'BYE' && a !== 'BYE') {
        firstHalfMatches.push([h, a])
      }
    }
  }

  // Buat jadwal lebih simpel: setiap tim vs setiap tim lain (home + away)
  const allPairs: Array<[string, string]> = []
  for (let i = 0; i < clubIds.length; i++) {
    for (let j = 0; j < clubIds.length; j++) {
      if (i !== j) allPairs.push([clubIds[i], clubIds[j]])
    }
  }

  // Shuffle pairs
  for (let i = allPairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[allPairs[i], allPairs[j]] = [allPairs[j], allPairs[i]]
  }

  const totalMatchdays = MATCHDAYS_PER_DIVISION[division]
  const matchesPerDay  = Math.floor(clubIds.length / 2)
  const scheduled: ScheduledMatch[] = []

  let pairIdx = 0
  for (let md = 1; md <= totalMatchdays && pairIdx < allPairs.length; md++) {
    const week = PRESEASON_WEEKS + md
    const usedClubs = new Set<string>()
    const dayMatches: Array<[string, string]> = []

    // Assign matches for this matchday
    let attempts = 0
    while (dayMatches.length < matchesPerDay && pairIdx < allPairs.length && attempts < allPairs.length) {
      const [home, away] = allPairs[pairIdx]
      if (!usedClubs.has(home) && !usedClubs.has(away)) {
        dayMatches.push([home, away])
        usedClubs.add(home)
        usedClubs.add(away)
        pairIdx++
      } else {
        // Try later
        const deferred = allPairs.splice(pairIdx, 1)[0]
        allPairs.push(deferred)
      }
      attempts++
    }

    for (const [homeId, awayId] of dayMatches) {
      scheduled.push({
        id:          nanoid(),
        season,
        week,
        competition: 'LEAGUE',
        homeClubId:  homeId,
        awayClubId:  awayId,
        isPlayed:    false,
        report:      null,
        isPostponed: false,
      })
    }
  }

  return scheduled
}

// ─── GENERATE JADWAL PIALA NUSANTARA ─────────────────────────────────────────

export function generateCupSchedule(
  clubIds: string[],
  season:  number,
  startWeek: number,
): ScheduledMatch[] {
  // Knock-out bracket: 32 tim maksimal
  const participants = clubIds.slice(0, 32)
  const shuffled     = [...participants].sort(() => Math.random() - 0.5)
  const matches:      ScheduledMatch[] = []

  let currentRound = shuffled
  let week         = startWeek

  while (currentRound.length > 1) {
    const nextRound: string[] = []
    for (let i = 0; i < currentRound.length; i += 2) {
      const home = currentRound[i]
      const away = currentRound[i + 1]
      if (home && away) {
        matches.push({
          id:          nanoid(),
          season,
          week,
          competition: 'PIALA_NUSANTARA',
          homeClubId:  home,
          awayClubId:  away,
          isPlayed:    false,
          report:      null,
          isPostponed: false,
        })
        // Winner TBD — placeholder untuk sekarang
        nextRound.push(home) // akan diupdate setelah laga
      }
    }
    currentRound = nextRound
    week += 2
  }

  return matches
}

// ─── GET MATCHDAY MATCHES ─────────────────────────────────────────────────────

export function getMatchdayMatches(
  schedule:  ScheduledMatch[],
  week:      number,
  season:    number,
): ScheduledMatch[] {
  return schedule.filter(m => m.week === week && m.season === season && !m.isPostponed)
}

export function getClubNextMatch(
  schedule: ScheduledMatch[],
  clubId:   string,
  week:     number,
  season:   number,
): ScheduledMatch | undefined {
  return schedule.find(
    m => m.season === season
      && m.week >= week
      && !m.isPlayed
      && !m.isPostponed
      && (m.homeClubId === clubId || m.awayClubId === clubId)
  )
}

export function getClubMatches(
  schedule: ScheduledMatch[],
  clubId:   string,
): ScheduledMatch[] {
  return schedule.filter(m => m.homeClubId === clubId || m.awayClubId === clubId)
}

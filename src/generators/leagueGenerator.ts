import type { League, LeagueTableRow, CPUManager, Referee } from '@/types'
import type { Club } from '@/types'
import { generateCPUClub } from './clubGenerator'
import { generateLeagueSchedule } from './scheduleGenerator'
import { nanoid } from '@/utils/nanoid'
import { TEAMS_PER_DIVISION } from '@/constants'

const CPU_REGIONS = [
  'sumatera','jawa','jawa','jawa','kalimantan','sulawesi',
  'bali_ntt','maluku_papua','jabodetabek','jawa','sulawesi','sumatera',
  'kalimantan','jawa','bali_ntt','sulawesi',
] as const

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

// ─── GENERATE CPU CLUBS ───────────────────────────────────────────────────────

export function generateCPUClubs(
  playerClubId: string,
  division:     1 | 2 | 3,
): Club[] {
  const total  = TEAMS_PER_DIVISION[division] - 1  // -1 untuk klub player
  const clubs: Club[] = []

  for (let i = 0; i < total; i++) {
    const region = CPU_REGIONS[i % CPU_REGIONS.length]
    clubs.push(generateCPUClub(region, division))
  }

  return clubs
}

// ─── GENERATE LEAGUE TABLE ────────────────────────────────────────────────────

export function generateLeagueTable(allClubIds: string[]): LeagueTableRow[] {
  return allClubIds.map((clubId, i) => ({
    clubId,
    played: 0,
    won:    0,
    drawn:  0,
    lost:   0,
    gf:     0,
    ga:     0,
    gd:     0,
    points: 0,
    form:   [],
    position: i + 1,
  }))
}

// ─── GENERATE LEAGUE ──────────────────────────────────────────────────────────

export function generateLeague(
  allClubIds: string[],
  division:   1 | 2 | 3,
  season:     number,
): League {
  return {
    id:         nanoid(),
    division,
    season,
    table:      generateLeagueTable(allClubIds),
    topScorers: [],
    topAssists: [],
  }
}

// ─── SORT LEAGUE TABLE ────────────────────────────────────────────────────────

export function sortLeagueTable(table: LeagueTableRow[]): LeagueTableRow[] {
  return [...table]
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points
      if (b.gd     !== a.gd)    return b.gd     - a.gd
      if (b.gf     !== a.gf)    return b.gf     - a.gf
      return 0
    })
    .map((row, i) => ({ ...row, position: i + 1 }))
}

// ─── GENERATE CPU MANAGERS ────────────────────────────────────────────────────

const MANAGER_NAMES = [
  'Bambang Wibisono','Dedi Kusnandar','Hendra Gunawan','Irfan Syahrul',
  'Joko Prasetyo','Krisna Bayu','Lutfi Hakim','Maruli Tobing',
  'Nanda Kusuma','Oscar Firmansyah','Pandu Wijaya','Rizky Saputra',
  'Sahat Simanjuntak','Teguh Nugroho','Umar Santoso','Victor Rumbiak',
]

const PERSONALITIES = ['AGGRESSIVE','DEFENSIVE','PRAGMATIC','PHILOSOPHER','HOTHEAD','GENTLEMAN'] as const
const PRESS_STYLES  = ['AGGRESSIVE','RESERVED','DIPLOMATIC'] as const
const TRANSFER_PREFS = ['YOUTH','BIG_SPEND','FREE_AGENT','BALANCED'] as const

export function generateCPUManagers(clubs: Club[]): CPUManager[] {
  return clubs.map((club, i) => ({
    id:          nanoid(),
    name:        MANAGER_NAMES[i % MANAGER_NAMES.length],
    clubId:      club.id,
    personality: PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)],
    experience:  randInt(3, 25),
    reputation:  club.reputation + randInt(-10, 10),
    favTactic:   pickRandom(['4-4-2','4-3-3','3-5-2','4-2-3-1','5-3-2']),
    pressStyle:  PRESS_STYLES[Math.floor(Math.random() * PRESS_STYLES.length)],
    transferPref:TRANSFER_PREFS[Math.floor(Math.random() * TRANSFER_PREFS.length)],
    headToHead:  {},
  }))
}

// ─── GENERATE REFEREES ────────────────────────────────────────────────────────

const REFEREE_NAMES = [
  'Bambang Hermanto','Deni Prasetyo','Hasan Abidin','Irwan Santoso',
  'Jajang Mulyana','Komar Setiawan','Latif Rahman','Mulyadi Gunawan',
  'Nandang Suhendar','Obet Ginanjar','Pardi Rukmana','Qodir Wahyudi',
]

const REP_LEVELS = ['Junior','Senior','Controversial','Elite'] as const

export function generateReferees(count = 12): Referee[] {
  return REFEREE_NAMES.slice(0, count).map(name => ({
    id:          nanoid(),
    name,
    strictness:  randInt(3, 9),
    homeBias:    randInt(2, 8),
    consistency: randInt(4, 9),
    reputation:  REP_LEVELS[randInt(0, REP_LEVELS.length - 1)] as Referee['reputation'],
    seasonStats: {
      matchesOfficiated:  0,
      yellowCards:        0,
      redCards:           0,
      penaltiesGiven:     0,
      controversialCalls: 0,
    },
  }))
}

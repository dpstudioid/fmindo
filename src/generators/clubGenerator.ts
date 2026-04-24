import type { Club, ClubPhilosophy, ClubRegion } from '@/types'
import { generateSquad } from './playerGenerator'
import { nanoid } from '@/utils/nanoid'

// ─── DATABASE KOMPONEN NAMA ───────────────────────────────────────────────────

const PREFIXES = [
  'Garuda','Rajawali','Elang','Harimau','Singa','Badak','Gajah','Naga',
  'Komodo','Cendrawasih','Merak','Mutiara','Pesisir','Rimba','Anoa',
  'Bintang','Putra','Tunas','Muda','Jaya','Maju','Setia','Perkasa',
  'Gagah','Kencana','Permata','Bahari','Pegunungan','Laut','Nusantara',
]

const SUFFIXES = [
  'FC','United','City','SC','Club','Putra','Raya','Jaya','Muda','Bhakti',
  'Utama','Perkasa','Mandiri','Persada','',  '',  '',
]

const CITIES_BY_REGION: Record<ClubRegion, string[]> = {
  sumatera:     ['Medan','Padang','Palembang','Pekanbaru','Banda Aceh','Batam','Jambi','Bengkulu'],
  jawa:         ['Surabaya','Semarang','Yogyakarta','Malang','Solo','Bogor','Cirebon','Kediri','Magelang','Purwokerto','Jember','Mojokerto','Blitar'],
  kalimantan:   ['Balikpapan','Samarinda','Pontianak','Banjarmasin','Palangkaraya','Tarakan','Bontang'],
  sulawesi:     ['Makassar','Manado','Palu','Kendari','Gorontalo','Parepare','Bone'],
  bali_ntt:     ['Denpasar','Mataram','Kupang','Singaraja','Ende','Labuan Bajo'],
  maluku_papua: ['Jayapura','Sorong','Manokwari','Ambon','Ternate','Fakfak','Merauke','Biak'],
  jabodetabek:  ['Jakarta','Tangerang','Bekasi','Depok','Bogor'],
}

const CITY_IDENTITY: Record<string, { colorPrimary: string; colorSecondary: string; badge: string }> = {
  'Medan':        { colorPrimary: '#cc0000', colorSecondary: '#ffffff', badge: '🐅' },
  'Makassar':     { colorPrimary: '#ff0000', colorSecondary: '#ffff00', badge: '🦅' },
  'Jayapura':     { colorPrimary: '#ff6600', colorSecondary: '#000000', badge: '🦜' },
  'Bandung':      { colorPrimary: '#0000cc', colorSecondary: '#ffffff', badge: '🦁' },
  'Surabaya':     { colorPrimary: '#00aa00', colorSecondary: '#ffffff', badge: '🐊' },
  'Ambon':        { colorPrimary: '#cc0000', colorSecondary: '#0000cc', badge: '🌊' },
  'Sorong':       { colorPrimary: '#ff6600', colorSecondary: '#ffffff', badge: '🦅' },
  'Balikpapan':   { colorPrimary: '#006600', colorSecondary: '#ffcc00', badge: '🌿' },
  'Manado':       { colorPrimary: '#0066cc', colorSecondary: '#ffffff', badge: '🌺' },
  'Padang':       { colorPrimary: '#000066', colorSecondary: '#ffcc00', badge: '⭐' },
  'Palembang':    { colorPrimary: '#cc0000', colorSecondary: '#000000', badge: '🔴' },
  'Semarang':     { colorPrimary: '#cc0000', colorSecondary: '#ffffff', badge: '💙' },
  'Malang':       { colorPrimary: '#0000cc', colorSecondary: '#000000', badge: '🦅' },
  'Yogyakarta':   { colorPrimary: '#cc0000', colorSecondary: '#ffffff', badge: '🏛️' },
  'Denpasar':     { colorPrimary: '#ffcc00', colorSecondary: '#000000', badge: '🏝️' },
  'Pontianak':    { colorPrimary: '#cc0000', colorSecondary: '#ffcc00', badge: '🌿' },
  'Samarinda':    { colorPrimary: '#ff6600', colorSecondary: '#000000', badge: '🦅' },
  'Kendari':      { colorPrimary: '#009900', colorSecondary: '#ffffff', badge: '🌟' },
  'Palu':         { colorPrimary: '#cc0000', colorSecondary: '#000000', badge: '⚡' },
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

// ─── GENERATE NAMA KLUB ───────────────────────────────────────────────────────

export function generateClubName(city: string): string {
  const style = randInt(1, 4)
  const prefix = pickRandom(PREFIXES)
  const suffix = pickRandom(SUFFIXES)

  switch (style) {
    case 1: return `${prefix} ${city} ${suffix}`.trim()
    case 2: return `Persatuan Sepak Bola ${city}`
    case 3: return `${prefix} ${city}`
    case 4: return `${city} ${pickRandom(['United','City','FC','Raya','Jaya'])}`
    default: return `${prefix} ${city}`
  }
}

function generateShortName(name: string): string {
  const words = name.split(' ').filter(w => w.length > 2)
  if (words.length >= 2) {
    return (words[0][0] + words[1][0] + (words[2]?.[0] ?? words[1][1])).toUpperCase().slice(0, 3)
  }
  return name.slice(0, 3).toUpperCase()
}

// ─── FILOSOFI CPU ─────────────────────────────────────────────────────────────

function pickCPUPhilosophy(budget: number, region: ClubRegion): ClubPhilosophy {
  const weights: Array<[ClubPhilosophy, number]> = [
    ['AKADEMI_FIRST',      region === 'maluku_papua' ? 0.25 : 0.12],
    ['BIG_SPENDING',       budget > 200_000 ? 0.20 : 0.05],
    ['LOKAL_PRIDE',        0.10],
    ['TOTAL_FOOTBALL',     0.10],
    ['DEFENSIVE_FORTRESS', 0.15],
    ['COUNTER_ATTACK',     0.15],
    ['STAR_SYSTEM',        0.08],
    ['BALANCED',           0.15],
  ]

  const total = weights.reduce((s, [, w]) => s + w, 0)
  let rand = Math.random() * total
  for (const [phil, w] of weights) {
    rand -= w
    if (rand <= 0) return phil
  }
  return 'BALANCED'
}

// ─── GENERATE KLUB (CPU) ─────────────────────────────────────────────────────

export function generateCPUClub(region: ClubRegion, division: 1 | 2 | 3): Club {
  const cities  = CITIES_BY_REGION[region]
  const city    = pickRandom(cities)
  const name    = generateClubName(city)
  const identity= CITY_IDENTITY[city] ?? {
    colorPrimary:   `#${randInt(0, 0xffffff).toString(16).padStart(6, '0')}`,
    colorSecondary: '#ffffff',
    badge:          pickRandom(['⚽','🦁','🦅','🐯','⭐','🔥','💎','🏆','🦊','🐺']),
  }

  const baseBudget = division === 1 ? randInt(150_000, 400_000)
    : division === 2 ? randInt(60_000, 180_000)
    : randInt(20_000, 80_000)

  const reputation = division === 1 ? randInt(55, 80)
    : division === 2 ? randInt(30, 60)
    : randInt(10, 35)

  return {
    id:            nanoid(),
    name,
    shortName:     generateShortName(name),
    city,
    region,
    badge:         identity.badge,
    colorPrimary:  identity.colorPrimary,
    colorSecondary:identity.colorSecondary,
    foundedYear:   randInt(1950, 2005),
    motto:         pickRandom([
      'Berjuang Tanpa Henti','Menang Bersama','Kejayaan Adalah Tujuan',
      'Satu Jiwa Satu Tujuan','Tiada Menyerah','Bangkit dan Berjaya',
    ]),
    philosophy:    pickCPUPhilosophy(baseBudget, region),

    infrastructure: {
      stadiumLevel:    division === 1 ? 3 : division === 2 ? 2 : 1,
      stadiumName:     `Stadion ${city}`,
      stadiumCapacity: division === 1 ? 12_000 : division === 2 ? 5_000 : 2_000,
      trainingLevel:   division === 1 ? 2 : 1,
      academyLevel:    division === 1 ? 2 : 1,
      medicalLevel:    1,
    },

    finances: {
      balance:           baseBudget,
      weeklyWage:        0,
      weeklyIncome:      0,
      transferBudget:    Math.round(baseBudget * 0.3),
      seasonIncome:      0,
      seasonExpenditure: 0,
      debtWeeks:         0,
      sponsorIncome:     division === 1 ? randInt(3_000, 8_000) : division === 2 ? randInt(1_000, 3_000) : randInt(300, 1_000),
      merchandiseIncome: division === 1 ? randInt(2_000, 5_000) : division === 2 ? randInt(500, 2_000) : randInt(100, 500),
    },

    sponsors:       [],
    financeHistory: [],

    reputation,
    internationalReputation: Math.max(0, reputation - 20),
    fanBase:         division === 1 ? randInt(8_000, 30_000) : division === 2 ? randInt(2_000, 10_000) : randInt(500, 3_000),
    fanMood:         randInt(5, 8),
    fanLoyalty:      randInt(5, 9),
    rivalClubIds:    [],
  }
}

// ─── GENERATE PLAYER CLUB (KLUB PLAYER) ──────────────────────────────────────

export function createPlayerClub(setup: {
  name:           string
  shortName:      string
  city:           string
  region:         ClubRegion
  badge:          string
  colorPrimary:   string
  colorSecondary: string
  motto:          string
  philosophy:     ClubPhilosophy
  difficulty:     'EASY' | 'NORMAL' | 'HARD' | 'LEGEND'
}): Club {
  const budgetMap = { EASY: 80_000, NORMAL: 50_000, HARD: 35_000, LEGEND: 20_000 }

  return {
    id:            nanoid(),
    name:          setup.name,
    shortName:     setup.shortName,
    city:          setup.city,
    region:        setup.region,
    badge:         setup.badge,
    colorPrimary:  setup.colorPrimary,
    colorSecondary:setup.colorSecondary,
    foundedYear:   randInt(1970, 2010),
    motto:         setup.motto,
    philosophy:    setup.philosophy,

    infrastructure: {
      stadiumLevel:    1,
      stadiumName:     `Stadion ${setup.city}`,
      stadiumCapacity: 2_000,
      trainingLevel:   1,
      academyLevel:    0,
      medicalLevel:    1,
    },

    finances: {
      balance:           budgetMap[setup.difficulty],
      weeklyWage:        0,
      weeklyIncome:      0,
      transferBudget:    Math.round(budgetMap[setup.difficulty] * 0.4),
      seasonIncome:      0,
      seasonExpenditure: 0,
      debtWeeks:         0,
      sponsorIncome:     randInt(300, 800),
      merchandiseIncome: randInt(100, 300),
    },

    sponsors:       [],
    financeHistory: [],

    reputation:              10,
    internationalReputation: 0,
    fanBase:                 randInt(300, 800),
    fanMood:                 6,
    fanLoyalty:              7,
    rivalClubIds:            [],
  }
}

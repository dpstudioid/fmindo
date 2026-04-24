import type { Player, Position, PlayerSkills, PlayerDevelopmentType, PlayerRegion } from '@/types'
import { generatePlayerName, generateBirthCity, generateRandomAge } from './nameGenerator'
import { SKILL_WEIGHTS_BY_POSITION, AGE_MULTIPLIER, SKILL_MIN, SKILL_MAX } from '@/constants'
import { nanoid } from '@/utils/nanoid'

// ─── UTILS ────────────────────────────────────────────────────────────────────

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function clamp(val: number, min = SKILL_MIN, max = SKILL_MAX): number {
  return Math.max(min, Math.min(max, val))
}

// ─── DEVELOPMENT TYPE ────────────────────────────────────────────────────────

function pickDevelopmentType(): PlayerDevelopmentType {
  const roll = Math.random()
  if (roll < 0.60) return 'LATE_BLOOMER'
  if (roll < 0.85) return 'EARLY_BLOOMER'
  if (roll < 0.95) return 'INSTANT_PRODIGY'
  return 'CONSISTENT_GROWER'
}

// ─── SKILL GENERATION ─────────────────────────────────────────────────────────

function getSignatureSkill(position: Position): keyof PlayerSkills {
  const map: Partial<Record<Position, keyof PlayerSkills>> = {
    GK: 'goalkeeping', CB: 'defending', RB: 'winger', LB: 'winger',
    CDM: 'defending', CM: 'playmaking', CAM: 'playmaking',
    RM: 'winger', LM: 'winger', RW: 'winger', LW: 'winger',
    ST: 'scoring', CF: 'scoring', RWB: 'winger', LWB: 'winger',
  }
  return map[position] ?? 'playmaking'
}

function generateSkillsByType(
  type: PlayerDevelopmentType,
  position: Position,
  age: number,
): PlayerSkills {
  const isGK = position === 'GK'
  const signature = getSignatureSkill(position)

  const ranges: Record<PlayerDevelopmentType, { min: number; max: number }> = {
    LATE_BLOOMER:     { min: 4,  max: 9  },
    EARLY_BLOOMER:    { min: 9,  max: 13 },
    INSTANT_PRODIGY:  { min: 12, max: 15 },
    CONSISTENT_GROWER:{ min: 7,  max: 11 },
  }

  const { min, max } = ranges[type]

  // Adjust range berdasarkan usia (pemain lebih tua = skill lebih tinggi untuk late bloomer)
  const ageAdj = type === 'LATE_BLOOMER' ? Math.max(0, (age - 18) * 0.5) : 0

  function sk(extraMin = 0, extraMax = 0): number {
    return clamp(randInt(min + extraMin + Math.round(ageAdj), max + extraMax + Math.round(ageAdj)))
  }

  const base: PlayerSkills = {
    goalkeeping: isGK ? sk(2, 4) : clamp(randInt(1, 5)),
    defending:   isGK ? sk(1, 2) : (position === 'CB' || position === 'CDM' ? sk(1, 3) : sk()),
    playmaking:  sk(),
    scoring:     isGK ? clamp(randInt(1, 4)) : (position === 'ST' || position === 'CF' ? sk(1, 3) : sk()),
    winger:      isGK ? clamp(randInt(1, 3)) : (position === 'RW' || position === 'LW' || position === 'RM' || position === 'LM' ? sk(1, 3) : sk()),
    passing:     sk(),
    physical:    sk(),
    leadership:  clamp(randInt(1, 5) + Math.round(age * 0.1)),
    experience:  clamp(randInt(1, 4) + Math.round(age * 0.15)),
    stamina:     sk(),
  }

  // Signature skill lebih tinggi
  const sigBoost = type === 'INSTANT_PRODIGY' ? randInt(2, 4) : type === 'EARLY_BLOOMER' ? randInt(1, 3) : randInt(0, 2)
  ;(base as Record<string, number>)[signature] = clamp((base as Record<string, number>)[signature] + sigBoost)

  // Physical & Stamina lebih rendah untuk Instant Prodigy muda
  if (type === 'INSTANT_PRODIGY' && age < 22) {
    base.physical = clamp(base.physical - randInt(2, 4))
    base.stamina  = clamp(base.stamina  - randInt(2, 4))
  }

  return base
}

// ─── POTENTIAL ────────────────────────────────────────────────────────────────

function generatePotential(type: PlayerDevelopmentType): number {
  const ranges: Record<PlayerDevelopmentType, [number, number]> = {
    LATE_BLOOMER:     [14, 18],
    EARLY_BLOOMER:    [13, 17],
    INSTANT_PRODIGY:  [16, 19],
    CONSISTENT_GROWER:[15, 18],
  }
  const [min, max] = ranges[type]
  return randInt(min, max)
}

// ─── MARKET VALUE ─────────────────────────────────────────────────────────────

export function calculateMarketValue(player: Player, division = 2): number {
  const weights = SKILL_WEIGHTS_BY_POSITION[player.position] ?? {}
  let weightedSkill = 0
  let totalWeight = 0

  for (const [skill, weight] of Object.entries(weights)) {
    weightedSkill += (player.skills[skill as keyof PlayerSkills] ?? 5) * (weight as number)
    totalWeight += weight as number
  }

  const avgSkill = totalWeight > 0 ? weightedSkill / totalWeight : 7
  let baseValue  = avgSkill * avgSkill * 120

  const ageMult       = AGE_MULTIPLIER[player.age] ?? 0.08
  const divisionMult  = division === 1 ? 1.35 : division === 2 ? 1.0 : 0.80
  const formMult      = player.status.form >= 8 ? 1.20 : player.status.form <= 3 ? 0.80 : 1.0
  const injuryMult    = player.status.injurySeverity === 'SEVERE' ? 0.45
    : player.status.injurySeverity === 'MEDIUM' ? 0.70
    : player.status.injurySeverity === 'LIGHT'  ? 0.90 : 1.0
  const contractMult  = player.contract.contractYears <= 1 ? 0.70
    : player.contract.contractYears === 0 ? 0.40 : 1.0

  baseValue = baseValue * ageMult * divisionMult * formMult * injuryMult * contractMult

  return Math.round(baseValue / 500) * 500
}

// ─── EXPECTED SALARY ──────────────────────────────────────────────────────────

export function calculateExpectedSalary(player: Player): {
  fair: number; minimum: number; maximum: number
} {
  const mv   = calculateMarketValue(player)
  const fair = Math.round(Math.sqrt(mv) * 8 / 100) * 100
  return {
    fair,
    minimum: Math.round(fair * 0.75 / 100) * 100,
    maximum: Math.round(fair * 1.30 / 100) * 100,
  }
}

// ─── OVERALL RATING ───────────────────────────────────────────────────────────

export function calculateOverall(player: Player): number {
  const weights = SKILL_WEIGHTS_BY_POSITION[player.position] ?? {}
  let total = 0, wTotal = 0

  for (const [skill, weight] of Object.entries(weights)) {
    total  += (player.skills[skill as keyof PlayerSkills] ?? 5) * (weight as number)
    wTotal += weight as number
  }

  return wTotal > 0 ? Math.round(total / wTotal) : 5
}

// ─── POSITION SECONDARY ───────────────────────────────────────────────────────

function getSecondaryPositions(primary: Position): Position[] {
  const map: Partial<Record<Position, Position[]>> = {
    RB:  ['RWB', 'RM'],
    LB:  ['LWB', 'LM'],
    CB:  ['CDM'],
    CDM: ['CB', 'CM'],
    CM:  ['CDM', 'CAM'],
    CAM: ['CM', 'RW', 'LW'],
    RM:  ['RB', 'RW'],
    LM:  ['LB', 'LW'],
    RW:  ['RM', 'CAM'],
    LW:  ['LM', 'CAM'],
    ST:  ['CF'],
    CF:  ['ST', 'CAM'],
    RWB: ['RB', 'RM'],
    LWB: ['LB', 'LM'],
  }
  return map[primary] ?? []
}

// ─── GENERATE PLAYER ─────────────────────────────────────────────────────────

interface GeneratePlayerOptions {
  position?:   Position
  age?:        number
  region?:     PlayerRegion
  devType?:    PlayerDevelopmentType
  forAcademy?: boolean
}

const ALL_POSITIONS: Position[] = [
  'GK','RB','CB','CB','LB','CDM','CM','CM','CAM','RM','LM','RW','LW','ST','ST','CF',
]

export function generatePlayer(opts: GeneratePlayerOptions = {}): Player {
  const devType   = opts.devType ?? pickDevelopmentType()
  const position  = opts.position ?? ALL_POSITIONS[Math.floor(Math.random() * ALL_POSITIONS.length)]
  const age       = opts.age ?? (opts.forAcademy ? randInt(15, 18) : randInt(17, 32))
  const { name, region } = generatePlayerName(opts.region)
  const birthCity = generateBirthCity(region)
  const skills    = generateSkillsByType(devType, position, age)
  const potential = generatePotential(devType)

  const contractYears  = randInt(1, 3)
  const { fair }       = calculateExpectedSalary({ skills, position, age, status: { form: 6, injurySeverity: 'NONE' }, contract: { contractYears } } as Player)
  const weeklySalary   = Math.round(fair * (0.85 + Math.random() * 0.30) / 100) * 100

  const player: Player = {
    id:   nanoid(),
    name,
    region,
    birthCity,
    position,
    secondaryPositions: getSecondaryPositions(position),
    age,
    nationality: 'Indonesia',
    developmentType: devType,
    potential,
    potentialRevealed: false,

    skills,
    skillsAtSeasonStart: { ...skills },

    status: {
      condition:       randInt(70, 95),
      form:            randInt(5, 8),
      moral:           randInt(6, 9),
      injuryType:      'NONE',
      injurySeverity:  'NONE',
      injuryWeeksLeft: 0,
      injuryHistory:   [],
    },

    contract: {
      weeklySalary,
      contractYears,
      signingBonus:        0,
      releaseClause:       null,
      loyaltyBonus:        null,
      performanceBonus:    null,
      noTransferClause:    false,
      minAppearanceClause: null,
    },

    marketValue:     0,  // dihitung setelah dibuat
    isTransferListed:false,
    isOnLoan:        false,
    loanClub:        null,

    careerStats: {
      totalApps:    0,
      totalGoals:   0,
      totalAssists: 0,
      totalYellow:  0,
      totalRed:     0,
      avgRating:    0,
      nationalCaps: 0,
      seasons:      [],
    },

    skillXP: {
      goalkeeping: 0, defending: 0, playmaking: 0, scoring: 0,
      winger: 0, passing: 0, physical: 0,
      leadership: 0, experience: 0, stamina: 0,
    },

    mentorId:   null,
    studentId:  null,

    joinedSeason: 1,
    joinedWeek:   1,
    transferFeeWhenJoined: 0,
  }

  player.marketValue = calculateMarketValue(player)
  return player
}

// ─── GENERATE SQUAD ───────────────────────────────────────────────────────────

export function generateSquad(size = 20, region?: PlayerRegion): Player[] {
  const positions: Position[] = [
    'GK','GK',
    'RB','CB','CB','CB','LB',
    'CDM','CM','CM','CAM',
    'RM','LM',
    'RW','LW',
    'ST','ST','CF',
    'CM','CB',
  ]

  return positions.slice(0, size).map(pos =>
    generatePlayer({ position: pos, region })
  )
}

// ─── SKILL LABEL ─────────────────────────────────────────────────────────────

export function getSkillLabel(value: number): string {
  if (value <= 4)  return 'Sangat Buruk'
  if (value <= 7)  return 'Buruk'
  if (value <= 10) return 'Rata-rata'
  if (value <= 13) return 'Baik'
  if (value <= 16) return 'Sangat Baik'
  if (value <= 19) return 'Elite'
  return 'World Class'
}

import type { Player, PlayerSkills, TeamTraining, IndividualTraining, Staff } from '@/types'
import { randInt, clamp } from '@/utils/mathUtils'
import { XP_PER_LEVEL_MULTIPLIER, SKILL_MIN, SKILL_MAX } from '@/constants'

type SkillKey = keyof PlayerSkills

// ─── XP NEEDED TO LEVEL UP ───────────────────────────────────────────────────

export function xpNeeded(currentLevel: number): number {
  return currentLevel * XP_PER_LEVEL_MULTIPLIER
}

// ─── AGE FACTOR ───────────────────────────────────────────────────────────────

function ageFactor(age: number): number {
  if (age <= 17) return 1.5
  if (age <= 20) return 1.3
  if (age <= 23) return 1.1
  if (age <= 26) return 1.0
  if (age <= 29) return 0.8
  return 0.5  // 30+
}

// ─── TRAINING BONUS ───────────────────────────────────────────────────────────

const TEAM_TRAINING_SKILLS: Record<string, SkillKey[]> = {
  FITNESS:    ['stamina'],
  ATTACKING:  ['scoring','winger'],
  DEFENDING:  ['defending'],
  SET_PIECES: ['passing','scoring'],
  TACTICAL:   ['playmaking'],
  GK_TRAINING:['goalkeeping'],
  REST:       [],
}

const INDIVIDUAL_TRAINING_SKILLS: Record<string, SkillKey> = {
  INTENSIVE_SHOOTING:   'scoring',
  CROSSING_DRIBBLING:   'winger',
  DEFENSIVE_MASTERY:    'defending',
  VISION_TRAINING:      'playmaking',
  STRENGTH_POWER:       'physical',
  GK_REFLEXES:          'goalkeeping',
  STAMINA_BOOST:        'stamina',
  LEADERSHIP_WORKSHOP:  'leadership',
  POSITION_TRAINING:    'playmaking',  // indirect
}

const INTENSITY_MULT: Record<string, number> = {
  LIGHT: 0.6,
  NORMAL: 1.0,
  HARD: 1.5,
}

const INDIVIDUAL_CONDITION_COST: Record<string, number> = {
  INTENSIVE_SHOOTING:  15,
  CROSSING_DRIBBLING:  12,
  DEFENSIVE_MASTERY:   12,
  VISION_TRAINING:     10,
  STRENGTH_POWER:       8,
  GK_REFLEXES:         15,
  STAMINA_BOOST:        5,
  LEADERSHIP_WORKSHOP:  5,
  POSITION_TRAINING:   20,
}

// ─── GET COACH BONUS ─────────────────────────────────────────────────────────

function getCoachBonus(staff: Staff[], skillTarget: SkillKey, isYouth: boolean, age: number): number {
  let bonus = 1.0

  for (const s of staff) {
    const skills = s.skills as Record<string, number>
    switch (s.role) {
      case 'YOUTH_COACH':
        if (isYouth && age <= 21) {
          const yd = (skills.youthDevelopment ?? 10) / 10
          bonus += yd * 0.05 * s.level
        }
        break
      case 'ATTACKING_COACH':
        if (['scoring','winger'].includes(skillTarget)) {
          bonus += 0.08 * s.level
        }
        break
      case 'DEFENSIVE_COACH':
        if (['defending','goalkeeping'].includes(skillTarget)) {
          bonus += 0.08 * s.level
        }
        break
      case 'FITNESS_COACH':
        if (['stamina','physical'].includes(skillTarget)) {
          bonus += 0.06 * s.level
          // Also reduce condition cost
        }
        break
      case 'GK_COACH':
        if (skillTarget === 'goalkeeping') {
          bonus += 0.10 * s.level
        }
        break
    }
  }

  return bonus
}

// ─── APPLY TEAM TRAINING ──────────────────────────────────────────────────────

export function applyTeamTraining(
  players:  Player[],
  training: TeamTraining,
  staff:    Staff[],
  facilityLevel: number,
): Player[] {
  const skills   = TEAM_TRAINING_SKILLS[training.program] ?? []
  const intensMult = INTENSITY_MULT[training.intensity] ?? 1.0
  const facilityBonus = 1.0 + (facilityLevel - 1) * 0.10

  return players.map(p => {
    const updated = { ...p, skills: { ...p.skills }, skillXP: { ...p.skillXP } }
    const condPenalty = training.intensity === 'HARD' ? 0.6 : 1.0
    const condFactor  = (p.status.condition / 100) * condPenalty

    if (training.program === 'REST') {
      // Recovery
      updated.status = {
        ...p.status,
        condition: Math.min(100, p.status.condition + 20),
        moral:     Math.min(10, p.status.moral + 0.5),
      }
      return updated
    }

    for (const skill of skills) {
      // Skip GK training for non-GK
      if (training.program === 'GK_TRAINING' && p.position !== 'GK') continue

      const baseXP       = randInt(8, 20)
      const coachBonus   = getCoachBonus(staff, skill, true, p.age)
      const ageF         = ageFactor(p.age)
      const xp           = Math.round(baseXP * intensMult * facilityBonus * coachBonus * ageF * condFactor)

      const currentSkill = (updated.skills as Record<string, number>)[skill] as number
      const needed       = xpNeeded(currentSkill)
      const newXP        = ((updated.skillXP as Record<string, number>)[skill] as number) + xp

      if (newXP >= needed && currentSkill < SKILL_MAX) {
        ;(updated.skills as Record<string, number>)[skill] = currentSkill + 1
        ;(updated.skillXP as Record<string, number>)[skill] = newXP - needed
      } else {
        ;(updated.skillXP as Record<string, number>)[skill] = newXP
      }
    }

    // Condition cost
    const conditionCost = training.intensity === 'HARD' ? 6 : training.intensity === 'NORMAL' ? 3 : 1
    updated.status = {
      ...updated.status,
      condition: Math.max(10, p.status.condition - conditionCost),
    }

    return updated
  })
}

// ─── APPLY INDIVIDUAL TRAINING ────────────────────────────────────────────────

export function applyIndividualTraining(
  player:    Player,
  training:  IndividualTraining,
  staff:     Staff[],
  facilityLevel: number,
): Player {
  const skill        = INDIVIDUAL_TRAINING_SKILLS[training.program]
  if (!skill) return player

  const facilityBonus = 1.0 + (facilityLevel - 1) * 0.10
  const coachBonus    = getCoachBonus(staff, skill, true, player.age)
  const ageF          = ageFactor(player.age)
  const condFactor    = player.status.condition / 100

  const baseXP  = randInt(15, 35)
  const xp      = Math.round(baseXP * facilityBonus * coachBonus * ageF * condFactor * 1.5)
  const condCost = INDIVIDUAL_CONDITION_COST[training.program] ?? 10

  const updated    = { ...player, skills: { ...player.skills }, skillXP: { ...player.skillXP } }
  const curSkill   = (updated.skills as Record<string, number>)[skill] as number
  const needed     = xpNeeded(curSkill)
  const currentXP  = (updated.skillXP as Record<string, number>)[skill] as number
  const newXP      = currentXP + xp

  if (newXP >= needed && curSkill < SKILL_MAX) {
    ;(updated.skills as Record<string, number>)[skill] = curSkill + 1
    ;(updated.skillXP as Record<string, number>)[skill] = newXP - needed
  } else {
    ;(updated.skillXP as Record<string, number>)[skill] = newXP
  }

  // Condition & injury risk
  updated.status = {
    ...updated.status,
    condition: Math.max(5, player.status.condition - condCost),
  }

  // Injury risk from intensive training
  const injuryRisk = training.program === 'INTENSIVE_SHOOTING' ||
    training.program === 'GK_REFLEXES' ? 0.05 : 0.02

  if (Math.random() < injuryRisk && player.status.condition < 50) {
    updated.status = {
      ...updated.status,
      injuryType:      'MUSCLE_STRAIN',
      injurySeverity:  'LIGHT',
      injuryWeeksLeft: randInt(1, 2),
    }
  }

  return updated
}

// ─── SEASONAL DECLINE ────────────────────────────────────────────────────────

interface DeclineConfig {
  prob:   number
  amount: 1 | 2
}

function getDeclineConfig(age: number, position: string): DeclineConfig | null {
  const isGK    = position === 'GK'
  const isDurable = ['CB','CDM'].includes(position)

  // GK declines much slower
  if (isGK) {
    const gkMap: Record<number, DeclineConfig> = {
      34: { prob: 0.10, amount: 1 },
      35: { prob: 0.15, amount: 1 },
      36: { prob: 0.20, amount: 1 },
      37: { prob: 0.28, amount: 1 },
      38: { prob: 0.35, amount: 1 },
      39: { prob: 0.45, amount: 1 },
      40: { prob: 0.55, amount: 1 },
      41: { prob: 0.65, amount: 1 },
      42: { prob: 0.78, amount: 2 },
    }
    return gkMap[age] ?? (age >= 42 ? { prob: 0.90, amount: 2 } : null)
  }

  if (isDurable) {
    const durMap: Record<number, DeclineConfig> = {
      32: { prob: 0.12, amount: 1 },
      33: { prob: 0.20, amount: 1 },
      34: { prob: 0.30, amount: 1 },
      35: { prob: 0.42, amount: 1 },
      36: { prob: 0.55, amount: 1 },
      37: { prob: 0.70, amount: 2 },
    }
    return durMap[age] ?? (age >= 37 ? { prob: 0.85, amount: 2 } : null)
  }

  const stdMap: Record<number, DeclineConfig> = {
    30: { prob: 0.15, amount: 1 },
    31: { prob: 0.22, amount: 1 },
    32: { prob: 0.30, amount: 1 },
    33: { prob: 0.40, amount: 1 },
    34: { prob: 0.52, amount: 1 },
    35: { prob: 0.65, amount: 1 },
    36: { prob: 0.78, amount: 2 },
    37: { prob: 0.88, amount: 2 },
  }
  return stdMap[age] ?? (age >= 37 ? { prob: 0.95, amount: 2 } : null)
}

// Skills that decline faster (physical attributes)
const FAST_DECLINE_SKILLS: Array<[SkillKey, number]> = [
  ['physical',   0.30],
  ['winger',     0.20],
  ['scoring',    0.15],
  ['defending',  0.10],
  ['passing',    0.10],
  ['playmaking', 0.05],  // slowest to decline
  ['stamina',    0.10],
]

export function applySeasonalDecline(player: Player): Player {
  const config = getDeclineConfig(player.age, player.position)
  if (!config || Math.random() > config.prob) return player

  // Pick which skill declines
  const total = FAST_DECLINE_SKILLS.reduce((s, [, w]) => s + w, 0)
  let rand = Math.random() * total
  let declineSkill: SkillKey = 'physical'
  for (const [skill, weight] of FAST_DECLINE_SKILLS) {
    rand -= weight
    if (rand <= 0) { declineSkill = skill; break }
  }

  // GK only goalkeeping declines
  if (player.position === 'GK') declineSkill = 'goalkeeping'

  const updated = { ...player, skills: { ...player.skills } }
  const current = (updated.skills as Record<string, number>)[declineSkill] as number
  const newVal  = Math.max(SKILL_MIN, current - config.amount)
  ;(updated.skills as Record<string, number>)[declineSkill] = newVal

  return updated
}

// ─── LEADERSHIP / EXPERIENCE GROWTH ──────────────────────────────────────────

export function applySecondaryGrowth(player: Player): Player {
  const updated = { ...player, skills: { ...player.skills } }

  // Leadership grows with age and experience
  if (player.age >= 25 && player.skills.leadership < SKILL_MAX) {
    if (Math.random() < 0.3) {
      updated.skills.leadership = clamp(player.skills.leadership + 1, SKILL_MIN, SKILL_MAX)
    }
  }

  // Experience grows every season
  if (player.skills.experience < SKILL_MAX) {
    if (Math.random() < 0.5) {
      updated.skills.experience = clamp(player.skills.experience + 1, SKILL_MIN, SKILL_MAX)
    }
  }

  return updated
}

// ─── INJURY RECOVERY ──────────────────────────────────────────────────────────

export function applyInjuryRecovery(player: Player, medicalLevel: number): Player {
  if (player.status.injuryWeeksLeft <= 0) return player

  const recoveryBonus = medicalLevel >= 3 ? 0.5 : medicalLevel >= 2 ? 0.25 : 0
  const baseRecovery  = 1

  const updated = { ...player, status: { ...player.status } }
  updated.status.injuryWeeksLeft = Math.max(
    0,
    player.status.injuryWeeksLeft - baseRecovery - (Math.random() < recoveryBonus ? 1 : 0)
  )

  if (updated.status.injuryWeeksLeft <= 0) {
    updated.status.injuryType     = 'NONE'
    updated.status.injurySeverity = 'NONE'
  }

  return updated
}

// ─── FORM FLUCTUATION ────────────────────────────────────────────────────────

export function applyFormFluctuation(player: Player): Player {
  const delta   = randInt(-1, 1)
  const newForm = clamp(player.status.form + delta, 1, 10)
  return { ...player, status: { ...player.status, form: newForm } }
}

// ─── AGE PLAYER (end of season) ───────────────────────────────────────────────

export function agePlayer(player: Player): Player {
  return { ...player, age: player.age + 1 }
}

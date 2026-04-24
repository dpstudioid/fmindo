import type { Staff, StaffRole, StaffLevel } from '@/types'
import { nanoid } from '@/utils/nanoid'
import { randInt, pickRandom } from '@/utils/mathUtils'
import { generatePlayerName } from '@/generators/nameGenerator'

// ─── STAFF NAME GENERATION ────────────────────────────────────────────────────

function generateStaffName(): string {
  const { name } = generatePlayerName()
  return name
}

// ─── SKILL GENERATION PER ROLE ────────────────────────────────────────────────

function generateSkills(role: StaffRole, level: StaffLevel): Record<string, number> {
  const base = 5 + level * 2
  const peak = base + randInt(0, 3)

  const templates: Record<StaffRole, string[]> = {
    ASSISTANT_MANAGER: ['tacticalKnowledge','manManagement','motivating','analyzing','experience'],
    FITNESS_COACH:     ['fitnessScience','injuryPrevention','rehabilitation','nutrition','loadManagement'],
    GK_COACH:         ['gkTechnique','shotStopping','distribution','sweeperKeeping','mentalCoaching'],
    YOUTH_COACH:      ['youthDevelopment','talentSpotting','patience','technicalCoaching','psychology'],
    ATTACKING_COACH:  ['finishing','movement','crossingDelivery','pressingMechanics','creativePlay'],
    DEFENSIVE_COACH:  ['defensiveShape','marking','aerialDefending','counterPressing','communication'],
    MEDICAL_STAFF:    ['sportsMedicine','surgery','physiotherapy','mentalHealth','nutrition'],
    SCOUT:            ['scoutingNetwork','talentRecognition','regionalExpertise','reportQuality','speed'],
  }

  const skills: Record<string, number> = {}
  for (const skill of templates[role]) {
    skills[skill] = Math.min(20, Math.max(1, base + randInt(-1, 3)))
  }
  // One signature skill is higher
  const sig = pickRandom(templates[role])
  skills[sig] = Math.min(20, peak + randInt(1, 3))

  return skills
}

// ─── SALARY TABLES ────────────────────────────────────────────────────────────

const SALARY_BY_LEVEL: Record<StaffLevel, [number, number]> = {
  1: [1_500, 3_000],
  2: [3_500, 7_000],
  3: [8_000, 14_000],
  4: [16_000, 28_000],
}

const HIRE_FEE_BY_LEVEL: Record<StaffLevel, [number, number]> = {
  1: [2_000, 5_000],
  2: [8_000, 15_000],
  3: [20_000, 40_000],
  4: [50_000, 100_000],
}

// ─── GENERATE STAFF ───────────────────────────────────────────────────────────

export function generateStaff(role: StaffRole, level: StaffLevel): Staff {
  const [minSalary, maxSalary] = SALARY_BY_LEVEL[level]
  const [minFee, maxFee]       = HIRE_FEE_BY_LEVEL[level]

  const scoutRegions = ['sumatera','jawa','kalimantan','sulawesi','bali_ntt','maluku_papua','jabodetabek']

  return {
    id:            nanoid(),
    name:          generateStaffName(),
    role,
    level,
    skills:        generateSkills(role, level) as Staff['skills'],
    weeklySalary:  randInt(minSalary, maxSalary),
    hireFee:       randInt(minFee, maxFee),
    contractYears: randInt(1, 3),
    specialization:role === 'SCOUT' ? pickRandom(scoutRegions) : null,
    isAvailable:   true,
  }
}

// ─── GENERATE STAFF MARKET ────────────────────────────────────────────────────

const ROLE_WEIGHTS: Array<[StaffRole, number]> = [
  ['ASSISTANT_MANAGER', 0.12],
  ['FITNESS_COACH',     0.15],
  ['GK_COACH',         0.10],
  ['YOUTH_COACH',      0.12],
  ['ATTACKING_COACH',  0.12],
  ['DEFENSIVE_COACH',  0.12],
  ['MEDICAL_STAFF',    0.12],
  ['SCOUT',            0.15],
]

export function generateStaffMarket(division: 1 | 2 | 3, count = 12): Staff[] {
  const maxLevel = division as StaffLevel
  const market: Staff[] = []

  for (let i = 0; i < count; i++) {
    // Weighted role selection
    let rand = Math.random()
    let role: StaffRole = 'FITNESS_COACH'
    for (const [r, w] of ROLE_WEIGHTS) {
      rand -= w
      if (rand <= 0) { role = r; break }
    }

    // Level weighted toward lower for lower divisions
    const levelRoll = Math.random()
    const level: StaffLevel = levelRoll < 0.45 ? 1 :
      levelRoll < 0.75 ? 2 :
      levelRoll < 0.92 ? Math.min(3, maxLevel) as StaffLevel :
      maxLevel

    market.push(generateStaff(role, level))
  }

  return market
}

// ─── HIRE STAFF ───────────────────────────────────────────────────────────────

export interface HireResult {
  success: boolean
  message: string
}

export function validateHire(
  staff:        Staff,
  currentStaff: Staff[],
  balance:      number,
  division:     1 | 2 | 3,
): HireResult {
  const maxStaff = division === 1 ? 8 : division === 2 ? 5 : 3

  if (currentStaff.length >= maxStaff) {
    return { success: false, message: `Max ${maxStaff} staff untuk Divisi ${division}. Pecat staff lain dulu.` }
  }

  if (balance < staff.hireFee) {
    return { success: false, message: `Budget tidak cukup. Dibutuhkan ${staff.hireFee.toLocaleString()}.` }
  }

  // Can only have 1 of each role (except scout: max 3)
  const sameRole = currentStaff.filter(s => s.role === staff.role)
  const maxOfRole = staff.role === 'SCOUT' ? 3 : 1
  if (sameRole.length >= maxOfRole) {
    return { success: false, message: `Sudah ada ${maxOfRole} ${staff.role.replace(/_/g,' ')} di tim.` }
  }

  return { success: true, message: 'Staff berhasil di-hire!' }
}

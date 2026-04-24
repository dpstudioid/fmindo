// ─── POSISI STAFF ─────────────────────────────────────────────────────────────

export type StaffRole =
  | 'ASSISTANT_MANAGER'
  | 'FITNESS_COACH'
  | 'GK_COACH'
  | 'YOUTH_COACH'
  | 'ATTACKING_COACH'
  | 'DEFENSIVE_COACH'
  | 'MEDICAL_STAFF'
  | 'SCOUT'

export type StaffLevel = 1 | 2 | 3 | 4  // bintang

// ─── SKILL STAFF ──────────────────────────────────────────────────────────────

export interface AssistantManagerSkills {
  tacticalKnowledge: number  // 1–20
  manManagement:     number
  motivating:        number
  analyzing:         number
  experience:        number
}

export interface FitnessCoachSkills {
  fitnessScience:    number
  injuryPrevention:  number
  rehabilitation:    number
  nutrition:         number
  loadManagement:    number
}

export interface GKCoachSkills {
  gkTechnique:    number
  shotStopping:   number
  distribution:   number
  sweeperKeeping: number
  mentalCoaching: number
}

export interface YouthCoachSkills {
  youthDevelopment: number
  talentSpotting:   number
  patience:         number
  technicalCoaching:number
  psychology:       number
}

export interface AttackingCoachSkills {
  finishing:        number
  movement:         number
  crossingDelivery: number
  pressingMechanics:number
  creativePlay:     number
}

export interface DefensiveCoachSkills {
  defensiveShape:   number
  marking:          number
  aerialDefending:  number
  counterPressing:  number
  communication:    number
}

export interface MedicalSkills {
  sportsMedicine:   number
  surgery:          number
  physiotherapy:    number
  mentalHealth:     number
  nutrition:        number
}

export interface ScoutSkills {
  scoutingNetwork:  number
  talentRecognition:number
  regionalExpertise:number
  reportQuality:    number
  speed:            number
}

export type StaffSkills =
  | AssistantManagerSkills
  | FitnessCoachSkills
  | GKCoachSkills
  | YouthCoachSkills
  | AttackingCoachSkills
  | DefensiveCoachSkills
  | MedicalSkills
  | ScoutSkills

// ─── STAFF ────────────────────────────────────────────────────────────────────

export interface Staff {
  id:           string
  name:         string
  role:         StaffRole
  level:        StaffLevel
  skills:       StaffSkills
  weeklySalary: number
  hireFee:      number
  contractYears:number
  specialization: string | null  // untuk scout: wilayah spesialisasi
  isAvailable:  boolean
}

// ─── SCOUTING ─────────────────────────────────────────────────────────────────

export type ScoutingRegion =
  | 'sumatera'
  | 'jawa'
  | 'kalimantan'
  | 'sulawesi'
  | 'bali_ntt'
  | 'maluku_papua'
  | 'jabodetabek'

export type PlayerTier = 'ORDINARY' | 'PROMISING' | 'TALENTED' | 'WONDERKID'

export interface ScoutingMission {
  id:         string
  scoutId:    string
  region:     ScoutingRegion
  startWeek:  number
  startSeason:number
  durationWeeks: number
  isComplete: boolean
  reports:    ScoutReport[]
}

export interface ScoutReport {
  id:         string
  missionId:  string
  playerId:   string  // ID pemain yang ditemukan (tersimpan di pool)
  tier:       PlayerTier
  isRead:     boolean
  revealedSkills: string[]  // skill yang terungkap berdasarkan kualitas scout
  scoutNotes: string
  isRecruited:boolean
  isWatched:  boolean
}

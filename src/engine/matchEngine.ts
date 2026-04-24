import type {
  Player, Club, Lineup, Tactics,
  MatchEvent, MatchReport, MatchStats,
  Weather, PitchCondition, Referee,
  PlayerMatchPerformance, ShotType,
} from '@/types'
import { nanoid } from '@/utils/nanoid'
import { randInt, pickRandom, clamp, average } from '@/utils/mathUtils'
import {
  HOME_ADVANTAGE, MOMENTUM_MAX, MOMENTUM_MIN, MOMENTUM_DECAY,
  GOAL_PROB_MIN, GOAL_PROB_MAX, TICKS_PER_MATCH,
  BASE_SHOT_PROBABILITIES, SKILL_WEIGHTS_BY_POSITION,
} from '@/constants'

// ─── TYPES ────────────────────────────────────────────────────────────────────

interface TeamMatchState {
  club:        Club
  players:     Player[]    // all squad
  starters:    Player[]    // 11 starters
  bench:       Player[]
  lineup:      Lineup
  tactics:     Tactics
  isHome:      boolean
}

interface MatchState {
  homeScore:  number
  awayScore:  number
  minute:     number
  momentum:   number   // -8 to +8 (positive = home advantage)
  homeStats:  MatchStats
  awayStats:  MatchStats
  events:     MatchEvent[]
  performances: Map<string, PlayerMatchPerformance>
  injuryTime: number
  isHalfTime: boolean
}

// ─── CONDITION MULTIPLIER ─────────────────────────────────────────────────────

function conditionMultiplier(condition: number): number {
  if (condition >= 80) return 1.00
  if (condition >= 65) return 0.95
  if (condition >= 50) return 0.85
  if (condition >= 35) return 0.72
  return 0.58
}

// ─── MORAL MULTIPLIER ─────────────────────────────────────────────────────────

function moralMultiplier(avgMoral: number, chemistry: number): number {
  const combined = chemistry * 0.4 + avgMoral * 0.6
  if (combined >= 9) return 1.12
  if (combined >= 7) return 1.05
  if (combined >= 5) return 1.00
  if (combined >= 3) return 0.92
  return 0.82
}

// ─── TACTIC MODIFIER ──────────────────────────────────────────────────────────

function getMentalityModifier(mentality: Tactics['instructions']['mentality']): { attack: number; defense: number } {
  const map = {
    VERY_ATTACKING: { attack: +8,  defense: -6 },
    ATTACKING:      { attack: +5,  defense: -3 },
    BALANCED:       { attack:  0,  defense:  0 },
    DEFENSIVE:      { attack: -4,  defense: +5 },
    VERY_DEFENSIVE: { attack: -8,  defense: +8 },
  }
  return map[mentality]
}

function getPressingModifier(pressing: Tactics['instructions']['pressing']): number {
  return { NONE: -2, MEDIUM: +2, HIGH: +6, GEGENPRESSING: +10 }[pressing]
}

// ─── TACTIC CLASH ─────────────────────────────────────────────────────────────

function getTacticClashModifier(myTactics: Tactics, oppTactics: Tactics): number {
  const myPress  = myTactics.instructions.pressing
  const oppTempo = oppTactics.instructions.tempo
  const myTempo  = myTactics.instructions.tempo

  let bonus = 0
  if (myPress === 'HIGH'         && oppTempo === 'SLOW_BUILDUP') bonus += 8
  if (myPress === 'HIGH'         && oppTempo === 'DIRECT')       bonus -= 5
  if (myPress === 'GEGENPRESSING'&& oppTempo === 'SLOW_BUILDUP') bonus += 12
  if (myTempo  === 'LONG_BALL'   && myPress  === 'HIGH')         bonus += 4
  if (myTempo  === 'DIRECT'      && myPress  === 'HIGH')         bonus -= 3
  return bonus
}

// ─── WEATHER MODIFIER ─────────────────────────────────────────────────────────

function getWeatherModifier(weather: Weather, tactics: Tactics): { attack: number; defense: number } {
  const tempo = tactics.instructions.tempo
  switch (weather) {
    case 'HEAVY_RAIN': return {
      attack:  tempo === 'LONG_BALL' ? +3 : -8,
      defense: +2,
    }
    case 'LIGHT_RAIN':  return { attack: -3, defense: +1 }
    case 'HOT':         return { attack: -2, defense: -1 }  // stamina turun lebih cepat
    case 'WINDY':       return { attack: -4, defense: 0 }
    case 'STORM':       return { attack: -8, defense: -3 }
    default:            return { attack:  0, defense: 0 }
  }
}

// ─── TEAM RATING ──────────────────────────────────────────────────────────────

function calculateTeamRating(
  team:      TeamMatchState,
  oppTeam:   TeamMatchState,
  weather:   Weather,
  momentum:  number,
): { attack: number; defense: number } {
  const starters = team.starters

  const forwards  = starters.filter(p => ['ST','CF','RW','LW'].includes(p.position))
  const mids      = starters.filter(p => ['CM','CDM','CAM','RM','LM'].includes(p.position))
  const defs      = starters.filter(p => ['CB','RB','LB','RWB','LWB'].includes(p.position))
  const gk        = starters.find(p => p.position === 'GK')

  const avgCondition = average(starters.map(p => p.status.condition))
  const avgMoral     = average(starters.map(p => p.status.moral))
  const chemistry    = team.club.fanLoyalty  // proxy for team chemistry

  // Base attack
  let attack =
    (forwards.length  ? average(forwards.map(p => p.skills.scoring))   : 6) * 0.35 +
    (forwards.length  ? average(forwards.map(p => p.skills.winger))    : 6) * 0.20 +
    (mids.length      ? average(mids.map(p => p.skills.playmaking))    : 6) * 0.25 +
    (mids.length      ? average(mids.map(p => p.skills.passing))       : 6) * 0.10 +
    average(starters.map(p => p.skills.physical)) * 0.10

  // Base defense
  let defense =
    (defs.length ? average(defs.map(p => p.skills.defending))  : 6) * 0.40 +
    (gk          ? gk.skills.goalkeeping                        : 6) * 0.30 +
    (defs.length ? average(defs.map(p => p.skills.physical))   : 6) * 0.15 +
    (mids.length ? average(mids.map(p => p.skills.defending))  : 6) * 0.15

  // Condition multiplier
  const condMult  = conditionMultiplier(avgCondition)
  const moralMult = moralMultiplier(avgMoral, chemistry)
  attack  *= condMult * moralMult
  defense *= condMult * moralMult

  // Home advantage
  if (team.isHome) {
    attack  += HOME_ADVANTAGE
    defense += HOME_ADVANTAGE * 0.5
  }

  // Mentality
  const mental = getMentalityModifier(team.tactics.instructions.mentality)
  attack  += mental.attack
  defense += mental.defense

  // Pressing
  attack += getPressingModifier(team.tactics.instructions.pressing)

  // Tactic clash
  attack += getTacticClashModifier(team.tactics, oppTeam.tactics)

  // Weather
  const wMod = getWeatherModifier(weather, team.tactics)
  attack  += wMod.attack
  defense += wMod.defense

  // Momentum
  const momSign = team.isHome ? 1 : -1
  attack += momentum * momSign * 0.5

  // Tactic familiarity
  const famMult = 0.90 + (team.tactics.tacticFamiliarity / 100) * 0.10
  attack  *= famMult
  defense *= famMult

  return {
    attack:  Math.max(1, attack),
    defense: Math.max(1, defense),
  }
}

// ─── GOAL PROBABILITY ────────────────────────────────────────────────────────

function calculateGoalProb(
  shotType:  ShotType,
  attacking: TeamMatchState,
  defending: TeamMatchState,
  state:     MatchState,
): number {
  const scorer = getBestScorer(attacking.starters)
  const gk     = defending.starters.find(p => p.position === 'GK')
  const defs   = defending.starters.filter(p => ['CB','RB','LB','CDM'].includes(p.position))

  let prob = BASE_SHOT_PROBABILITIES[shotType] ?? 0.25

  // Scorer skill
  prob += (scorer.skills.scoring - 10) * 0.015

  // Form & condition
  if (scorer.status.form     >= 8) prob += 0.04
  if (scorer.status.form     <= 3) prob -= 0.05
  if (scorer.status.condition < 60) prob -= 0.05
  if (scorer.status.condition > 85) prob += 0.02

  // Momentum
  const momBonus = attacking.isHome
    ? state.momentum * 0.008
    : -state.momentum * 0.008
  prob += momBonus

  // GK
  if (gk) {
    prob -= (gk.skills.goalkeeping - 10) * 0.012
    if (gk.status.condition > 85) prob -= 0.03
    if (gk.status.condition < 50) prob += 0.04
    if (gk.status.form >= 8)      prob -= 0.04
  }

  // Defenders
  if (defs.length) {
    const avgDef = average(defs.map(p => p.skills.defending))
    prob -= (avgDef - 10) * 0.008
  }

  return clamp(prob, GOAL_PROB_MIN, GOAL_PROB_MAX)
}

function getBestScorer(starters: Player[]): Player {
  const attackers = starters.filter(p => ['ST','CF','RW','LW','CAM'].includes(p.position))
  if (attackers.length) {
    return attackers.reduce((best, p) =>
      p.skills.scoring > best.skills.scoring ? p : best
    )
  }
  return starters[randInt(0, starters.length - 1)]
}

function selectGoalScorer(starters: Player[], shotType: ShotType): Player {
  const weights: Array<[Player, number]> = starters.map(p => {
    const isAttacker = ['ST','CF','RW','LW','CAM'].includes(p.position)
    const isMid      = ['CM','CDM','RM','LM'].includes(p.position)
    let w = isAttacker ? p.skills.scoring * 3 : isMid ? p.skills.scoring * 1.5 : p.skills.scoring * 0.5
    if (shotType === 'HEADER') w = p.skills.physical * 2
    if (shotType === 'LONG_RANGE') w = p.skills.scoring * 1.2
    return [p, Math.max(1, w)]
  })

  const total = weights.reduce((s, [, w]) => s + w, 0)
  let rand = Math.random() * total
  for (const [player, weight] of weights) {
    rand -= weight
    if (rand <= 0) return player
  }
  return starters[0]
}

function selectAssister(starters: Player[], scorer: Player): Player | null {
  if (Math.random() > 0.65) return null
  const candidates = starters.filter(p => p.id !== scorer.id && ['CM','CAM','RM','LM','RW','LW','RB','LB'].includes(p.position))
  if (!candidates.length) return null
  return candidates.reduce((best, p) => p.skills.passing > best.skills.passing ? p : best)
}

// ─── NARRATIVE GENERATOR ──────────────────────────────────────────────────────

function generateNarrative(
  eventType: MatchEvent['type'],
  minute:    number,
  scorer?:   Player,
  assister?: Player | null,
  shotType?: ShotType,
): string {
  const timePrefix = minute >= 85 ? `⚡ MENIT AKHIR! ${minute}' ` : `${minute}' `

  if (eventType === 'GOAL') {
    const assistStr = assister ? ` (assist: ${assister.name})` : ''
    const templates = {
      ONE_ON_ONE:   [`${scorer?.name} lolos dan tenang selesaikan satu lawan satu dengan kiper!`],
      HEADER:       [`Sundulan ${scorer?.name} yang sempurna di tiang jauh!`],
      DIRECT_SHOT:  [`Tembakan keras ${scorer?.name} tidak bisa dijangkau kiper!`],
      LONG_RANGE:   [`GOL SPEKTAKULER! Tembakan dari luar kotak ${scorer?.name} melengkung masuk!`],
      SET_PIECE:    [`Bola mati yang sempurna berujung gol ${scorer?.name}!`],
      PENALTY:      [`${scorer?.name} menendang penalti ke sudut — GOOOOL!`],
    }
    const tmpl = shotType ? (templates[shotType] ?? templates.DIRECT_SHOT) : templates.DIRECT_SHOT
    return `${timePrefix}⚽ GOL! ${pickRandom(tmpl)}${assistStr}`
  }

  if (eventType === 'MISS') {
    return `${timePrefix}❌ ${pickRandom([
      'Tembakan melebar tipis dari tiang!',
      'Kiper membuat penyelamatan luar biasa!',
      'Offside! Peluang emas terbuang.',
      'Crossbar! Bola membentur tiang dan keluar!',
    ])}`
  }

  if (eventType === 'YELLOW_CARD') return `${minute}' 🟨 Kartu kuning untuk ${scorer?.name ?? 'pemain'}`
  if (eventType === 'RED_CARD')    return `${minute}' 🟥 KARTU MERAH! ${scorer?.name ?? 'Pemain'} diusir!`
  if (eventType === 'INJURY')      return `${minute}' 🚑 ${scorer?.name ?? 'Pemain'} mengalami cedera`
  if (eventType === 'GREAT_SAVE')  return `${minute}' 🧤 Penyelamatan gemilang kiper!`

  return `${minute}' 📋 ${pickRandom([
    'Permainan berjalan ketat di tengah lapangan.',
    'Kedua tim saling menekan dengan intensitas tinggi.',
    'Penguasaan bola seimbang antara kedua tim.',
    'Pelanggaran keras — wasit memberikan peringatan.',
  ])}`
}

// ─── SIMULATE TICK ────────────────────────────────────────────────────────────

function simulateTick(
  minute:    number,
  home:      TeamMatchState,
  away:      TeamMatchState,
  state:     MatchState,
  weather:   Weather,
): MatchEvent | null {
  // Update momentum decay
  state.momentum = clamp(
    state.momentum * MOMENTUM_DECAY,
    MOMENTUM_MIN, MOMENTUM_MAX
  )

  // Stamina decay
  const minFactor = minute / 90
  home.starters.forEach(p => {
    const decay = (0.40 - p.skills.stamina * 0.01) * 3  // per tick (3 min)
    p.status.condition = clamp(p.status.condition - decay, 0, 100)
  })
  away.starters.forEach(p => {
    const decay = (0.40 - p.skills.stamina * 0.01) * 3
    p.status.condition = clamp(p.status.condition - decay, 0, 100)
  })

  // Calculate ratings
  const homeRating = calculateTeamRating(home, away, weather, state.momentum)
  const awayRating = calculateTeamRating(away, home, weather, -state.momentum)

  // Possession — who has the ball?
  const homePossProb = homeRating.attack / (homeRating.attack + awayRating.attack)
  const homeAttacking = Math.random() < homePossProb

  const attacking = homeAttacking ? home : away
  const defending = homeAttacking ? away : home
  const attRating  = homeAttacking ? homeRating.attack  : awayRating.attack
  const defRating  = homeAttacking ? awayRating.defense : homeRating.defense

  // Update possession stats
  if (homeAttacking) state.homeStats.possession += (1 / TICKS_PER_MATCH) * 100
  else               state.awayStats.possession += (1 / TICKS_PER_MATCH) * 100

  // Advance into danger zone?
  const advanceProb = clamp((attRating - defRating + 50) / 100, 0.20, 0.80)
  if (Math.random() > advanceProb) {
    // Neutral event — occasionally
    if (Math.random() < 0.15) {
      const event: MatchEvent = {
        id: nanoid(), minute, type: 'NEUTRAL',
        teamId: attacking.club.id, playerId: null, assistId: null, shotType: null,
        narrative: generateNarrative('NEUTRAL', minute),
        homeScore: state.homeScore, awayScore: state.awayScore,
      }
      return event
    }
    return null
  }

  // Chance created?
  const chanceProb = 0.22 + (attRating - 50) * 0.003
  if (Math.random() > chanceProb) return null

  // Shot type
  const shotWeights: Array<[ShotType, number]> = [
    ['DIRECT_SHOT', 0.40], ['HEADER', 0.25], ['ONE_ON_ONE', 0.20],
    ['LONG_RANGE',  0.10], ['SET_PIECE', 0.05],
  ]
  const shotTotal = shotWeights.reduce((s, [, w]) => s + w, 0)
  let rand = Math.random() * shotTotal
  let shotType: ShotType = 'DIRECT_SHOT'
  for (const [type, weight] of shotWeights) {
    rand -= weight
    if (rand <= 0) { shotType = type; break }
  }

  // Update shot stats
  if (homeAttacking) state.homeStats.shots++
  else               state.awayStats.shots++

  // Goal?
  const goalProb = calculateGoalProb(shotType, attacking, defending, state)
  const isGoal   = Math.random() < goalProb

  if (isGoal) {
    const scorer   = selectGoalScorer(attacking.starters, shotType)
    const assister = selectAssister(attacking.starters, scorer)

    if (homeAttacking) {
      state.homeScore++
      state.homeStats.shotsOnTarget++
      state.momentum += 3
    } else {
      state.awayScore++
      state.awayStats.shotsOnTarget++
      state.momentum -= 3
    }

    // Comeback boost
    const diff = state.homeScore - state.awayScore
    if (!homeAttacking && diff >= 2 && minute > 60) state.momentum += 1.5
    if ( homeAttacking && diff <= -2 && minute > 60) state.momentum -= 1.5

    // Track performance
    const perf = state.performances.get(scorer.id)
    if (perf) { perf.goals++; perf.rating += 1.5 }

    if (assister) {
      const aPerf = state.performances.get(assister.id)
      if (aPerf) { aPerf.assists++; aPerf.rating += 0.8 }
    }

    return {
      id: nanoid(), minute, type: 'GOAL',
      teamId: attacking.club.id,
      playerId:  scorer.id,
      assistId:  assister?.id ?? null,
      shotType,
      narrative: generateNarrative('GOAL', minute, scorer, assister, shotType),
      homeScore: state.homeScore,
      awayScore: state.awayScore,
    }
  }

  // Miss
  if (Math.random() < 0.45) {
    state.momentum -= 0.8
    state.homeStats.shotsOnTarget += homeAttacking ? 0 : 0
    return {
      id: nanoid(), minute, type: 'MISS',
      teamId: attacking.club.id,
      playerId: null, assistId: null, shotType,
      narrative: generateNarrative('MISS', minute),
      homeScore: state.homeScore, awayScore: state.awayScore,
    }
  }

  // Yellow card (random)
  if (Math.random() < 0.025) {
    const target = pickRandom(attacking.starters)
    const perf   = state.performances.get(target.id)
    if (perf) perf.yellowCards++
    if (homeAttacking) state.homeStats.yellowCards++
    else               state.awayStats.yellowCards++
    return {
      id: nanoid(), minute, type: 'YELLOW_CARD',
      teamId: attacking.club.id, playerId: target.id, assistId: null, shotType: null,
      narrative: generateNarrative('YELLOW_CARD', minute, target),
      homeScore: state.homeScore, awayScore: state.awayScore,
    }
  }

  return null
}

// ─── CALCULATE PLAYER RATINGS ─────────────────────────────────────────────────

function finalizePerformances(
  performances: Map<string, PlayerMatchPerformance>,
  homeScore: number,
  awayScore: number,
  homeClubId: string,
  allPlayers: Player[],
): PlayerMatchPerformance[] {
  return Array.from(performances.values()).map(perf => {
    const player = allPlayers.find(p => p.id === perf.playerId)
    if (!player) return perf

    let rating = 6.0
    rating += perf.goals   * 1.5
    rating += perf.assists * 0.8
    rating -= perf.yellowCards * 0.5
    rating -= perf.redCard ? 2.0 : 0

    // Team result
    const isHome       = player.id.includes(homeClubId)  // rough check
    const teamWon      = homeScore > awayScore
    const teamDrew     = homeScore === awayScore
    if (teamWon || teamDrew) rating += teamWon ? 0.3 : 0.1

    // Condition bonus
    if (perf.conditionEnd > 85) rating += 0.2
    if (perf.conditionEnd < 50) rating -= 0.3

    // Small random variance
    rating += (Math.random() - 0.5) * 0.6

    return { ...perf, rating: clamp(Math.round(rating * 10) / 10, 1, 10) }
  })
}

// ─── MAIN SIMULATE MATCH ──────────────────────────────────────────────────────

export interface SimulateMatchOptions {
  homeClub:    Club
  awayClub:    Club
  homePlayers: Player[]
  awayPlayers: Player[]
  homeLineup:  Lineup
  awayLineup:  Lineup
  weather:     Weather
  pitchCondition: PitchCondition
  referee:     Referee
}

export interface SimulateMatchResult {
  report: MatchReport
  homeGoals: number
  awayGoals: number
}

export function simulateMatch(opts: SimulateMatchOptions): SimulateMatchResult {
  const { homeClub, awayClub, homePlayers, awayPlayers, homeLineup, awayLineup, weather, pitchCondition, referee } = opts

  // Build starters
  const homeStarters = homeLineup.playerIds
    .map(id => homePlayers.find(p => p.id === id))
    .filter((p): p is Player => !!p)
    .slice(0, 11)

  const awayStarters = awayLineup.playerIds
    .map(id => awayPlayers.find(p => p.id === id))
    .filter((p): p is Player => !!p)
    .slice(0, 11)

  const homeTeam: TeamMatchState = {
    club: homeClub, players: homePlayers, starters: homeStarters,
    bench: homeLineup.benchIds.map(id => homePlayers.find(p => p.id === id)).filter((p): p is Player => !!p),
    lineup: homeLineup, tactics: homeLineup.tactics, isHome: true,
  }

  const awayTeam: TeamMatchState = {
    club: awayClub, players: awayPlayers, starters: awayStarters,
    bench: awayLineup.benchIds.map(id => awayPlayers.find(p => p.id === id)).filter((p): p is Player => !!p),
    lineup: awayLineup, tactics: awayLineup.tactics, isHome: false,
  }

  // Init performances
  const performances = new Map<string, PlayerMatchPerformance>()
  ;[...homeStarters, ...awayStarters].forEach(p => {
    performances.set(p.id, {
      playerId: p.id, rating: 6.0, goals: 0, assists: 0,
      yellowCards: 0, redCard: false,
      minutesPlayed: 90, wasSubstituted: false,
      conditionEnd: p.status.condition,
      isGK: p.position === 'GK',
      cleanSheet: false,
    })
  })

  // Init match state
  const state: MatchState = {
    homeScore: 0, awayScore: 0,
    minute: 0,
    momentum: 0,
    homeStats: { possession: 0, shots: 0, shotsOnTarget: 0, corners: 0, yellowCards: 0, redCards: 0, fouls: 0, offsides: 0, distanceCovered: 0 },
    awayStats: { possession: 0, shots: 0, shotsOnTarget: 0, corners: 0, yellowCards: 0, redCards: 0, fouls: 0, offsides: 0, distanceCovered: 0 },
    events: [],
    performances,
    injuryTime: randInt(1, 5),
    isHalfTime: false,
  }

  // Simulate ticks
  const minutes = Array.from({ length: TICKS_PER_MATCH }, (_, i) => (i + 1) * 3)
  const injuryMinutes = [90 + randInt(1, state.injuryTime)]

  for (const minute of [...minutes, ...injuryMinutes]) {
    state.minute = minute
    const event = simulateTick(minute, homeTeam, awayTeam, state, weather)
    if (event) state.events.push(event)
  }

  // Possession normalize
  const totalPos = state.homeStats.possession + state.awayStats.possession
  if (totalPos > 0) {
    state.homeStats.possession = Math.round((state.homeStats.possession / totalPos) * 100)
    state.awayStats.possession = 100 - state.homeStats.possession
  }

  // Finalize performances
  const finalPerfs = finalizePerformances(
    performances, state.homeScore, state.awayScore,
    homeClub.id, [...homePlayers, ...awayPlayers]
  )

  // Man of match
  const allPerfs = finalPerfs.filter(p =>
    homeStarters.some(s => s.id === p.playerId) || awayStarters.some(s => s.id === p.playerId)
  )
  const mom = allPerfs.reduce((best, p) => p.rating > best.rating ? p : best, allPerfs[0])

  // Attendance
  const baseCapacity = homeClub.infrastructure.stadiumCapacity
  const occupancy    = 0.4 + (homeClub.fanMood / 10) * 0.4
  const attendance   = Math.round(baseCapacity * occupancy)

  const report: MatchReport = {
    matchId:      nanoid(),
    homeScore:    state.homeScore,
    awayScore:    state.awayScore,
    result:       state.homeScore > state.awayScore ? 'WIN' : state.homeScore === state.awayScore ? 'DRAW' : 'LOSS',
    events:       state.events,
    homeStats:    state.homeStats,
    awayStats:    state.awayStats,
    performances: finalPerfs,
    manOfMatch:   mom?.playerId ?? null,
    weather,
    pitchCondition,
    refereeId:    referee.id,
    attendance,
  }

  return { report, homeGoals: state.homeScore, awayGoals: state.awayScore }
}

// ─── GENERATE WEATHER ─────────────────────────────────────────────────────────

export function generateWeather(region: string, week: number): Weather {
  const isRainySeason = week >= 25 || week <= 4

  const weatherByRegion: Record<string, Array<[Weather, number]>> = {
    sumatera:     isRainySeason
      ? [['HEAVY_RAIN',0.45],['LIGHT_RAIN',0.35],['CLOUDY',0.20]]
      : [['CLEAR',0.40],['HOT',0.35],['CLOUDY',0.25]],
    jawa:         isRainySeason
      ? [['LIGHT_RAIN',0.40],['HEAVY_RAIN',0.35],['CLOUDY',0.25]]
      : [['CLEAR',0.50],['HOT',0.30],['CLOUDY',0.20]],
    kalimantan:   isRainySeason
      ? [['HEAVY_RAIN',0.50],['LIGHT_RAIN',0.35],['STORM',0.15]]
      : [['HOT',0.45],['CLOUDY',0.35],['CLEAR',0.20]],
    sulawesi:     isRainySeason
      ? [['LIGHT_RAIN',0.45],['HEAVY_RAIN',0.30],['CLOUDY',0.25]]
      : [['CLEAR',0.45],['HOT',0.35],['CLOUDY',0.20]],
    maluku_papua: isRainySeason
      ? [['HEAVY_RAIN',0.55],['STORM',0.25],['CLOUDY',0.20]]
      : [['CLOUDY',0.40],['HOT',0.35],['LIGHT_RAIN',0.25]],
    default:      [['CLEAR',0.40],['CLOUDY',0.30],['LIGHT_RAIN',0.20],['HOT',0.10]],
  }

  const weights = weatherByRegion[region] ?? weatherByRegion.default
  const total   = weights.reduce((s, [, w]) => s + w, 0)
  let rand = Math.random() * total
  for (const [w, weight] of weights) {
    rand -= weight
    if (rand <= 0) return w
  }
  return 'CLEAR'
}

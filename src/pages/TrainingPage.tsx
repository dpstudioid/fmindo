import { useState } from 'react'
import { useGameStore, selectGame } from '@/store'
import { xpNeeded } from '@/engine/playerEngine'
import type { TeamTrainingProgram, TrainingIntensity, IndividualTrainingProgram, Player } from '@/types'
import { calculateOverall } from '@/generators/playerGenerator'
import clsx from 'clsx'

type ActiveTab = 'TEAM' | 'INDIVIDUAL' | 'PROGRESS'

const TEAM_PROGRAMS: {
  key: TeamTrainingProgram; label: string; icon: string; skills: string; condCost: number
}[] = [
  { key: 'FITNESS',    label: 'Fitness Training',   icon: '🏃', skills: 'Stamina',          condCost: -3  },
  { key: 'ATTACKING',  label: 'Attacking Drills',   icon: '⚔️', skills: 'Scoring, Winger',  condCost: -5  },
  { key: 'DEFENDING',  label: 'Defending Drills',   icon: '🛡️', skills: 'Defending',        condCost: -5  },
  { key: 'SET_PIECES', label: 'Set Pieces',         icon: '🎯', skills: 'Passing, Scoring',  condCost: -2  },
  { key: 'TACTICAL',   label: 'Tactical Drills',    icon: '🧠', skills: 'Playmaking',        condCost: -2  },
  { key: 'GK_TRAINING',label: 'GK Training',        icon: '🧤', skills: 'Goalkeeping (GK)',  condCost: -3  },
  { key: 'REST',       label: 'Rest Week',          icon: '😴', skills: 'Recovery +20%',     condCost: +20 },
]

const INDIVIDUAL_PROGRAMS: { key: IndividualTrainingProgram; label: string; skill: string; condCost: number }[] = [
  { key: 'INTENSIVE_SHOOTING',  label: 'Intensive Shooting',   skill: 'Scoring',     condCost: 15 },
  { key: 'CROSSING_DRIBBLING',  label: 'Crossing & Dribbling', skill: 'Winger',      condCost: 12 },
  { key: 'DEFENSIVE_MASTERY',   label: 'Defensive Mastery',    skill: 'Defending',   condCost: 12 },
  { key: 'VISION_TRAINING',     label: 'Vision Training',      skill: 'Playmaking',  condCost: 10 },
  { key: 'STRENGTH_POWER',      label: 'Strength & Power',     skill: 'Physical',    condCost: 8  },
  { key: 'GK_REFLEXES',         label: 'GK Reflexes',          skill: 'Goalkeeping', condCost: 15 },
  { key: 'STAMINA_BOOST',       label: 'Stamina Boost',        skill: 'Stamina',     condCost: 5  },
  { key: 'LEADERSHIP_WORKSHOP', label: 'Leadership Workshop',  skill: 'Leadership',  condCost: 5  },
]

const INTENSITY_OPTIONS: { key: TrainingIntensity; label: string; xpMult: string; risk: string }[] = [
  { key: 'LIGHT',  label: '🌿 Ringan', xpMult: '×0.6', risk: 'Sangat rendah' },
  { key: 'NORMAL', label: '⚡ Normal', xpMult: '×1.0', risk: 'Rendah' },
  { key: 'HARD',   label: '🔥 Keras',  xpMult: '×1.5', risk: 'Lebih tinggi' },
]

const SKILL_COLORS: Record<string, string> = {
  scoring: 'bg-red-500', defending: 'bg-blue-500', playmaking: 'bg-purple-500',
  winger: 'bg-yellow-500', passing: 'bg-cyan-500', physical: 'bg-orange-500',
  goalkeeping: 'bg-emerald-500', stamina: 'bg-teal-500', leadership: 'bg-pink-500', experience: 'bg-indigo-500',
}

export default function TrainingPage() {
  const game        = useGameStore(selectGame)
  const setTraining = useGameStore(s => s.setWeeklyTraining)

  const [activeTab, setActiveTab]   = useState<ActiveTab>('TEAM')
  const [program, setProgram]       = useState<TeamTrainingProgram>('TACTICAL')
  const [intensity, setIntensity]   = useState<TrainingIntensity>('NORMAL')
  const [indSlots, setIndSlots]     = useState<Array<{ playerId: string; program: IndividualTrainingProgram }>>([])
  const [selectingSlot, setSelectingSlot] = useState<number | null>(null)
  const [applied, setApplied]       = useState(false)

  if (!game) return null

  const maxSlots   = game.club.infrastructure.trainingLevel + 1
  const avgCond    = game.players.length
    ? Math.round(game.players.reduce((s, p) => s + p.status.condition, 0) / game.players.length)
    : 0

  function applyTraining() {
    if (!game) return
    setTraining({
      week:       game.week,
      season:     game.season,
      team:       { program, intensity },
      individual: indSlots,
    })
    setApplied(true)
    setTimeout(() => setApplied(false), 2000)
  }

  function addIndSlot(playerId: string, prog: IndividualTrainingProgram) {
    if (selectingSlot === null) return
    const newSlots = [...indSlots]
    newSlots[selectingSlot] = { playerId, program: prog }
    setIndSlots(newSlots)
    setSelectingSlot(null)
  }

  function removeSlot(idx: number) {
    const newSlots = [...indSlots]
    newSlots.splice(idx, 1)
    setIndSlots(newSlots)
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-black">🏋️ Latihan</h1>
        <div className="text-xs text-pitch-400">
          Kondisi tim: <span className={clsx('font-bold', avgCond >= 75 ? 'text-accent-green' : avgCond >= 55 ? 'text-accent-yellow' : 'text-accent-red')}>{avgCond}%</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-pitch-700 mb-4">
        {(['TEAM','INDIVIDUAL','PROGRESS'] as ActiveTab[]).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={clsx('tab text-xs', activeTab === t ? 'tab-active' : 'tab-inactive')}>
            {t === 'TEAM' ? '👥 Tim' : t === 'INDIVIDUAL' ? '👤 Individual' : '📊 Progress'}
          </button>
        ))}
      </div>

      {/* TEAM TAB */}
      {activeTab === 'TEAM' && (
        <div className="space-y-4">
          <div>
            <div className="label mb-2">Program Latihan Tim</div>
            <div className="space-y-1.5">
              {TEAM_PROGRAMS.map(p => (
                <button key={p.key} onClick={() => setProgram(p.key)}
                  className={clsx('card w-full text-left flex items-center gap-3 py-2.5 transition-all',
                    program === p.key ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  <span className="text-xl shrink-0">{p.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{p.label}</div>
                    <div className="text-xs text-pitch-400">{p.skills}</div>
                  </div>
                  <div className={clsx('text-xs font-bold shrink-0', p.condCost > 0 ? 'text-accent-green' : 'text-pitch-500')}>
                    {p.condCost > 0 ? `+${p.condCost}% cond` : `${p.condCost}% cond`}
                  </div>
                  {program === p.key && <span className="text-accent-green shrink-0">✓</span>}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="label mb-2">Intensitas</div>
            <div className="grid grid-cols-3 gap-2">
              {INTENSITY_OPTIONS.map(opt => (
                <button key={opt.key} onClick={() => setIntensity(opt.key)}
                  className={clsx('card text-center py-3 transition-all',
                    intensity === opt.key ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  <div className="font-bold text-sm">{opt.label}</div>
                  <div className="text-xs text-pitch-400 mt-1">XP {opt.xpMult}</div>
                  <div className="text-xs text-pitch-500">{opt.risk}</div>
                </button>
              ))}
            </div>
          </div>

          <button onClick={applyTraining}
            className={clsx('w-full py-3 rounded-xl font-bold transition-all', applied ? 'bg-accent-green text-pitch-900' : 'btn-primary')}>
            {applied ? '✅ Program Diterapkan!' : '✅ Terapkan Program Latihan'}
          </button>

          {game.weeklyTraining && (
            <div className="card border-accent-green/30 text-sm">
              <div className="text-accent-green font-bold mb-1">Program Aktif Pekan Ini:</div>
              <div className="text-pitch-300">
                {TEAM_PROGRAMS.find(p => p.key === game.weeklyTraining?.team.program)?.label} —
                {' '}{game.weeklyTraining.team.intensity}
              </div>
            </div>
          )}
        </div>
      )}

      {/* INDIVIDUAL TAB */}
      {activeTab === 'INDIVIDUAL' && (
        <div className="space-y-4">
          <div className="card border-pitch-600 text-sm text-center">
            Slot tersedia: <span className="text-white font-bold">{maxSlots}</span>
            <span className="text-pitch-500 ml-2">(Upgrade Training Center untuk lebih banyak slot)</span>
          </div>

          {/* Active slots */}
          <div className="space-y-2">
            {Array.from({ length: maxSlots }, (_, i) => {
              const slot = indSlots[i]
              const player = slot ? game.players.find(p => p.id === slot.playerId) : null
              const prog = slot ? INDIVIDUAL_PROGRAMS.find(p => p.key === slot.program) : null

              return (
                <div key={i} className={clsx('card flex items-center gap-3', slot ? 'border-pitch-500' : 'border-dashed border-pitch-600')}>
                  <div className="w-8 h-8 rounded-lg bg-pitch-700 flex items-center justify-center text-sm font-bold text-pitch-400 shrink-0">
                    {i + 1}
                  </div>
                  {slot && player && prog ? (
                    <>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm truncate">{player.name}</div>
                        <div className="text-xs text-pitch-400">{prog.label} • -{prog.condCost}% cond</div>
                      </div>
                      <button onClick={() => removeSlot(i)} className="text-red-400 text-xs hover:text-red-300 shrink-0">✕</button>
                    </>
                  ) : (
                    <button onClick={() => setSelectingSlot(i)} className="flex-1 text-left text-sm text-pitch-500 hover:text-pitch-300">
                      + Tambah pemain ke slot ini
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {/* Player + program selector */}
          {selectingSlot !== null && (
            <div className="card border-accent-green animate-slide-up">
              <div className="label mb-3">Pilih Pemain → Program</div>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {INDIVIDUAL_PROGRAMS.map(prog => {
                  const isGKOnly = prog.key === 'GK_REFLEXES'
                  return (
                    <button key={prog.key}
                      onClick={() => {
                        // Pick best available player for this program
                        const available = game.players.filter(p =>
                          !indSlots.some(s => s.playerId === p.id) &&
                          (!isGKOnly || p.position === 'GK')
                        )
                        const best = available[0]
                        if (best) addIndSlot(best.id, prog.key)
                      }}
                      className="card text-xs text-center py-2 hover:border-accent-green transition-all">
                      <div className="font-semibold">{prog.label}</div>
                      <div className="text-pitch-400 mt-0.5">{prog.skill}</div>
                    </button>
                  )
                })}
              </div>
              <button onClick={() => setSelectingSlot(null)} className="btn-secondary w-full text-xs py-1.5">
                Batal
              </button>
            </div>
          )}

          {indSlots.length > 0 && (
            <button onClick={applyTraining}
              className={clsx('w-full py-3 rounded-xl font-bold', applied ? 'bg-accent-green text-pitch-900' : 'btn-primary')}>
              {applied ? '✅ Diterapkan!' : `✅ Terapkan (${indSlots.length} slot individual)`}
            </button>
          )}
        </div>
      )}

      {/* PROGRESS TAB */}
      {activeTab === 'PROGRESS' && (
        <div className="space-y-3">
          <div className="label mb-1">Progress XP Pemain</div>
          {[...game.players]
            .sort((a, b) => calculateOverall(b) - calculateOverall(a))
            .map(p => (
              <PlayerXPCard key={p.id} player={p} />
            ))}
        </div>
      )}
    </div>
  )
}

function PlayerXPCard({ player }: { player: Player }) {
  const [expanded, setExpanded] = useState(false)
  const mainSkills = ['scoring','defending','playmaking','winger','passing','physical','goalkeeping'] as const

  return (
    <div className="card cursor-pointer" onClick={() => setExpanded(e => !e)}>
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-lg bg-pitch-700 flex items-center justify-center text-xs font-bold shrink-0">
          {calculateOverall(player)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm truncate">{player.name}</div>
          <div className="text-xs text-pitch-500">{player.position} • {player.age}thn</div>
        </div>
        <div className={clsx('text-xs font-bold shrink-0',
          player.status.condition >= 75 ? 'text-accent-green' : player.status.condition >= 55 ? 'text-accent-yellow' : 'text-accent-red')}>
          {player.status.condition}%
        </div>
      </div>

      {expanded && (
        <div className="space-y-2 mt-2 pt-2 border-t border-pitch-700 animate-slide-up">
          {mainSkills.map(sk => {
            const val     = player.skills[sk]
            const xp      = player.skillXP[sk]
            const needed  = xpNeeded(val)
            const pct     = Math.min(100, Math.round((xp / needed) * 100))
            const color   = SKILL_COLORS[sk] ?? 'bg-pitch-500'

            return (
              <div key={sk}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-pitch-400 capitalize">{sk}</span>
                  <span className="font-bold">{val} <span className="text-pitch-500 font-normal">({pct}% → {val + 1})</span></span>
                </div>
                <div className="h-1.5 bg-pitch-700 rounded-full overflow-hidden">
                  <div className={clsx('h-full rounded-full transition-all', color)} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

const SKILL_COLORS: Record<string, string> = {
  scoring: 'bg-red-500', defending: 'bg-blue-500', playmaking: 'bg-purple-500',
  winger: 'bg-yellow-500', passing: 'bg-cyan-500', physical: 'bg-orange-500',
  goalkeeping: 'bg-emerald-500', stamina: 'bg-teal-500', leadership: 'bg-pink-500',
}

import { useState } from 'react'
import { useGameStore, selectGame } from '@/store'
import { FORMATIONS } from '@/constants'
import type { Formation, Mentality, PressingIntensity, Tempo, AttackFocus, Player } from '@/types'
import clsx from 'clsx'
import { calculateOverall } from '@/generators/playerGenerator'

const MENTALITY_OPTIONS: { key: Mentality; label: string; icon: string }[] = [
  { key: 'VERY_DEFENSIVE', label: 'Sangat Bertahan', icon: '🛡️🛡️' },
  { key: 'DEFENSIVE',      label: 'Bertahan',        icon: '🛡️' },
  { key: 'BALANCED',       label: 'Seimbang',        icon: '⚖️' },
  { key: 'ATTACKING',      label: 'Menyerang',       icon: '⚔️' },
  { key: 'VERY_ATTACKING', label: 'Sangat Menyerang',icon: '⚔️⚔️' },
]

const PRESSING_OPTIONS: { key: PressingIntensity; label: string; cost: string }[] = [
  { key: 'NONE',         label: 'Tidak Press',  cost: 'Stamina: Rendah' },
  { key: 'MEDIUM',       label: 'Sedang',       cost: 'Stamina: Normal' },
  { key: 'HIGH',         label: 'High Press',   cost: 'Stamina: Tinggi' },
  { key: 'GEGENPRESSING',label: 'Gegenpressing',cost: 'Stamina: Sangat Tinggi' },
]

const TEMPO_OPTIONS: { key: Tempo; label: string }[] = [
  { key: 'SLOW_BUILDUP', label: 'Slow Build-up' },
  { key: 'NORMAL',       label: 'Normal' },
  { key: 'DIRECT',       label: 'Direct Play' },
  { key: 'LONG_BALL',    label: 'Long Ball' },
]

const FOCUS_OPTIONS: { key: AttackFocus; label: string }[] = [
  { key: 'LEFT_WING',  label: '← Sayap Kiri' },
  { key: 'MIX_LEFT',   label: '↖ Mix Kiri' },
  { key: 'CENTER',     label: '↑ Tengah' },
  { key: 'MIX',        label: '↕ Mix' },
  { key: 'MIX_RIGHT',  label: '↗ Mix Kanan' },
  { key: 'RIGHT_WING', label: '→ Sayap Kanan' },
]

export default function TacticsPage() {
  const game      = useGameStore(selectGame)
  const setTactics= useGameStore(s => s.setTactics)
  const setLineup = useGameStore(s => s.setLineup)
  const [activeTab, setActiveTab] = useState<'formation' | 'instructions'>('formation')

  if (!game) return null

  const { lineup, players } = game
  const { tactics } = lineup

  function updateTactics(patch: Partial<typeof tactics>) {
    setTactics({ ...tactics, ...patch })
  }

  function updateInstructions(patch: Partial<typeof tactics.instructions>) {
    updateTactics({ instructions: { ...tactics.instructions, ...patch } })
  }

  function changeFormation(f: Formation) {
    const slots    = FORMATIONS[f].slots
    const newIds   = slots.map(slot => {
      return players.find(p => p.position === slot.position && !lineup.playerIds.includes(p.id))?.id
        ?? players.find(p => p.position === slot.position)?.id
        ?? ''
    }).filter(Boolean).slice(0, 11)

    setLineup({ ...lineup, formation: f, playerIds: newIds, tactics: { ...tactics, formation: f } })
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-black mb-4">⚙️ Taktik</h1>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-pitch-700 mb-4">
        {(['formation','instructions'] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={clsx('tab', activeTab === t ? 'tab-active' : 'tab-inactive')}>
            {t === 'formation' ? '🗺️ Formasi' : '📋 Instruksi'}
          </button>
        ))}
      </div>

      {/* FORMATION TAB */}
      {activeTab === 'formation' && (
        <div className="space-y-4">
          {/* Formation picker */}
          <div className="grid grid-cols-1 gap-2">
            {(Object.keys(FORMATIONS) as Formation[]).map(f => (
              <button key={f} onClick={() => changeFormation(f)}
                className={clsx('card text-left flex items-center justify-between transition-all',
                  tactics.formation === f ? 'border-accent-green' : 'hover:border-pitch-400')}>
                <div>
                  <span className="font-bold">{f}</span>
                  <span className="text-pitch-400 text-sm ml-3">{FORMATIONS[f].label}</span>
                </div>
                {tactics.formation === f && <span className="text-accent-green text-sm">✓ Aktif</span>}
              </button>
            ))}
          </div>

          {/* Visual pitch */}
          <div className="card">
            <div className="label mb-3">Lineup Saat Ini</div>
            <PitchView
              formation={tactics.formation}
              playerIds={lineup.playerIds}
              players={players}
            />
          </div>

          {/* Familiarity */}
          <div className="card">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-pitch-400">Kefamiliaran Taktik</span>
              <span className="font-bold">{tactics.tacticFamiliarity}%</span>
            </div>
            <div className="h-2 bg-pitch-700 rounded-full overflow-hidden">
              <div className="h-full bg-accent-green transition-all rounded-full"
                style={{ width: `${tactics.tacticFamiliarity}%` }} />
            </div>
            <p className="text-xs text-pitch-500 mt-2">
              Semakin tinggi, tim bermain lebih efektif dengan formasi ini.
            </p>
          </div>
        </div>
      )}

      {/* INSTRUCTIONS TAB */}
      {activeTab === 'instructions' && (
        <div className="space-y-5">
          {/* Mentality */}
          <div>
            <div className="label mb-2">Mentality</div>
            <div className="grid grid-cols-1 gap-1.5">
              {MENTALITY_OPTIONS.map(opt => (
                <button key={opt.key} onClick={() => updateInstructions({ mentality: opt.key })}
                  className={clsx('card py-2 text-left flex items-center justify-between transition-all',
                    tactics.instructions.mentality === opt.key ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  <span className="text-sm">{opt.icon} {opt.label}</span>
                  {tactics.instructions.mentality === opt.key && <span className="text-accent-green text-xs">✓</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Pressing */}
          <div>
            <div className="label mb-2">Pressing</div>
            <div className="grid grid-cols-1 gap-1.5">
              {PRESSING_OPTIONS.map(opt => (
                <button key={opt.key} onClick={() => updateInstructions({ pressing: opt.key })}
                  className={clsx('card py-2 text-left flex items-center justify-between transition-all',
                    tactics.instructions.pressing === opt.key ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  <span className="text-sm font-medium">{opt.label}</span>
                  <div className="text-right">
                    <span className="text-xs text-pitch-400">{opt.cost}</span>
                    {tactics.instructions.pressing === opt.key && <span className="text-accent-green text-xs ml-2">✓</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Tempo */}
          <div>
            <div className="label mb-2">Tempo</div>
            <div className="grid grid-cols-2 gap-2">
              {TEMPO_OPTIONS.map(opt => (
                <button key={opt.key} onClick={() => updateInstructions({ tempo: opt.key })}
                  className={clsx('card py-2 text-sm text-center transition-all',
                    tactics.instructions.tempo === opt.key ? 'border-accent-green text-accent-green' : 'hover:border-pitch-400')}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Attack Focus */}
          <div>
            <div className="label mb-2">Fokus Serangan</div>
            <div className="grid grid-cols-3 gap-2">
              {FOCUS_OPTIONS.map(opt => (
                <button key={opt.key} onClick={() => updateInstructions({ attackFocus: opt.key })}
                  className={clsx('card py-2 text-xs text-center transition-all',
                    tactics.instructions.attackFocus === opt.key ? 'border-accent-green text-accent-green' : 'hover:border-pitch-400')}>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── PITCH VISUAL ─────────────────────────────────────────────────────────────

function PitchView({ formation, playerIds, players }: {
  formation: Formation
  playerIds: string[]
  players: Player[]
}) {
  const slots = FORMATIONS[formation].slots

  return (
    <div className="relative w-full" style={{ paddingBottom: '140%' }}>
      <svg viewBox="0 0 300 420" className="absolute inset-0 w-full h-full rounded-xl"
        style={{ background: 'linear-gradient(180deg, #163b16 0%, #1a4a1a 100%)' }}>
        {/* Field lines */}
        <rect x="15" y="15" width="270" height="390" fill="none" stroke="#2d6b2d" strokeWidth="1.5" rx="3"/>
        <line x1="15" y1="210" x2="285" y2="210" stroke="#2d6b2d" strokeWidth="1"/>
        <circle cx="150" cy="210" r="35" fill="none" stroke="#2d6b2d" strokeWidth="1"/>
        <rect x="95" y="15" width="110" height="40" fill="none" stroke="#2d6b2d" strokeWidth="1"/>
        <rect x="95" y="365" width="110" height="40" fill="none" stroke="#2d6b2d" strokeWidth="1"/>

        {/* Players */}
        {slots.map((slot, i) => {
          const pid    = playerIds[i]
          const player = players.find(p => p.id === pid)
          const ov     = player ? calculateOverall(player) : 0
          const cx     = (slot.x / 100) * 270 + 15
          const cy     = (slot.y / 100) * 390 + 15
          const color  = ov >= 14 ? '#22c55e' : ov >= 11 ? '#eab308' : ov >= 8 ? '#f97316' : '#6b7280'

          return (
            <g key={i}>
              <circle cx={cx} cy={cy} r="14" fill={color} opacity="0.9"/>
              <circle cx={cx} cy={cy} r="14" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5"/>
              <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle"
                fill="white" fontSize="7" fontWeight="bold">
                {slot.position}
              </text>
              {player && (
                <text x={cx} y={cy + 22} textAnchor="middle" fill="#d1fae5" fontSize="6">
                  {player.name.split(' ')[0]}
                </text>
              )}
              {!player && (
                <text x={cx} y={cy + 22} textAnchor="middle" fill="#6b7280" fontSize="6">
                  Kosong
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}


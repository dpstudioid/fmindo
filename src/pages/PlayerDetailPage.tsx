import { useParams, useNavigate } from 'react-router-dom'
import { useGameStore, selectGame } from '@/store'
import { calculateOverall, getSkillLabel } from '@/generators/playerGenerator'
import { xpNeeded } from '@/engine/playerEngine'
import { formatNumber } from '@/utils/mathUtils'
import { ArrowLeft } from 'lucide-react'
import clsx from 'clsx'

const SKILL_META: Record<string, { label: string; color: string; positions: string[] }> = {
  goalkeeping: { label: 'Goalkeeping', color: 'bg-emerald-500', positions: ['GK'] },
  defending:   { label: 'Defending',   color: 'bg-blue-500',    positions: ['CB','RB','LB','CDM','RWB','LWB'] },
  playmaking:  { label: 'Playmaking',  color: 'bg-purple-500',  positions: ['CM','CAM','CDM'] },
  scoring:     { label: 'Scoring',     color: 'bg-red-500',     positions: ['ST','CF','RW','LW','CAM'] },
  winger:      { label: 'Winger',      color: 'bg-yellow-500',  positions: ['RW','LW','RM','LM','RWB','LWB'] },
  passing:     { label: 'Passing',     color: 'bg-cyan-500',    positions: ['CM','CAM','CB'] },
  physical:    { label: 'Physical',    color: 'bg-orange-500',  positions: ['CB','ST','CDM'] },
  leadership:  { label: 'Leadership',  color: 'bg-pink-500',    positions: [] },
  experience:  { label: 'Experience',  color: 'bg-indigo-500',  positions: [] },
  stamina:     { label: 'Stamina',     color: 'bg-teal-500',    positions: [] },
}

export default function PlayerDetailPage() {
  const { id }   = useParams<{ id: string }>()
  const navigate = useNavigate()
  const game     = useGameStore(selectGame)

  if (!game) return null

  const player = game.players.find(p => p.id === id)
  if (!player) {
    return (
      <div className="p-4 text-center py-20">
        <p className="text-pitch-400 mb-4">Pemain tidak ditemukan.</p>
        <button onClick={() => navigate(-1)} className="btn-secondary">← Kembali</button>
      </div>
    )
  }

  const overall    = calculateOverall(player)
  const inLineup   = game.lineup.playerIds.includes(player.id)
  const totalCareer= player.careerStats

  function toggleLineup() {
    const current = game.lineup.playerIds
    const newIds  = inLineup
      ? current.filter(i => i !== player.id)
      : current.length < 11
        ? [...current, player.id]
        : current
    useGameStore.setState(s => ({
      game: s.game ? { ...s.game, lineup: { ...s.game.lineup, playerIds: newIds } } : null,
    }))
  }

  return (
    <div className="p-4 max-w-2xl mx-auto pb-6">
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-pitch-400 hover:text-white mb-4 transition-colors">
        <ArrowLeft size={16} /> Kembali
      </button>

      {/* Header */}
      <div className="card mb-4">
        <div className="flex items-start gap-4">
          <div className={clsx('w-16 h-16 rounded-xl flex flex-col items-center justify-center text-lg font-black shrink-0',
            overall >= 14 ? 'bg-accent-green text-pitch-900' :
            overall >= 11 ? 'bg-accent-yellow text-pitch-900' :
            overall >= 8  ? 'bg-orange-600 text-white' : 'bg-pitch-600 text-white')}>
            <span className="text-2xl">{overall}</span>
            <span className="text-xs opacity-75">{player.position}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-black truncate">{player.name}</h1>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-pitch-400 mt-1">
              <span>{player.position} • {player.age} tahun</span>
              <span>📍 {player.birthCity}</span>
              <span>🔬 {player.developmentType.replace(/_/g, ' ')}</span>
            </div>

            {/* Condition & form row */}
            <div className="flex gap-4 mt-2 text-sm">
              <div className={clsx('font-bold',
                player.status.condition >= 75 ? 'text-accent-green' :
                player.status.condition >= 55 ? 'text-accent-yellow' : 'text-accent-red')}>
                💪 {player.status.condition}%
              </div>
              <div className="text-pitch-300">Form {player.status.form}/10</div>
              <div className="text-pitch-300">Moral {player.status.moral}/10</div>
            </div>

            {/* Injury */}
            {player.status.injurySeverity !== 'NONE' && (
              <div className="mt-2 text-xs text-orange-400 font-semibold">
                ⚠️ Cedera {player.status.injuryType.replace(/_/g,' ')} •
                Absen {player.status.injuryWeeksLeft} pekan
              </div>
            )}
          </div>
        </div>

        {/* Lineup toggle */}
        <button onClick={toggleLineup}
          className={clsx('w-full mt-4 py-2 rounded-xl font-bold text-sm transition-all',
            inLineup ? 'bg-red-900 border border-red-700 text-red-200 hover:bg-red-800' : 'btn-primary')}>
          {inLineup ? '↩ Keluarkan dari Lineup' : '▶ Masukkan ke Lineup'}
        </button>
      </div>

      {/* Skills */}
      <div className="card mb-4">
        <div className="label mb-4">Skill Detail</div>
        <div className="space-y-3">
          {Object.entries(SKILL_META).map(([key, meta]) => {
            const val      = (player.skills as Record<string, number>)[key] as number
            const xp       = (player.skillXP as Record<string, number>)[key] as number
            const needed   = xpNeeded(val)
            const xpPct    = Math.min(100, Math.round((xp / needed) * 100))
            const isPrimary= meta.positions.includes(player.position)

            return (
              <div key={key}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className={clsx('text-xs font-semibold', isPrimary ? 'text-white' : 'text-pitch-400')}>
                      {meta.label}
                    </span>
                    {isPrimary && <span className="text-[10px] badge bg-accent-green/20 text-accent-green">Utama</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-pitch-500">{getSkillLabel(val)}</span>
                    <span className={clsx('font-black text-base', isPrimary ? 'text-white' : 'text-pitch-400')}>
                      {val}
                    </span>
                  </div>
                </div>
                {/* Skill bar */}
                <div className="h-2 bg-pitch-700 rounded-full overflow-hidden mb-1">
                  <div className={clsx('h-full rounded-full', meta.color)}
                    style={{ width: `${(val / 20) * 100}%` }} />
                </div>
                {/* XP progress */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1 bg-pitch-800 rounded-full overflow-hidden">
                    <div className="h-full bg-pitch-500 rounded-full"
                      style={{ width: `${xpPct}%` }} />
                  </div>
                  <span className="text-[10px] text-pitch-600 shrink-0">{xpPct}% → Lv {val + 1}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Contract */}
      <div className="card mb-4">
        <div className="label mb-3">Kontrak</div>
        <div className="space-y-0">
          {[
            ['Gaji/Pekan', formatNumber(player.contract.weeklySalary)],
            ['Sisa Kontrak', `${player.contract.contractYears} tahun`],
            ['Nilai Pasar', formatNumber(player.marketValue)],
            ['Dibeli Dengan', player.transferFeeWhenJoined > 0 ? formatNumber(player.transferFeeWhenJoined) : 'Akademi / Gratis'],
            ['Profit Saat Ini', (() => {
              const p = player.marketValue - player.transferFeeWhenJoined
              return `${p >= 0 ? '+' : ''}${formatNumber(p)}`
            })()],
          ].map(([k, v]) => (
            <div key={k} className="stat-row text-sm">
              <span className="text-pitch-400">{k}</span>
              <span className="font-semibold">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Career stats */}
      <div className="card mb-4">
        <div className="label mb-3">Statistik Karier di Klub Ini</div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            ['⚽', 'Gol', totalCareer.totalGoals],
            ['🎯', 'Assist', totalCareer.totalAssists],
            ['🏟️', 'Laga', totalCareer.totalApps],
            ['⭐', 'Avg Rating', totalCareer.avgRating.toFixed(1)],
            ['🟨', 'Kartu Kuning', totalCareer.totalYellow],
            ['🟥', 'Kartu Merah', totalCareer.totalRed],
          ].map(([icon, label, val]) => (
            <div key={label} className="bg-pitch-700 rounded-xl p-3">
              <div className="text-xl mb-1">{icon}</div>
              <div className="font-black text-lg">{val}</div>
              <div className="text-xs text-pitch-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Secondary positions */}
      {player.secondaryPositions.length > 0 && (
        <div className="card">
          <div className="label mb-2">Posisi Lain</div>
          <div className="flex gap-2 flex-wrap">
            {player.secondaryPositions.map(pos => (
              <span key={pos} className="badge bg-pitch-700 text-pitch-300">{pos}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

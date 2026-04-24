import { useState, useMemo } from 'react'
import { useGameStore, selectGame } from '@/store'
import { generateStaffMarket, validateHire } from '@/engine/staffEngine'
import { formatNumber } from '@/utils/mathUtils'
import type { Staff, StaffRole } from '@/types'
import clsx from 'clsx'

const ROLE_INFO: Record<StaffRole, { icon: string; label: string; desc: string }> = {
  ASSISTANT_MANAGER: { icon: '🧑‍💼', label: 'Asisten Manajer',   desc: 'Saran taktik & motivasi tim' },
  FITNESS_COACH:     { icon: '🏃',   label: 'Pelatih Fisik',     desc: 'Recovery, kondisi, cedera' },
  GK_COACH:         { icon: '🧤',   label: 'Pelatih Kiper',     desc: 'XP kiper, performa GK' },
  YOUTH_COACH:      { icon: '🎓',   label: 'Pelatih Muda',      desc: 'XP U-21, deteksi potensi' },
  ATTACKING_COACH:  { icon: '⚔️',   label: 'Pelatih Serangan',  desc: 'XP Scoring/Winger, konversi' },
  DEFENSIVE_COACH:  { icon: '🛡️',   label: 'Pelatih Bertahan',  desc: 'XP Defending, defense rating' },
  MEDICAL_STAFF:    { icon: '🏥',   label: 'Tim Medis',         desc: 'Durasi cedera, rehabilitasi' },
  SCOUT:            { icon: '🔭',   label: 'Scout',             desc: 'Temukan pemain berbakat' },
}

const SKILL_LABELS: Record<string, string> = {
  tacticalKnowledge: 'Taktik', manManagement: 'Man Mgmt', motivating: 'Motivasi',
  analyzing: 'Analisis', experience: 'Pengalaman',
  fitnessScience: 'Ilmu Fisik', injuryPrevention: 'Prev. Cedera', rehabilitation: 'Rehab',
  nutrition: 'Nutrisi', loadManagement: 'Load Mgmt',
  gkTechnique: 'Teknik GK', shotStopping: 'Shot Stop', distribution: 'Distribusi',
  sweeperKeeping: 'Sweeper', mentalCoaching: 'Mental',
  youthDevelopment: 'Dev. Muda', talentSpotting: 'Talent Spot', patience: 'Kesabaran',
  technicalCoaching: 'Teknis', psychology: 'Psikologi',
  finishing: 'Finishing', movement: 'Pergerakan', crossingDelivery: 'Crossing',
  pressingMechanics: 'Pressing', creativePlay: 'Kreativitas',
  defensiveShape: 'Def. Shape', marking: 'Marking', aerialDefending: 'Aerial',
  counterPressing: 'Counter Press', communication: 'Komunikasi',
  sportsMedicine: 'Sport Med', surgery: 'Bedah', physiotherapy: 'Fisio',
  mentalHealth: 'Mental Health',
  scoutingNetwork: 'Jaringan', talentRecognition: 'Talent Recog', regionalExpertise: 'Regional',
  reportQuality: 'Lap. Kualitas', speed: 'Kecepatan',
}

export default function StaffPage() {
  const game = useGameStore(selectGame)
  const [tab, setTab] = useState<'MY_STAFF' | 'MARKET'>('MY_STAFF')
  const [selected, setSelected] = useState<Staff | null>(null)
  const [hireMsg, setHireMsg] = useState<{ text: string; ok: boolean } | null>(null)

  const market = useMemo(() =>
    game ? generateStaffMarket(game.division, 15) : [],
    [game?.season, game?.division]
  )

  if (!game) return null

  const maxStaff = game.division === 1 ? 8 : game.division === 2 ? 5 : 3
  const totalWage = game.staff.reduce((s, st) => s + st.weeklySalary, 0)

  function hireStaff(staff: Staff) {
    if (!game) return
    const result = validateHire(staff, game.staff, game.club.finances.balance, game.division)
    setHireMsg({ text: result.message, ok: result.success })

    if (result.success) {
      useGameStore.setState(s => ({
        game: s.game ? {
          ...s.game,
          staff: [...s.game.staff, { ...staff, isAvailable: false }],
          club: {
            ...s.game.club,
            finances: {
              ...s.game.club.finances,
              balance: s.game.club.finances.balance - staff.hireFee,
              seasonExpenditure: s.game.club.finances.seasonExpenditure + staff.hireFee,
            },
          },
        } : null,
      }))
      setSelected(null)
    }
  }

  function fireStaff(staffId: string) {
    if (!confirm('Yakin ingin memecat staff ini? Kena pesangon 4× gaji.')) return
    useGameStore.setState(s => {
      if (!s.game) return s
      const st = s.game.staff.find(x => x.id === staffId)
      const severance = st ? st.weeklySalary * 4 : 0
      return {
        game: {
          ...s.game,
          staff: s.game.staff.filter(x => x.id !== staffId),
          club: {
            ...s.game.club,
            finances: {
              ...s.game.club.finances,
              balance: s.game.club.finances.balance - severance,
            },
          },
        },
      }
    })
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-black">🧑‍💼 Staff</h1>
        <div className="text-xs text-pitch-400">
          {game.staff.length}/{maxStaff} • {formatNumber(totalWage)}/mg
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-pitch-700 mb-4">
        {(['MY_STAFF','MARKET'] as const).map(t => (
          <button key={t} onClick={() => { setTab(t); setSelected(null); setHireMsg(null) }}
            className={clsx('tab', tab === t ? 'tab-active' : 'tab-inactive')}>
            {t === 'MY_STAFF' ? `👥 Staff Saya (${game.staff.length})` : '🛒 Staff Market'}
          </button>
        ))}
      </div>

      {/* MY STAFF */}
      {tab === 'MY_STAFF' && (
        <div className="space-y-2">
          {game.staff.length === 0 && (
            <div className="card text-center py-8">
              <div className="text-3xl mb-2">👤</div>
              <p className="text-pitch-400">Belum ada staff. Hire dari Staff Market.</p>
            </div>
          )}
          {game.staff.map(st => {
            const info = ROLE_INFO[st.role]
            const isSelected = selected?.id === st.id
            return (
              <div key={st.id}>
                <div onClick={() => setSelected(isSelected ? null : st)}
                  className={clsx('card cursor-pointer flex items-center gap-3 transition-all',
                    isSelected ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  <div className="w-10 h-10 rounded-lg bg-pitch-700 flex items-center justify-center text-xl shrink-0">
                    {info.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm">{st.name}</div>
                    <div className="text-xs text-pitch-400">{info.label}</div>
                    <div className="flex gap-1 mt-1">
                      {Array.from({ length: 4 }, (_, i) => (
                        <div key={i} className={clsx('w-3 h-1 rounded-full', i < st.level ? 'bg-accent-yellow' : 'bg-pitch-700')} />
                      ))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-accent-yellow font-bold text-sm">{formatNumber(st.weeklySalary)}/mg</div>
                    <div className="text-pitch-500 text-xs">{st.contractYears}th</div>
                  </div>
                </div>
                {isSelected && (
                  <div className="bg-pitch-800 border border-pitch-600 border-t-0 rounded-b-xl p-4 animate-slide-up">
                    <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                      {Object.entries(st.skills as Record<string, number>).slice(0, 6).map(([k, v]) => (
                        <div key={k}>
                          <div className="flex justify-between mb-0.5">
                            <span className="text-pitch-400">{SKILL_LABELS[k] ?? k}</span>
                            <span className="font-bold">{v}</span>
                          </div>
                          <div className="h-1 bg-pitch-700 rounded-full overflow-hidden">
                            <div className="h-full bg-accent-green rounded-full" style={{ width: `${(v / 20) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    {st.specialization && (
                      <div className="text-xs text-pitch-400 mb-3">
                        📍 Spesialisasi: <span className="text-white font-semibold">{st.specialization}</span>
                      </div>
                    )}
                    <button onClick={() => fireStaff(st.id)} className="btn-danger text-xs py-1.5 w-full">
                      🔴 Pecat (Pesangon: {formatNumber(st.weeklySalary * 4)})
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* MARKET */}
      {tab === 'MARKET' && (
        <div className="space-y-3">
          <div className="card border-pitch-600 text-sm text-pitch-400 text-center py-2">
            Budget: <span className="text-accent-yellow font-bold">{formatNumber(game.club.finances.balance)}</span> •
            Slot: <span className="text-white font-bold">{maxStaff - game.staff.length} tersisa</span>
          </div>

          {hireMsg && (
            <div className={clsx('card text-sm text-center py-2 border', hireMsg.ok ? 'border-accent-green text-accent-green' : 'border-red-600 text-red-400')}>
              {hireMsg.text}
            </div>
          )}

          {market.map(st => {
            const info = ROLE_INFO[st.role]
            const isSelected = selected?.id === st.id
            const canAfford = game.club.finances.balance >= st.hireFee

            return (
              <div key={st.id}>
                <div onClick={() => { setSelected(isSelected ? null : st); setHireMsg(null) }}
                  className={clsx('card cursor-pointer flex items-center gap-3 transition-all',
                    isSelected ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  <div className="w-10 h-10 rounded-lg bg-pitch-700 flex items-center justify-center text-xl shrink-0">
                    {info.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm">{st.name}</div>
                    <div className="text-xs text-pitch-400">{info.label}</div>
                    <div className="flex gap-1 mt-1">
                      {Array.from({ length: 4 }, (_, i) => (
                        <div key={i} className={clsx('w-3 h-1 rounded-full', i < st.level ? 'bg-accent-yellow' : 'bg-pitch-700')} />
                      ))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={clsx('font-bold text-sm', canAfford ? 'text-accent-yellow' : 'text-red-400')}>
                      {formatNumber(st.hireFee)}
                    </div>
                    <div className="text-pitch-500 text-xs">{formatNumber(st.weeklySalary)}/mg</div>
                  </div>
                </div>

                {isSelected && (
                  <div className="bg-pitch-800 border border-pitch-600 border-t-0 rounded-b-xl p-4 animate-slide-up">
                    <p className="text-xs text-pitch-400 mb-3">{info.desc}</p>
                    <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                      {Object.entries(st.skills as Record<string, number>).slice(0, 6).map(([k, v]) => (
                        <div key={k}>
                          <div className="flex justify-between mb-0.5">
                            <span className="text-pitch-400">{SKILL_LABELS[k] ?? k}</span>
                            <span className="font-bold">{v}</span>
                          </div>
                          <div className="h-1 bg-pitch-700 rounded-full overflow-hidden">
                            <div className="h-full bg-accent-green rounded-full" style={{ width: `${(v / 20) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    {st.specialization && (
                      <div className="text-xs text-pitch-400 mb-3">
                        📍 Spesialisasi: <span className="text-white">{st.specialization}</span>
                      </div>
                    )}
                    <div className="text-xs text-pitch-500 mb-3">
                      Hire fee: {formatNumber(st.hireFee)} • Kontrak: {st.contractYears}thn • Gaji: {formatNumber(st.weeklySalary)}/mg
                    </div>
                    <button onClick={() => hireStaff(st)}
                      disabled={!canAfford}
                      className={clsx('btn-primary w-full text-sm py-2', !canAfford ? 'opacity-50 cursor-not-allowed' : '')}>
                      {canAfford ? `✅ Hire ${st.name}` : '❌ Budget tidak cukup'}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

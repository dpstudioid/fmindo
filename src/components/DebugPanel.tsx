import { useState, useEffect } from 'react'
import { useGameStore, selectGame } from '@/store'
import { calculateMarketValue } from '@/generators/playerGenerator'
import { clamp } from '@/utils/mathUtils'
import clsx from 'clsx'

// ─── DEBUG PANEL COMPONENT ────────────────────────────────────────────────────

export default function DebugPanel() {
  const game   = useGameStore(selectGame)
  const update = useGameStore(s => s.updateGame)
  const [open, setOpen] = useState(false)
  const [tab,  setTab]  = useState<'budget' | 'players' | 'league' | 'events'>('budget')
  const [budgetAdd, setBudgetAdd] = useState('50000')
  const [selectedPlayer, setSelectedPlayer] = useState('')
  const [skillTarget, setSkillTarget] = useState<string>('scoring')
  const [skillVal, setSkillVal] = useState('15')
  const [log, setLog] = useState<string[]>([])

  // Keyboard shortcut
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault()
        setOpen(v => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // URL param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('debug') === 'true') setOpen(true)
  }, [])

  function addLog(msg: string) {
    setLog(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 19)])
  }

  if (!game || !open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-50 text-xs bg-red-900/80 text-red-200 px-2 py-1 rounded opacity-30 hover:opacity-100 transition-opacity"
        title="Ctrl+Shift+D"
      >
        🐛 DEBUG
      </button>
    )
  }

  function applyBudget() {
    const val = parseInt(budgetAdd)
    if (isNaN(val)) return
    update(s => ({
      ...s,
      club: {
        ...s.club,
        finances: { ...s.club.finances, balance: s.club.finances.balance + val },
      },
    }))
    addLog(`Budget +${val.toLocaleString()} ditambahkan`)
  }

  function setBudgetDirect() {
    const val = parseInt(budgetAdd)
    if (isNaN(val)) return
    update(s => ({
      ...s,
      club: {
        ...s.club,
        finances: { ...s.club.finances, balance: val },
      },
    }))
    addLog(`Budget diset ke ${val.toLocaleString()}`)
  }

  function applySkill() {
    const val = clamp(parseInt(skillVal), 1, 20)
    if (isNaN(val) || !selectedPlayer) return
    update(s => ({
      ...s,
      players: s.players.map(p => {
        if (p.id !== selectedPlayer) return p
        const updated = { ...p, skills: { ...p.skills, [skillTarget]: val } }
        return { ...updated, marketValue: calculateMarketValue(updated) }
      }),
    }))
    const name = game.players.find(p => p.id === selectedPlayer)?.name ?? '?'
    addLog(`${name}.${skillTarget} = ${val}`)
  }

  function healAllPlayers() {
    update(s => ({
      ...s,
      players: s.players.map(p => ({
        ...p,
        status: {
          ...p.status,
          condition: 100,
          injuryType: 'NONE' as const,
          injurySeverity: 'NONE' as const,
          injuryWeeksLeft: 0,
        },
      })),
    }))
    addLog('Semua pemain disembuhkan & kondisi 100%')
  }

  function maxAllMoral() {
    update(s => ({
      ...s,
      players: s.players.map(p => ({
        ...p,
        status: { ...p.status, moral: 10, form: 10 },
      })),
      club: { ...s.club, fanLoyalty: 10, fanMood: 10 },
    }))
    addLog('Moral, form, chemistry & fan mood dimaksimalkan')
  }

  function forcePromotion() {
    update(s => {
      const newDiv = Math.max(1, s.division - 1) as 1 | 2 | 3
      addLog(`Force promosi: Divisi ${s.division} → ${newDiv}`)
      return {
        ...s,
        division: newDiv,
        manager: {
          ...s.manager,
          highestDivision: Math.min(s.manager.highestDivision, newDiv),
        },
      }
    })
  }

  function forceDegradation() {
    update(s => {
      const newDiv = Math.min(3, s.division + 1) as 1 | 2 | 3
      addLog(`Force degradasi: Divisi ${s.division} → ${newDiv}`)
      return { ...s, division: newDiv }
    })
  }

  function addPrizeMoneyMassive() {
    update(s => ({
      ...s,
      club: {
        ...s.club,
        finances: { ...s.club.finances, balance: s.club.finances.balance + 500_000 },
      },
    }))
    addLog('Jackpot 500.000 ditambahkan')
  }

  function unlockAllAchievements() {
    update(s => ({
      ...s,
      achievements: s.achievements.map(a => ({
        ...a,
        isUnlocked: true,
        unlockedSeason: s.season,
        unlockedWeek: s.week,
      })),
    }))
    addLog('Semua achievement di-unlock!')
  }

  function setLeaguePosition(pos: number) {
    update(s => {
      const table = s.league.table.map(r => {
        if (r.clubId === s.club.id) {
          return { ...r, points: (s.league.table.length - pos + 1) * 3 + 10, position: pos }
        }
        return r
      })
      addLog(`Posisi liga diset ke ${pos}`)
      return { ...s, league: { ...s.league, table } }
    })
  }

  function skipToSeasonEnd() {
    update(s => ({ ...s, week: 34 }))
    addLog('Skip ke pekan 34 (akhir musim)')
  }

  const SKILL_OPTIONS = [
    'goalkeeping', 'defending', 'playmaking', 'scoring',
    'winger', 'passing', 'physical', 'leadership', 'stamina',
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-pitch-900 border border-red-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-red-800">
          <div className="flex items-center gap-2">
            <span className="text-red-400 text-lg">🐛</span>
            <div>
              <h2 className="font-black text-red-300">Debug Mode</h2>
              <p className="text-xs text-red-700">⚠️ Achievement tidak terhitung saat debug aktif</p>
            </div>
          </div>
          <button onClick={() => setOpen(false)} className="text-pitch-400 hover:text-white text-lg">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-pitch-700">
          {(['budget', 'players', 'league', 'events'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={clsx('flex-1 py-2 text-xs font-bold transition-colors capitalize', {
                'text-accent-green border-b-2 border-accent-green': tab === t,
                'text-pitch-400 hover:text-white': tab !== t,
              })}>
              {t === 'budget' ? '💰 Budget' : t === 'players' ? '👤 Pemain' : t === 'league' ? '🏆 Liga' : '⚡ Event'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">

          {tab === 'budget' && (
            <>
              <div className="text-xs text-pitch-400 mb-1">
                Saldo saat ini: <span className="text-accent-yellow font-bold">{game.club.finances.balance.toLocaleString()}</span>
              </div>
              <input
                type="number"
                value={budgetAdd}
                onChange={e => setBudgetAdd(e.target.value)}
                className="input w-full text-sm"
                placeholder="Jumlah..."
              />
              <div className="grid grid-cols-2 gap-2">
                <button onClick={applyBudget} className="btn-primary text-sm">+ Tambah Budget</button>
                <button onClick={setBudgetDirect} className="btn-secondary text-sm">= Set Budget</button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[10000, 50000, 200000].map(v => (
                  <button key={v} onClick={() => { setBudgetAdd(String(v)); }}
                    className="bg-pitch-700 hover:bg-pitch-600 text-xs py-1.5 rounded-lg text-pitch-300">
                    {(v/1000).toFixed(0)}K
                  </button>
                ))}
              </div>
              <button onClick={addPrizeMoneyMassive} className="w-full bg-yellow-800 hover:bg-yellow-700 text-yellow-200 text-sm py-2 rounded-lg font-bold">
                💎 Jackpot +500.000
              </button>
            </>
          )}

          {tab === 'players' && (
            <>
              <select
                value={selectedPlayer}
                onChange={e => setSelectedPlayer(e.target.value)}
                className="input w-full text-sm"
              >
                <option value="">-- Pilih Pemain --</option>
                {game.players.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.position})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <select value={skillTarget} onChange={e => setSkillTarget(e.target.value)}
                  className="input text-sm">
                  {SKILL_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  type="number" min={1} max={20}
                  value={skillVal}
                  onChange={e => setSkillVal(e.target.value)}
                  className="input text-sm"
                  placeholder="Nilai (1-20)"
                />
              </div>
              <button onClick={applySkill} disabled={!selectedPlayer}
                className="btn-primary w-full text-sm disabled:opacity-50">
                Set Skill
              </button>

              <div className="grid grid-cols-2 gap-2 mt-2">
                <button onClick={healAllPlayers}
                  className="bg-green-800 hover:bg-green-700 text-green-200 text-sm py-2 rounded-lg font-bold">
                  💊 Sembuhkan Semua
                </button>
                <button onClick={maxAllMoral}
                  className="bg-blue-800 hover:bg-blue-700 text-blue-200 text-sm py-2 rounded-lg font-bold">
                  🔥 Max Moral & Form
                </button>
              </div>
            </>
          )}

          {tab === 'league' && (
            <>
              <div className="text-xs text-pitch-400 mb-1">
                Posisi saat ini: <span className="text-accent-green font-bold">
                  {game.league.table.find(r => r.clubId === game.club.id)?.position ?? '?'}
                </span> dari {game.league.table.length}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5, 6].map(pos => (
                  <button key={pos} onClick={() => setLeaguePosition(pos)}
                    className="bg-pitch-700 hover:bg-pitch-600 text-sm py-2 rounded-lg text-pitch-200">
                    Posisi {pos}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <button onClick={forcePromotion}
                  className="bg-green-800 hover:bg-green-700 text-green-200 text-sm py-2 rounded-lg font-bold">
                  ⬆️ Force Promosi
                </button>
                <button onClick={forceDegradation}
                  className="bg-red-900 hover:bg-red-800 text-red-200 text-sm py-2 rounded-lg font-bold">
                  ⬇️ Force Degradasi
                </button>
              </div>
              <button onClick={skipToSeasonEnd}
                className="w-full bg-purple-900 hover:bg-purple-800 text-purple-200 text-sm py-2 rounded-lg font-bold">
                ⏭️ Skip ke Akhir Musim
              </button>
              <div className="text-xs text-pitch-400">
                Pekan saat ini: {game.week} / 34
              </div>
            </>
          )}

          {tab === 'events' && (
            <>
              <button onClick={unlockAllAchievements}
                className="w-full bg-yellow-800 hover:bg-yellow-700 text-yellow-200 text-sm py-2 rounded-lg font-bold">
                🏅 Unlock Semua Achievement
              </button>
              <button onClick={() => {
                update(s => ({
                  ...s,
                  manager: { ...s.manager, reputation: 100, legacyScore: s.manager.legacyScore + 5000 },
                }))
                addLog('Reputasi manajer dimaksimalkan + 5000 legacy')
              }}
                className="w-full bg-pitch-700 hover:bg-pitch-600 text-sm py-2 rounded-lg font-bold">
                ⭐ Max Reputasi Manajer
              </button>
              <button onClick={() => {
                update(s => ({ ...s, club: { ...s.club, reputation: 100 } }))
                addLog('Reputasi klub dimaksimalkan')
              }}
                className="w-full bg-pitch-700 hover:bg-pitch-600 text-sm py-2 rounded-lg font-bold">
                🏟️ Max Reputasi Klub
              </button>
              <button onClick={() => {
                // Generate wonderkid trigger
                update(s => {
                  const inboxMsg = {
                    id: String(Math.random()),
                    season: s.season, week: s.week,
                    category: 'SCOUTING' as const,
                    priority: 'HIGH' as const,
                    title: '⭐ WONDERKID DITEMUKAN! (Debug)',
                    body: 'DEBUG: Talenta luar biasa telah ditemukan di Papua! Skill potensi 18+ terdeteksi.',
                    isRead: false, isUrgent: true,
                    choices: [], chosenAction: null, expiresWeek: null,
                  }
                  return { ...s, inbox: [inboxMsg, ...s.inbox] }
                })
                addLog('Wonderkid event di-trigger (debug)')
              }}
                className="w-full bg-pitch-700 hover:bg-pitch-600 text-sm py-2 rounded-lg font-bold">
                🌟 Trigger Wonderkid Event
              </button>
            </>
          )}

          {/* Log */}
          {log.length > 0 && (
            <div className="mt-3">
              <div className="label mb-1 text-red-400">Log Aksi:</div>
              <div className="bg-black rounded-lg p-2 max-h-32 overflow-y-auto font-mono text-xs text-green-400 space-y-0.5">
                {log.map((l, i) => <div key={i}>{l}</div>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

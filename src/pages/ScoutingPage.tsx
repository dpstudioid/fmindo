import { useState } from 'react'
import { useGameStore, selectGame } from '@/store'
import { generatePlayer, calculateOverall } from '@/generators/playerGenerator'
import { SCOUTING_REGION_CONFIG } from '@/constants'
import { formatNumber, weightedRandom, randInt } from '@/utils/mathUtils'
import { nanoid } from '@/utils/nanoid'
import type { ScoutingRegion, PlayerTier, ScoutReport } from '@/types'
import clsx from 'clsx'

const REGION_INFO: Record<ScoutingRegion, { label: string; flag: string; type: string }> = {
  sumatera:     { label: 'Sumatera',     flag: '🌴', type: 'Physical, Stamina — CB, ST' },
  jawa:         { label: 'Jawa',         flag: '☕', type: 'Playmaking, Passing — CM, CAM' },
  kalimantan:   { label: 'Kalimantan',   flag: '🌿', type: 'Winger, Stamina — LW, RW' },
  sulawesi:     { label: 'Sulawesi',     flag: '🌺', type: 'Winger, Scoring — ST, RW' },
  bali_ntt:     { label: 'Bali & NTT',   flag: '🏝️', type: 'Teknis, Dribbling — CAM, RW' },
  maluku_papua: { label: 'Maluku & Papua', flag: '🦅', type: 'Atletis, Physical — ST, CB' },
  jabodetabek:  { label: 'Jabodetabek', flag: '🏙️', type: 'Campuran semua posisi' },
}

const TIER_COLORS: Record<PlayerTier, string> = {
  ORDINARY:  'bg-pitch-600 text-pitch-200',
  PROMISING: 'bg-blue-800 text-blue-100',
  TALENTED:  'bg-amber-700 text-amber-100',
  WONDERKID: 'bg-purple-800 text-purple-100',
}

const TIER_ICONS: Record<PlayerTier, string> = {
  ORDINARY:  '🟤',
  PROMISING: '🔵',
  TALENTED:  '🟡',
  WONDERKID: '💎',
}

function generateScoutReport(region: ScoutingRegion, scoutLevel: number): ScoutReport {
  const config = SCOUTING_REGION_CONFIG[region]

  // Determine tier with scout bonus
  const tierWeights: Array<[PlayerTier, number]> = [
    ['ORDINARY',  0.60 - scoutLevel * 0.02],
    ['PROMISING', 0.25 + scoutLevel * 0.01],
    ['TALENTED',  0.12 + scoutLevel * 0.008],
    ['WONDERKID', 0.03 + scoutLevel * 0.002 + config.gemsChance * 0.5],
  ]

  const tier = weightedRandom(tierWeights)

  const ageMap: Record<PlayerTier, [number, number]> = {
    ORDINARY:  [20, 30],
    PROMISING: [18, 24],
    TALENTED:  [16, 22],
    WONDERKID: [15, 19],
  }
  const [minAge, maxAge] = ageMap[tier]

  const regionMap: Record<ScoutingRegion, string> = {
    sumatera: 'batak', jawa: 'jawa', kalimantan: 'melayu',
    sulawesi: 'bugis', bali_ntt: 'jawa', maluku_papua: 'maluku_papua', jabodetabek: 'betawi',
  }

  const player = generatePlayer({
    region:  regionMap[region] as never,
    age:     randInt(minAge, maxAge),
    devType: tier === 'WONDERKID' ? 'INSTANT_PRODIGY' : tier === 'TALENTED' ? 'EARLY_BLOOMER' : tier === 'PROMISING' ? 'LATE_BLOOMER' : 'LATE_BLOOMER',
  })

  // What skills are revealed based on scout quality
  const allSkills = ['goalkeeping','defending','playmaking','scoring','winger','passing','physical']
  const revealCount = Math.min(allSkills.length, 1 + scoutLevel * 1.5)
  const revealedSkills = allSkills.slice(0, Math.round(revealCount))

  const notes: Record<PlayerTier, string[]> = {
    ORDINARY:  [
      `Pemain biasa di ${REGION_INFO[region].label}. Tidak ada yang istimewa, tapi bisa mengisi kebutuhan squad.`,
      `Pemain ${player.age} tahun dengan kemampuan rata-rata. Cocok sebagai pelapis.`,
    ],
    PROMISING: [
      `${player.name} menunjukkan potensi yang menjanjikan. Dengan latihan yang tepat, bisa berkembang jauh.`,
      `Pemain muda ${player.age} tahun dari ${player.birthCity}. Ada bakat yang perlu diasah.`,
    ],
    TALENTED: [
      `⭐ Temuan menarik! ${player.name} memiliki kualitas di atas rata-rata untuk usianya. Perlu direkrut sebelum tim lain tahu.`,
      `Bakat potensial dari ${player.birthCity}. Jika dikembangkan dengan benar, bisa jadi pemain kunci.`,
    ],
    WONDERKID: [
      `💎 LUAR BIASA! ${player.name} adalah salah satu bakat terbaik yang pernah kami temukan di ${REGION_INFO[region].label}. Rekrut SEGERA!`,
      `Fenomena! Usia ${player.age} tahun tapi kemampuannya sudah melampaui banyak senior. Waktu sangat terbatas.`,
    ],
  }

  return {
    id:          nanoid(),
    missionId:   nanoid(),
    playerId:    player.id,
    tier,
    isRead:      false,
    revealedSkills,
    scoutNotes:  notes[tier][randInt(0, notes[tier].length - 1)],
    isRecruited: false,
    isWatched:   false,
  }
}

export default function ScoutingPage() {
  const game = useGameStore(selectGame)
  const [selectedRegion, setSelectedRegion] = useState<ScoutingRegion | null>(null)
  const [scoutPool, setScoutPool] = useState<Array<{ report: ScoutReport; player: ReturnType<typeof generatePlayer> }>>([])
  const [isScouting, setIsScouting] = useState(false)

  if (!game) return null

  const scouts    = game.staff.filter(s => s.role === 'SCOUT')
  const topScout  = scouts.length > 0 ? scouts.reduce((best, s) => s.level > best.level ? s : best) : null
  const scoutLevel = topScout?.level ?? 1

  async function sendScout(region: ScoutingRegion) {
    if (!game || isScouting) return
    setIsScouting(true)
    setSelectedRegion(region)

    // Simulate delay
    await new Promise(r => setTimeout(r, 800))

    const reportCount = randInt(1, 3)
    const newReports = Array.from({ length: reportCount }, () => {
      const report = generateScoutReport(region, scoutLevel)
      const player = generatePlayer({
        region: (['jawa','sunda','batak','minang','bugis','melayu','maluku_papua','betawi'] as const)[
          randInt(0, 7)
        ] as never,
        age: report.tier === 'WONDERKID' ? randInt(15, 19) : randInt(17, 30),
      })
      return { report: { ...report, playerId: player.id }, player }
    })

    setScoutPool(prev => [...prev, ...newReports])

    // Deduct cost
    const config = SCOUTING_REGION_CONFIG[region]
    useGameStore.setState(s => ({
      game: s.game ? {
        ...s.game,
        club: {
          ...s.game.club,
          finances: {
            ...s.game.club.finances,
            balance: s.game.club.finances.balance - config.cost * 2,
            seasonExpenditure: s.game.club.finances.seasonExpenditure + config.cost * 2,
          },
        },
      } : null,
    }))

    setIsScouting(false)
  }

  function recruitPlayer(item: typeof scoutPool[0]) {
    if (!game) return
    const fee = Math.round(item.player.marketValue * 0.5 / 500) * 500

    if (game.club.finances.balance < fee) return

    useGameStore.setState(s => ({
      game: s.game ? {
        ...s.game,
        players: [...s.game.players, { ...item.player, joinedSeason: s.game!.season, joinedWeek: s.game!.week, transferFeeWhenJoined: fee }],
        club: {
          ...s.game.club,
          finances: {
            ...s.game.club.finances,
            balance: s.game.club.finances.balance - fee,
            seasonExpenditure: s.game.club.finances.seasonExpenditure + fee,
          },
        },
      } : null,
    }))

    setScoutPool(prev => prev.filter(p => p.report.playerId !== item.report.playerId))
  }

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">🔭 Scouting</h1>
        <div className="text-sm text-pitch-400">
          Budget: <span className="text-accent-yellow font-bold">{formatNumber(game.club.finances.balance)}</span>
        </div>
      </div>

      {/* Scout info */}
      <div className="card">
        <div className="label mb-2">Status Scout</div>
        {scouts.length === 0 ? (
          <p className="text-pitch-400 text-sm">Belum ada scout. Hire di halaman Staff dulu.</p>
        ) : (
          <div className="flex items-center gap-3">
            <div className="text-3xl">🔭</div>
            <div>
              <div className="font-bold">{topScout?.name}</div>
              <div className="flex gap-1 mt-1">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className={clsx('w-3 h-1.5 rounded-full', i < (topScout?.level ?? 0) ? 'bg-accent-yellow' : 'bg-pitch-700')} />
                ))}
              </div>
              <div className="text-xs text-pitch-400 mt-0.5">
                Akurasi laporan: {scoutLevel >= 3 ? 'Tinggi' : scoutLevel >= 2 ? 'Sedang' : 'Rendah'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Region map */}
      <div>
        <div className="label mb-3">Pilih Wilayah Scouting</div>
        <div className="grid grid-cols-1 gap-2">
          {(Object.entries(REGION_INFO) as Array<[ScoutingRegion, typeof REGION_INFO[ScoutingRegion]]>).map(([key, info]) => {
            const config = SCOUTING_REGION_CONFIG[key]
            const isSelected = selectedRegion === key && isScouting

            return (
              <button key={key}
                onClick={() => sendScout(key)}
                disabled={isScouting || scouts.length === 0 || game.club.finances.balance < config.cost * 2}
                className={clsx('card text-left flex items-center gap-3 transition-all',
                  isSelected ? 'border-accent-green animate-pulse' :
                  (isScouting || scouts.length === 0) ? 'opacity-50 cursor-not-allowed' :
                  'hover:border-pitch-400 cursor-pointer')}>
                <span className="text-2xl shrink-0">{info.flag}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm">{info.label}</div>
                  <div className="text-xs text-pitch-400">{info.type}</div>
                </div>
                <div className="text-right shrink-0 text-xs">
                  <div className="text-accent-yellow font-bold">-{formatNumber(config.cost * 2)}</div>
                  <div className="text-pitch-500">{Math.round(config.gemsChance * 100)}% gems</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {isScouting && (
        <div className="card text-center py-6 animate-pulse">
          <div className="text-3xl mb-2">🔭</div>
          <div className="text-pitch-300">Scout sedang mencari bakat di {selectedRegion && REGION_INFO[selectedRegion].label}...</div>
        </div>
      )}

      {/* Scout pool / reports */}
      {scoutPool.length > 0 && (
        <div>
          <div className="label mb-3">📋 Laporan Scout ({scoutPool.length})</div>
          <div className="space-y-3">
            {scoutPool.map(item => {
              const ov = calculateOverall(item.player)
              const fee = Math.round(item.player.marketValue * 0.5 / 500) * 500
              const canAfford = game.club.finances.balance >= fee

              return (
                <div key={item.report.playerId} className="card">
                  <div className="flex items-start gap-3 mb-3">
                    <span className={clsx('badge text-xs shrink-0', TIER_COLORS[item.report.tier])}>
                      {TIER_ICONS[item.report.tier]} {item.report.tier}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold">{item.player.name}</div>
                      <div className="text-xs text-pitch-400">
                        {item.player.position} • {item.player.age}thn • {item.player.birthCity}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={clsx('w-9 h-9 rounded-lg flex flex-col items-center justify-center text-xs font-black',
                        ov >= 14 ? 'bg-accent-green text-pitch-900' : ov >= 11 ? 'bg-accent-yellow text-pitch-900' : 'bg-pitch-600 text-white')}>
                        <span className="text-sm">{ov}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-pitch-300 italic mb-3">"{item.report.scoutNotes}"</p>

                  {/* Revealed skills */}
                  <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
                    {item.report.revealedSkills.slice(0, 6).map(sk => {
                      const val = (item.player.skills as Record<string, number>)[sk] as number
                      return (
                        <div key={sk}>
                          <div className="flex justify-between mb-0.5">
                            <span className="text-pitch-500 capitalize">{sk.slice(0, 4)}</span>
                            <span className="font-bold">{val}</span>
                          </div>
                          <div className="h-1 bg-pitch-700 rounded-full overflow-hidden">
                            <div className="h-full bg-accent-green rounded-full" style={{ width: `${(val / 20) * 100}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => recruitPlayer(item)}
                      disabled={!canAfford}
                      className={clsx('btn-primary flex-1 text-sm py-1.5', !canAfford ? 'opacity-50 cursor-not-allowed' : '')}>
                      Rekrut ({formatNumber(fee)})
                    </button>
                    <button onClick={() => setScoutPool(prev => prev.filter(p => p.report.playerId !== item.report.playerId))}
                      className="btn-secondary text-sm px-3 py-1.5">
                      Abaikan
                    </button>
                  </div>
                  {!canAfford && <p className="text-xs text-red-400 mt-1">Budget tidak cukup untuk merekrut pemain ini.</p>}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

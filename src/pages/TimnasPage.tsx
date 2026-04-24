import { useGameStore, selectGame } from '@/store'
import { useNavigate } from 'react-router-dom'
import type { Player } from '@/types'
import clsx from 'clsx'

// ─── ELIGIBILITY CHECK ────────────────────────────────────────────────────────

function isEligible(p: Player, div: number) {
  const avgSkill = Math.round(
    (p.skills.goalkeeping + p.skills.defending + p.skills.playmaking +
     p.skills.scoring + p.skills.winger + p.skills.passing + p.skills.physical) / 7
  )
  const chanceByDiv = div === 1 ? 0.60 : div === 2 ? 0.30 : 0.10

  return (
    p.status.injurySeverity === 'NONE' &&
    p.status.condition >= 70 &&
    p.careerStats.totalApps >= 10 &&
    avgSkill >= 12 &&
    p.careerStats.avgRating >= 6.8 &&
    Math.random() < chanceByDiv
  )
}

// ─── TIMNAS PAGE ──────────────────────────────────────────────────────────────

export default function TimnasPage() {
  const navigate = useNavigate()
  const game     = useGameStore(selectGame)
  const update   = useGameStore(s => s.updateGame)

  if (!game) return null

  // Cek apakah musim ini sudah ada panggilan timnas
  const nationalsThisSeason = game.inbox.filter(
    m => m.title.includes('Timnas') && m.season === game.season
  ).length

  const eligiblePlayers = game.players.filter(p => isEligible(p, game.division))
  const nationalTeamPlayers = game.players.filter(p => p.careerStats.nationalCaps > 0)

  const MATCH_SCHEDULE = [
    { week: 6,  opponent: 'Timnas Myanmar',      location: 'Kandang', type: 'Kualifikasi' },
    { week: 12, opponent: 'Timnas Vietnam',       location: 'Tandang', type: 'Kualifikasi' },
    { week: 18, opponent: 'Timnas Thailand',      location: 'Tandang', type: 'Uji Coba' },
    { week: 24, opponent: 'Timnas Malaysia',      location: 'Kandang', type: 'Derby ASEAN' },
    { week: 30, opponent: 'Timnas Filipina',      location: 'Kandang', type: 'Kualifikasi' },
  ]

  const nextNationalMatch = MATCH_SCHEDULE.find(m => m.week >= game.week)

  function handleCallup(playerId: string) {
    const player = game.players.find(p => p.id === playerId)
    if (!player) return

    update(s => {
      // Player goes on national duty: absent 2 weeks, returns with 65-75% condition
      const updatedPlayers = s.players.map(p => {
        if (p.id !== playerId) return p
        return {
          ...p,
          status: {
            ...p.status,
            condition: 65 + Math.random() * 10,
          },
          careerStats: {
            ...p.careerStats,
            nationalCaps: p.careerStats.nationalCaps + 1,
          },
          skills: {
            ...p.skills,
            experience: Math.min(20, p.skills.experience + 0.5),
          },
        }
      })

      const inboxMsg = {
        id: String(Math.random()),
        season: s.season,
        week: s.week,
        category: 'SYSTEM' as const,
        priority: 'NORMAL' as const,
        title: `🇮🇩 ${player.name} Dipanggil Timnas Indonesia`,
        body: `${player.name} telah bergabung dengan skuad Timnas Indonesia untuk pertandingan ${nextNationalMatch?.type ?? 'Internasional'}. Dia akan absen 2 pekan dan kembali dengan kondisi sekitar 65-75%.`,
        isRead: false,
        isUrgent: false,
        choices: [],
        chosenAction: null,
        expiresWeek: null,
      }

      return {
        ...s,
        players: updatedPlayers,
        inbox: [inboxMsg, ...s.inbox],
        manager: {
          ...s.manager,
          reputation: Math.min(100, s.manager.reputation + 1),
        },
      }
    })

    navigate('/game')
  }

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">
      <h1 className="text-xl font-black">🇮🇩 Timnas Indonesia</h1>

      {/* National team info */}
      <div className="card">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-4xl">🇮🇩</span>
          <div>
            <div className="font-black text-lg">Timnas Indonesia</div>
            <div className="text-pitch-400 text-sm">Musim {game.season} — {5 - nationalsThisSeason} panggilan tersisa</div>
          </div>
        </div>

        {nextNationalMatch ? (
          <div className="bg-pitch-800 rounded-lg p-3">
            <div className="text-xs text-pitch-400 mb-1">Pertandingan Berikutnya:</div>
            <div className="font-bold">{nextNationalMatch.opponent}</div>
            <div className="flex gap-2 mt-1 text-xs">
              <span className={clsx('badge', nextNationalMatch.location === 'Kandang' ? 'bg-green-800 text-green-200' : 'bg-orange-800 text-orange-200')}>
                {nextNationalMatch.location}
              </span>
              <span className="badge bg-pitch-600 text-pitch-200">{nextNationalMatch.type}</span>
              <span className="text-pitch-400">Pekan {nextNationalMatch.week}</span>
            </div>
          </div>
        ) : (
          <div className="text-pitch-500 text-sm">Tidak ada pertandingan timnas tersisa musim ini.</div>
        )}
      </div>

      {/* Division callup chance info */}
      <div className="card">
        <div className="label mb-3">Peluang Dipanggil per Divisi</div>
        <div className="space-y-2">
          {[
            { div: 1, label: 'Liga Premier', chance: '60%', color: 'text-accent-green' },
            { div: 2, label: 'Liga Nusantara', chance: '30%', color: 'text-accent-yellow' },
            { div: 3, label: 'Liga Daerah', chance: '10%', color: 'text-pitch-400' },
          ].map(row => (
            <div key={row.div} className={clsx('stat-row text-sm', game.division === row.div && 'opacity-100')}>
              <span className={clsx(game.division !== row.div && 'text-pitch-500')}>{row.label}</span>
              <span className={row.color}>{row.chance}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-pitch-500 mt-2">
          Syarat: Kondisi ≥70%, Overall ≥12, Penampilan ≥10, Rating rata-rata ≥6.8
        </p>
      </div>

      {/* Eligible players */}
      <div className="card">
        <div className="label mb-3">
          Pemain Eligible Timnas ({eligiblePlayers.length})
          {nationalsThisSeason >= 5 && (
            <span className="ml-2 text-red-400 text-xs">(Kuota habis musim ini)</span>
          )}
        </div>

        {eligiblePlayers.length === 0 ? (
          <div className="text-center py-6 text-pitch-500">
            <div className="text-4xl mb-2">😔</div>
            <p className="text-sm">Belum ada pemain yang memenuhi syarat untuk dipanggil timnas.</p>
            <p className="text-xs mt-1">Tingkatkan divisi dan kembangkan pemain Anda!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {eligiblePlayers.map(p => {
              const avgSkill = Math.round(
                (p.skills.goalkeeping + p.skills.defending + p.skills.playmaking +
                 p.skills.scoring + p.skills.winger + p.skills.passing + p.skills.physical) / 7
              )
              return (
                <div key={p.id} className="flex items-center gap-3 bg-pitch-800 rounded-lg p-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{p.name}</div>
                    <div className="text-xs text-pitch-400">
                      {p.position} • {p.age} thn • Skill {avgSkill}/20 • {p.careerStats.nationalCaps} caps
                    </div>
                    <div className="flex gap-2 mt-1">
                      <span className={clsx('text-xs', p.status.condition >= 80 ? 'text-accent-green' : 'text-accent-yellow')}>
                        ♥ {Math.round(p.status.condition)}%
                      </span>
                      <span className="text-xs text-pitch-400">
                        Rating: {p.careerStats.avgRating.toFixed(1)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCallup(p.id)}
                    disabled={nationalsThisSeason >= 5}
                    className={clsx(
                      'text-xs font-bold px-3 py-1.5 rounded-lg transition-colors shrink-0',
                      nationalsThisSeason >= 5
                        ? 'bg-pitch-700 text-pitch-500 cursor-not-allowed'
                        : 'bg-accent-green/20 text-accent-green hover:bg-accent-green/40'
                    )}
                  >
                    {nationalsThisSeason >= 5 ? 'Kuota Penuh' : 'Panggil'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* National players history */}
      {nationalTeamPlayers.length > 0 && (
        <div className="card">
          <div className="label mb-3">Pemain dengan Caps Timnas</div>
          <div className="space-y-2">
            {nationalTeamPlayers.sort((a, b) => b.careerStats.nationalCaps - a.careerStats.nationalCaps).map(p => (
              <div key={p.id} className="stat-row text-sm">
                <div>
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-pitch-400 text-xs ml-2">{p.position}</span>
                </div>
                <span className="text-accent-yellow font-bold">
                  {p.careerStats.nationalCaps} caps 🇮🇩
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timnas effect explanation */}
      <div className="card bg-pitch-800/50">
        <div className="label mb-2">Efek Panggilan Timnas</div>
        <div className="space-y-1 text-xs text-pitch-400">
          <div>• Pemain absen <span className="text-white">2 pekan</span></div>
          <div>• Kembali dengan kondisi <span className="text-accent-yellow">65–75%</span></div>
          <div>• Jika timnas menang: <span className="text-accent-green">Moral +1.5, Market value +15%</span></div>
          <div>• Jika cedera di timnas: <span className="text-red-400">Tidak bisa protes</span></div>
          <div>• Setiap pertandingan: <span className="text-accent-green">+30 XP ekstra</span></div>
          <div>• Reputasi manajer <span className="text-accent-green">+1</span> per pemain yang dipanggil</div>
        </div>
      </div>
    </div>
  )
}

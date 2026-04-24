import { useState } from 'react'
import { useGameStore, selectGame, selectLeague } from '@/store'
import { sortLeagueTable } from '@/generators/leagueGenerator'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

// ─── HEAT MAP ─────────────────────────────────────────────────────────────────

function HeatMap({ position }: { position: string }) {
  // Generate heat map data based on position
  type HeatRow = [number, number, number]
  const heatData: Record<string, { front: HeatRow; mid: HeatRow; back: HeatRow }> = {
    GK:  { back: [1, 9, 1], mid: [1, 3, 1], front: [0, 1, 0] },
    CB:  { back: [3, 8, 3], mid: [1, 4, 1], front: [0, 1, 0] },
    LB:  { back: [7, 5, 1], mid: [5, 2, 0], front: [3, 1, 0] },
    RB:  { back: [1, 5, 7], mid: [0, 2, 5], front: [0, 1, 3] },
    CDM: { back: [2, 5, 2], mid: [2, 7, 2], front: [1, 3, 1] },
    CM:  { back: [1, 3, 1], mid: [2, 8, 2], front: [1, 5, 1] },
    CAM: { back: [0, 1, 0], mid: [1, 5, 1], front: [2, 8, 2] },
    LM:  { back: [3, 2, 0], mid: [7, 3, 0], front: [5, 2, 0] },
    RM:  { back: [0, 2, 3], mid: [0, 3, 7], front: [0, 2, 5] },
    LW:  { back: [2, 1, 0], mid: [5, 2, 0], front: [8, 3, 1] },
    RW:  { back: [0, 1, 2], mid: [0, 2, 5], front: [1, 3, 8] },
    ST:  { back: [0, 0, 0], mid: [0, 2, 0], front: [3, 9, 3] },
    CF:  { back: [0, 0, 0], mid: [1, 4, 1], front: [2, 9, 2] },
  }

  const data = heatData[position] ?? heatData.CM
  const zones = [data.front, data.mid, data.back]

  function heatColor(val: number) {
    if (val >= 8) return 'bg-red-500'
    if (val >= 6) return 'bg-orange-500'
    if (val >= 4) return 'bg-yellow-500'
    if (val >= 2) return 'bg-green-600'
    if (val >= 1) return 'bg-green-800'
    return 'bg-pitch-800'
  }

  return (
    <div className="border border-pitch-600 rounded overflow-hidden" style={{ width: 96, height: 72 }}>
      {zones.map((row, ri) => (
        <div key={ri} className="flex h-1/3">
          {row.map((val, ci) => (
            <div key={ci} className={clsx('flex-1 transition-colors', heatColor(val))} style={{ opacity: 0.2 + val * 0.09 }} />
          ))}
        </div>
      ))}
    </div>
  )
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────

export default function StatisticsPageV2() {
  const navigate  = useNavigate()
  const game      = useGameStore(selectGame)
  const league    = useGameStore(selectLeague)
  const [tab, setTab] = useState<'team' | 'players' | 'league' | 'records'>('team')
  const [sortBy, setSortBy] = useState<'goals' | 'assists' | 'rating' | 'apps'>('goals')

  if (!game || !league) return null

  const sorted = sortLeagueTable(league.table)
  const myRow  = sorted.find(r => r.clubId === game.club.id)

  const myMatches = game.schedule.filter(m =>
    m.isPlayed && (m.homeClubId === game.club.id || m.awayClubId === game.club.id)
  )

  // Team stats
  const wins     = myMatches.filter(m => {
    if (!m.report) return false
    const ih = m.homeClubId === game.club.id
    return ih ? m.report.homeScore > m.report.awayScore : m.report.awayScore > m.report.homeScore
  }).length
  const draws = myMatches.filter(m => m.report?.homeScore === m.report?.awayScore).length
  const losses   = myMatches.length - wins - draws
  const totalGF  = myRow?.gf ?? 0
  const totalGA  = myRow?.ga ?? 0

  // Player stats with advanced metrics
  const playerStats = game.players.map(p => {
    const perfs = myMatches.flatMap(m => m.report?.performances.filter(pf => pf.playerId === p.id) ?? [])
    const goals   = perfs.reduce((s, pf) => s + pf.goals, 0)
    const assists = perfs.reduce((s, pf) => s + pf.assists, 0)
    const apps    = perfs.length
    const avgRating = apps > 0 ? perfs.reduce((s, pf) => s + pf.rating, 0) / apps : 0
    const cleanSheets = perfs.filter(pf => pf.cleanSheet).length
    return { player: p, goals, assists, apps, avgRating, cleanSheets, perfs }
  })

  const sortedPlayers = [...playerStats].sort((a, b) => {
    if (sortBy === 'goals')   return b.goals - a.goals
    if (sortBy === 'assists') return b.assists - a.assists
    if (sortBy === 'rating')  return b.avgRating - a.avgRating
    return b.apps - a.apps
  })

  // League records
  const allTimeTopScorer = game.allPlayers
    .map(p => ({ name: p.name, goals: p.careerStats.totalGoals, club: game.club.shortName }))
    .sort((a, b) => b.goals - a.goals)[0]

  const longestUnbeaten = game.hallOfFame.longestUnbeaten
  const bestSeason = game.hallOfFame.bestSeason

  // Divisional records
  const divRecord = sorted.reduce((best, row) => {
    if (!best || row.points > best.points) return row
    return best
  }, null as typeof sorted[0] | null)

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">
      <h1 className="text-xl font-black">📊 Statistik Lengkap</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-pitch-800 rounded-xl p-1">
        {(['team', 'players', 'league', 'records'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={clsx('flex-1 text-xs py-1.5 rounded-lg font-semibold transition-colors', {
              'bg-pitch-700 text-white': tab === t,
              'text-pitch-400 hover:text-white': tab !== t,
            })}>
            {t === 'team' ? '🏟️ Tim' : t === 'players' ? '👤 Pemain' : t === 'league' ? '🏆 Liga' : '📜 Rekor'}
          </button>
        ))}
      </div>

      {/* Team stats */}
      {tab === 'team' && (
        <>
          <div className="card">
            <div className="label mb-3">Tim — Musim {game.season}</div>
            <div className="grid grid-cols-3 gap-3 text-center mb-4">
              {[
                { icon: '🏆', label: 'Menang', val: wins, color: 'text-accent-green' },
                { icon: '🤝', label: 'Seri', val: draws, color: 'text-accent-yellow' },
                { icon: '❌', label: 'Kalah', val: losses, color: 'text-red-400' },
                { icon: '⚽', label: 'Gol', val: totalGF, color: 'text-accent-green' },
                { icon: '💀', label: 'Kebobolan', val: totalGA, color: 'text-red-400' },
                { icon: '📊', label: 'Selisih', val: totalGF - totalGA, color: totalGF >= totalGA ? 'text-accent-green' : 'text-red-400' },
              ].map(item => (
                <div key={item.label} className="bg-pitch-800 rounded-lg p-3">
                  <div className="text-lg">{item.icon}</div>
                  <div className={clsx('text-2xl font-black', item.color)}>{item.val > 0 ? '+' : ''}{item.val === 0 ? item.val : item.val > 0 ? item.val : item.val}</div>
                  <div className="text-xs text-pitch-400">{item.label}</div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              {[
                ['Laga Dimainkan', myMatches.length],
                ['Posisi Liga', myRow?.position ?? '-'],
                ['Poin', myRow?.points ?? 0],
                ['Win Rate', myMatches.length > 0 ? `${Math.round((wins / myMatches.length) * 100)}%` : '—'],
                ['Rata-rata Gol', myMatches.length > 0 ? (totalGF / myMatches.length).toFixed(1) : '—'],
                ['Rata-rata Kebobolan', myMatches.length > 0 ? (totalGA / myMatches.length).toFixed(1) : '—'],
              ].map(([label, val]) => (
                <div key={label} className="stat-row text-sm">
                  <span className="text-pitch-400">{label}</span>
                  <span className="font-semibold">{val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Form last 5 */}
          <div className="card">
            <div className="label mb-2">Form 5 Laga Terakhir</div>
            <div className="flex gap-2">
              {myMatches.slice(-5).map((m, i) => {
                if (!m.report) return null
                const isHome = m.homeClubId === game.club.id
                const gf = isHome ? m.report.homeScore : m.report.awayScore
                const ga = isHome ? m.report.awayScore : m.report.homeScore
                const result = gf > ga ? 'W' : gf < ga ? 'L' : 'D'
                return (
                  <div key={i} className={clsx('flex-1 text-center py-2 rounded-lg text-sm font-black', {
                    'bg-accent-green/20 text-accent-green': result === 'W',
                    'bg-pitch-700 text-pitch-300': result === 'D',
                    'bg-red-900/30 text-red-400': result === 'L',
                  })}>
                    <div>{result}</div>
                    <div className="text-xs font-normal">{gf}-{ga}</div>
                  </div>
                )
              })}
              {myMatches.length === 0 && (
                <span className="text-pitch-500 text-sm">Belum ada laga</span>
              )}
            </div>
          </div>
        </>
      )}

      {/* Player stats */}
      {tab === 'players' && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(['goals', 'assists', 'rating', 'apps'] as const).map(s => (
              <button key={s} onClick={() => setSortBy(s)}
                className={clsx('text-xs px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors', {
                  'bg-accent-green text-pitch-900': sortBy === s,
                  'bg-pitch-700 text-pitch-300 hover:bg-pitch-600': sortBy !== s,
                })}>
                {s === 'goals' ? '⚽ Gol' : s === 'assists' ? '🎯 Assist' : s === 'rating' ? '⭐ Rating' : '🏟️ Penampilan'}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {sortedPlayers.slice(0, 15).map(({ player, goals, assists, apps, avgRating }, i) => (
              <button
                key={player.id}
                onClick={() => navigate(`/game/player/${player.id}`)}
                className="w-full card hover:border-accent-green/50 transition-all text-left"
              >
                <div className="flex items-center gap-3">
                  <span className="text-pitch-500 text-sm w-5">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm truncate">{player.name}</span>
                      <span className="text-xs text-pitch-500">{player.position}</span>
                    </div>
                    <div className="flex gap-3 text-xs text-pitch-400 mt-0.5">
                      <span>{apps} laga</span>
                      <span className="text-accent-green">{goals}⚽</span>
                      <span className="text-blue-400">{assists}🎯</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={clsx('font-black text-lg', {
                      'text-accent-green': avgRating >= 7,
                      'text-accent-yellow': avgRating >= 6 && avgRating < 7,
                      'text-red-400': avgRating < 6 && avgRating > 0,
                      'text-pitch-500': avgRating === 0,
                    })}>
                      {apps > 0 ? avgRating.toFixed(1) : '—'}
                    </div>
                    <div className="text-xs text-pitch-500">Rating</div>
                  </div>
                  <HeatMap position={player.position} />
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {/* League stats */}
      {tab === 'league' && (
        <>
          <div className="card">
            <div className="label mb-3">Klasemen Musim {game.season}</div>
            <div className="space-y-1">
              {sorted.slice(0, 10).map(row => {
                const club = game.allClubs.find(c => c.id === row.clubId)
                const isMe = row.clubId === game.club.id
                return (
                  <div key={row.clubId}
                    className={clsx('flex items-center gap-2 text-sm py-1 px-2 rounded', {
                      'bg-accent-green/10 text-accent-green font-bold': isMe,
                      'text-pitch-300': !isMe,
                    })}>
                    <span className="text-pitch-500 w-5 text-xs text-center">{row.position}</span>
                    <span className="text-lg">{club?.badge ?? '⚽'}</span>
                    <span className="flex-1 truncate">{club?.shortName ?? row.clubId.substring(0, 6)}</span>
                    <span className="text-xs text-pitch-400">{row.played}M</span>
                    <span className="text-xs">{row.won}M {row.drawn}S {row.lost}K</span>
                    <span className="font-black w-8 text-right">{row.points}</span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card">
            <div className="label mb-3">Top Scorer Liga</div>
            <div className="space-y-2">
              {game.allPlayers
                .filter(p => p.careerStats.totalGoals > 0)
                .sort((a, b) => b.careerStats.totalGoals - a.careerStats.totalGoals)
                .slice(0, 5)
                .map((p, i) => {
                  const isMe = game.players.some(mp => mp.id === p.id)
                  const club = isMe ? game.club : null
                  return (
                    <div key={p.id} className={clsx('stat-row text-sm', isMe && 'text-accent-green')}>
                      <div className="flex items-center gap-2">
                        <span className="text-pitch-500 text-xs">{i + 1}.</span>
                        <span className="font-semibold">{p.name}</span>
                        <span className="text-xs text-pitch-400">({club?.shortName ?? '?'})</span>
                      </div>
                      <span className="font-black">{p.careerStats.totalGoals} ⚽</span>
                    </div>
                  )
                })}
            </div>
          </div>
        </>
      )}

      {/* Records */}
      {tab === 'records' && (
        <>
          <div className="card">
            <div className="label mb-3">📜 Rekap Karier Manajer</div>
            <div className="space-y-2 text-sm">
              {[
                ['Total Laga', game.manager.totalMatches],
                ['Menang', game.manager.totalWins],
                ['Reputasi', `${game.manager.reputation}/100`],
                ['Legacy Score', game.manager.legacyScore.toLocaleString()],
                ['Gelar', game.manager.titleWon],
                ['Unbeaten Terpanjang', `${longestUnbeaten} laga`],
                ['Divisi Tertinggi', `Divisi ${game.manager.highestDivision}`],
              ].map(([k, v]) => (
                <div key={k} className="stat-row">
                  <span className="text-pitch-400">{k}</span>
                  <span className="font-semibold">{v}</span>
                </div>
              ))}
            </div>
          </div>

          {bestSeason && (
            <div className="card">
              <div className="label mb-2">🌟 Musim Terbaik</div>
              <div className="text-center py-2">
                <div className="text-3xl font-black text-accent-yellow">{bestSeason.points} poin</div>
                <div className="text-pitch-400 text-sm">Musim {bestSeason.season}</div>
              </div>
            </div>
          )}

          {allTimeTopScorer && (
            <div className="card">
              <div className="label mb-2">⚽ Top Scorer Sepanjang Masa (Liga)</div>
              <div className="flex items-center gap-3 py-1">
                <div className="text-3xl">⚽</div>
                <div>
                  <div className="font-bold">{allTimeTopScorer.name}</div>
                  <div className="text-pitch-400 text-sm">{allTimeTopScorer.club}</div>
                </div>
                <div className="ml-auto text-2xl font-black text-accent-green">
                  {allTimeTopScorer.goals}
                </div>
              </div>
            </div>
          )}

          <div className="card">
            <div className="label mb-2">🏆 Hall of Fame</div>
            <div className="space-y-2 text-sm">
              {[
                ['Juara Terbanyak', `${game.hallOfFame.mostTitles}x`],
                ['Unbeaten Record', `${game.hallOfFame.longestUnbeaten} laga`],
                ['Wonderkid Ditemukan', game.hallOfFame.wonderkidsFound],
                ['Transfer Profit Terbaik', `+${(game.hallOfFame.transferProfitBest ?? 0).toLocaleString()}`],
              ].map(([k, v]) => (
                <div key={String(k)} className="stat-row">
                  <span className="text-pitch-400">{k}</span>
                  <span className="font-semibold text-accent-yellow">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

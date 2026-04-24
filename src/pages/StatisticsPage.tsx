import { useGameStore, selectGame, selectLeague } from '@/store'
import { sortLeagueTable } from '@/generators/leagueGenerator'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

export default function StatisticsPage() {
  const game   = useGameStore(selectGame)
  const league = useGameStore(selectLeague)
  const navigate = useNavigate()

  if (!game || !league) return null

  const sorted = sortLeagueTable(league.table)

  // Aggregate stats from match history
  const myMatches = game.schedule.filter(m =>
    m.isPlayed && m.report &&
    (m.homeClubId === game.club.id || m.awayClubId === game.club.id)
  )

  const totalGoals    = myMatches.reduce((s, m) => {
    if (!m.report) return s
    const isHome = m.homeClubId === game.club.id
    return s + (isHome ? m.report.homeScore : m.report.awayScore)
  }, 0)

  const totalConceded = myMatches.reduce((s, m) => {
    if (!m.report) return s
    const isHome = m.homeClubId === game.club.id
    return s + (isHome ? m.report.awayScore : m.report.homeScore)
  }, 0)

  const totalWins   = myMatches.filter(m => {
    if (!m.report) return false
    const isHome = m.homeClubId === game.club.id
    return isHome ? m.report.homeScore > m.report.awayScore : m.report.awayScore > m.report.homeScore
  }).length

  // Player stats
  const playerStats = game.players.map(p => ({
    player: p,
    goals:   p.careerStats.totalGoals,
    assists: p.careerStats.totalAssists,
    apps:    p.careerStats.totalApps,
    rating:  p.careerStats.avgRating,
  })).sort((a, b) => b.goals - a.goals)

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">
      <h1 className="text-xl font-black">📊 Statistik</h1>

      {/* Team season stats */}
      <div className="card">
        <div className="label mb-3">Tim — Musim {game.season}</div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            ['⚽', 'Gol', totalGoals],
            ['💀', 'Kebobolan', totalConceded],
            ['🏆', 'Menang', totalWins],
            ['🏟️', 'Laga', myMatches.length],
            ['📈', 'Selisih', totalGoals - totalConceded],
            ['📊', 'Win Rate', myMatches.length > 0 ? `${Math.round((totalWins/myMatches.length)*100)}%` : '—'],
          ].map(([icon, label, val]) => (
            <div key={label as string} className="bg-pitch-700 rounded-xl p-3">
              <div className="text-xl mb-1">{icon}</div>
              <div className="font-black text-lg">{val}</div>
              <div className="text-xs text-pitch-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Top scorers my team */}
      <div className="card">
        <div className="label mb-3">⚽ Top Scorer Tim</div>
        <div className="space-y-0">
          {playerStats.slice(0, 8).map((s, i) => (
            <div key={s.player.id}
              onClick={() => navigate(`/game/player/${s.player.id}`)}
              className="stat-row text-sm cursor-pointer hover:bg-pitch-700/50 rounded px-1 -mx-1">
              <div className="flex items-center gap-2">
                <span className={clsx('text-xs font-bold w-5', i === 0 ? 'text-accent-yellow' : 'text-pitch-500')}>{i+1}</span>
                <span className="text-pitch-400 text-xs w-8">{s.player.position}</span>
                <span className="truncate">{s.player.name}</span>
              </div>
              <div className="flex gap-3 shrink-0">
                <span className="text-accent-green font-bold">{s.goals}G</span>
                <span className="text-blue-400">{s.assists}A</span>
                <span className="text-pitch-400 text-xs">{s.apps}laga</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* League top scorers */}
      {league.topScorers.length > 0 && (
        <div className="card">
          <div className="label mb-3">⚽ Top Scorer Liga</div>
          <div className="space-y-0">
            {league.topScorers.slice(0, 8).map((ts, i) => {
              const club  = game.allClubs.find(c => c.id === ts.clubId)
              const isMe  = ts.clubId === game.club.id
              return (
                <div key={ts.playerId} className={clsx('stat-row text-sm', isMe ? 'text-accent-green' : '')}>
                  <div className="flex items-center gap-2">
                    <span className={clsx('text-xs font-bold w-5', i === 0 ? 'text-accent-yellow' : 'text-pitch-500')}>{i+1}</span>
                    <span className="text-base">{club?.badge}</span>
                    <span className="truncate">{ts.playerId}</span>
                  </div>
                  <span className="font-black">{ts.goals}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* League table compact */}
      <div className="card">
        <div className="label mb-3">📋 Klasemen Ringkas</div>
        <div className="space-y-0.5">
          {sorted.map(row => {
            const club = game.allClubs.find(c => c.id === row.clubId)
            const isMe = row.clubId === game.club.id
            return (
              <div key={row.clubId}
                className={clsx('grid grid-cols-[20px_1fr_28px_28px_28px_36px] gap-1 items-center py-1.5 px-1 rounded text-xs',
                  isMe ? 'bg-pitch-700' : '')}>
                <span className={clsx('text-center font-bold', row.position <= 3 ? 'text-accent-yellow' : 'text-pitch-500')}>{row.position}</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span>{club?.badge}</span>
                  <span className={clsx('truncate', isMe ? 'text-accent-green font-bold' : 'text-pitch-300')}>{club?.shortName}</span>
                </div>
                <span className="text-center text-pitch-400">{row.played}</span>
                <span className={clsx('text-center', row.gd > 0 ? 'text-accent-green' : row.gd < 0 ? 'text-accent-red' : 'text-pitch-400')}>
                  {row.gd > 0 ? '+' : ''}{row.gd}
                </span>
                <span className="text-center text-pitch-400">{row.gf}</span>
                <span className={clsx('text-right font-black', isMe ? 'text-accent-green' : 'text-white')}>{row.points}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

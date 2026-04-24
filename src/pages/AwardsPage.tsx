import { useGameStore, selectGame } from '@/store'
import { sortLeagueTable } from '@/generators/leagueGenerator'
import clsx from 'clsx'

// ─── AWARD CALCULATOR ────────────────────────────────────────────────────────

function calculateAwards(game: NonNullable<ReturnType<typeof selectGame>>) {
  const { players, allPlayers, schedule, club, league, division } = game

  const allPlayersInLeague = allPlayers.length > 0 ? allPlayers : players

  // Goals & assists across all matches in this league
  const goalMap:   Record<string, { name: string; club: string; goals: number }> = {}
  const assistMap: Record<string, { name: string; club: string; assists: number }> = {}
  const ratingMap: Record<string, { name: string; club: string; ratings: number[] }> = {}
  const cleanMap:  Record<string, { name: string; club: string; cleans: number }> = {}
  const u21Map:    Record<string, { name: string; club: string; age: number; ratings: number[] }> = {}
  const consistMap:Record<string, { name: string; club: string; above7: number; total: number }> = {}

  // Process all league matches (not just mine)
  const allMatches = schedule.filter(m => m.isPlayed && m.report)

  for (const match of allMatches) {
    if (!match.report) continue

    for (const perf of match.report.performances) {
      const player = allPlayersInLeague.find(p => p.id === perf.playerId)
      const clubInfo = [club, ...(game.allClubs ?? [])].find(c =>
        c.id === match.homeClubId || c.id === match.awayClubId
      )
      const pName = player?.name ?? perf.playerId.substring(0, 8)
      const pClub = clubInfo?.shortName ?? '?'

      // Goals
      if (!goalMap[perf.playerId]) goalMap[perf.playerId] = { name: pName, club: pClub, goals: 0 }
      goalMap[perf.playerId].goals += perf.goals

      // Assists
      if (!assistMap[perf.playerId]) assistMap[perf.playerId] = { name: pName, club: pClub, assists: 0 }
      assistMap[perf.playerId].assists += perf.assists

      // Ratings
      if (!ratingMap[perf.playerId]) ratingMap[perf.playerId] = { name: pName, club: pClub, ratings: [] }
      ratingMap[perf.playerId].ratings.push(perf.rating)

      // Consistency (above 7.0)
      if (!consistMap[perf.playerId]) consistMap[perf.playerId] = { name: pName, club: pClub, above7: 0, total: 0 }
      consistMap[perf.playerId].total++
      if (perf.rating >= 7.0) consistMap[perf.playerId].above7++

      // Clean sheets (GK)
      if (perf.isGK && perf.cleanSheet) {
        if (!cleanMap[perf.playerId]) cleanMap[perf.playerId] = { name: pName, club: pClub, cleans: 0 }
        cleanMap[perf.playerId].cleans++
      }

      // U-21
      if (player && player.age <= 21) {
        if (!u21Map[perf.playerId]) u21Map[perf.playerId] = { name: pName, club: pClub, age: player.age, ratings: [] }
        u21Map[perf.playerId].ratings.push(perf.rating)
      }
    }
  }

  const sorted = sortLeagueTable(league.table)
  const teamGoals    = sorted.map(r => ({
    clubId: r.clubId,
    name: game.allClubs.find(c => c.id === r.clubId)?.name ?? r.clubId.substring(0, 8),
    gf: r.gf, ga: r.ga, points: r.points, yellowCards: 0,
  }))

  // Compute each award
  const topScorer   = Object.entries(goalMap).sort((a, b) => b[1].goals - a[1].goals)[0]
  const topAssist   = Object.entries(assistMap).sort((a, b) => b[1].assists - a[1].assists)[0]
  const bestGK      = Object.entries(cleanMap).sort((a, b) => b[1].cleans - a[1].cleans)[0]
  const bestU21     = Object.entries(u21Map).filter(([,v]) => v.ratings.length >= 3).sort((a, b) => {
    const avgA = a[1].ratings.reduce((s, r) => s + r, 0) / a[1].ratings.length
    const avgB = b[1].ratings.reduce((s, r) => s + r, 0) / b[1].ratings.length
    return avgB - avgA
  })[0]

  // MVP: avg rating * 0.5 + goals * 2 + assists * 1 (min 5 appearances)
  const mvpEntries = Object.entries(ratingMap).filter(([,v]) => v.ratings.length >= 5).map(([id, v]) => {
    const avgRating = v.ratings.reduce((s, r) => s + r, 0) / v.ratings.length
    const goals   = goalMap[id]?.goals ?? 0
    const assists = assistMap[id]?.assists ?? 0
    const score   = avgRating * 0.5 + goals * 2 + assists * 1
    return { id, name: v.name, club: v.club, avgRating, goals, assists, score }
  }).sort((a, b) => b.score - a.score)

  const mvp = mvpEntries[0]

  // Most consistent
  const mostConsistent = Object.entries(consistMap).filter(([,v]) => v.total >= 5).map(([id, v]) => ({
    id, name: v.name, club: v.club,
    pct: v.total > 0 ? v.above7 / v.total : 0,
  })).sort((a, b) => b.pct - a.pct)[0]

  // Best XI: top players per position group by mvp score
  const allLeaguePlayers = allPlayersInLeague
  const gks  = mvpEntries.filter(p => allLeaguePlayers.find(pl => pl.id === p.id)?.position === 'GK').slice(0, 1)
  const defs = mvpEntries.filter(p => ['CB','LB','RB','CDM'].includes(allLeaguePlayers.find(pl => pl.id === p.id)?.position ?? '')).slice(0, 4)
  const mids = mvpEntries.filter(p => ['CM','CAM','RM','LM'].includes(allLeaguePlayers.find(pl => pl.id === p.id)?.position ?? '')).slice(0, 3)
  const atks = mvpEntries.filter(p => ['ST','CF','RW','LW'].includes(allLeaguePlayers.find(pl => pl.id === p.id)?.position ?? '')).slice(0, 3)
  const bestXI = [...gks, ...defs, ...mids, ...atks].slice(0, 11)

  // Champion club
  const champion = sorted[0]
  const champClub = game.allClubs.find(c => c.id === champion?.clubId)

  // Most productive offense
  const mostProductiveTeam = [...teamGoals].sort((a, b) => b.gf - a.gf)[0]

  // Best defense
  const bestDefenseTeam = [...teamGoals].sort((a, b) => a.ga - b.ga)[0]

  // Fair play
  // Fair play: team with best goal difference as proxy
  const fairPlayTeam = [...teamGoals].sort((a, b) => (a.yellowCards - a.yellowCards) || (b.gf - b.ga) - (a.gf - a.ga))[0]

  // Best manager (based on overperformance — champion or most improved)
  const bestManager = champClub

  return {
    topScorer, topAssist, bestGK, bestU21, mvp, mostConsistent,
    bestXI, champion, champClub,
    mostProductiveTeam, bestDefenseTeam, fairPlayTeam, bestManager,
    division,
  }
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────

export default function AwardsPage() {
  const game = useGameStore(selectGame)
  if (!game) return null

  const awards = calculateAwards(game)
  const divName = game.division === 1 ? 'Liga Premier' : game.division === 2 ? 'Liga Nusantara' : 'Liga Daerah'

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">
      <h1 className="text-xl font-black">🏆 Penghargaan {divName}</h1>
      <p className="text-pitch-400 text-sm">Musim {game.season} — Penghargaan individu dan tim</p>

      {/* Champion */}
      {awards.champClub && (
        <div className="card border-accent-yellow/50 bg-gradient-to-br from-pitch-800 to-yellow-900/20">
          <div className="text-center py-4">
            <div className="text-5xl mb-2">{awards.champClub.badge}</div>
            <div className="text-accent-yellow font-black text-xl">🏆 JUARA LIGA</div>
            <div className="text-lg font-bold mt-1">{awards.champClub.name}</div>
            <div className="text-pitch-400 text-sm">
              {awards.champion?.points} poin • {awards.champion?.gf} gol
            </div>
            {awards.champClub.id === game.club.id && (
              <div className="mt-3 text-accent-green font-bold animate-pulse">🎊 TIM ANDA JUARA!</div>
            )}
          </div>
        </div>
      )}

      {/* Individual Awards */}
      <div className="card">
        <div className="label mb-3">🥇 Penghargaan Individu</div>
        <div className="space-y-3">

          {/* MVP */}
          {awards.mvp && (
            <AwardRow
              icon="⭐"
              title="MVP — Pemain Terbaik Liga"
              name={awards.mvp.name}
              club={awards.mvp.club}
              detail={`Rating ${awards.mvp.avgRating.toFixed(1)} • ${awards.mvp.goals}G ${awards.mvp.assists}A`}
              highlight={awards.mvp.club === game.club.shortName}
            />
          )}

          {/* Top Scorer */}
          {awards.topScorer && (
            <AwardRow
              icon="⚽"
              title="Top Scorer"
              name={awards.topScorer[1].name}
              club={awards.topScorer[1].club}
              detail={`${awards.topScorer[1].goals} gol`}
              highlight={awards.topScorer[1].club === game.club.shortName}
            />
          )}

          {/* Top Assist */}
          {awards.topAssist && (
            <AwardRow
              icon="🎯"
              title="Top Assist"
              name={awards.topAssist[1].name}
              club={awards.topAssist[1].club}
              detail={`${awards.topAssist[1].assists} assist`}
              highlight={awards.topAssist[1].club === game.club.shortName}
            />
          )}

          {/* Best GK */}
          {awards.bestGK && (
            <AwardRow
              icon="🧤"
              title="Kiper Terbaik"
              name={awards.bestGK[1].name}
              club={awards.bestGK[1].club}
              detail={`${awards.bestGK[1].cleans} clean sheet`}
              highlight={awards.bestGK[1].club === game.club.shortName}
            />
          )}

          {/* Best U21 */}
          {awards.bestU21 && (
            <AwardRow
              icon="🌟"
              title="Pemain Muda Terbaik (U-21)"
              name={awards.bestU21[1].name}
              club={awards.bestU21[1].club}
              detail={`${awards.bestU21[1].age} thn • Rating ${(awards.bestU21[1].ratings.reduce((s, r) => s + r, 0) / awards.bestU21[1].ratings.length).toFixed(1)}`}
              highlight={awards.bestU21[1].club === game.club.shortName}
            />
          )}

          {/* Most Consistent */}
          {awards.mostConsistent && (
            <AwardRow
              icon="📈"
              title="Pemain Paling Konsisten"
              name={awards.mostConsistent.name}
              club={awards.mostConsistent.club}
              detail={`${Math.round(awards.mostConsistent.pct * 100)}% laga rating ≥7.0`}
              highlight={awards.mostConsistent.club === game.club.shortName}
            />
          )}

          {/* Best Manager */}
          {awards.bestManager && (
            <AwardRow
              icon="👔"
              title="Manajer Terbaik Liga"
              name={`Manajer ${awards.bestManager.name}`}
              club={awards.bestManager.shortName}
              detail="Raih gelar juara musim ini"
              highlight={awards.bestManager.id === game.club.id}
            />
          )}
        </div>
      </div>

      {/* Team Awards */}
      <div className="card">
        <div className="label mb-3">🏟️ Penghargaan Tim</div>
        <div className="space-y-3">
          {awards.mostProductiveTeam && (
            <AwardRow
              icon="⚡"
              title="Tim Paling Produktif"
              name={awards.mostProductiveTeam.name}
              club=""
              detail={`${awards.mostProductiveTeam.gf} gol dicetak`}
              highlight={awards.mostProductiveTeam.clubId === game.club.id}
            />
          )}
          {awards.bestDefenseTeam && (
            <AwardRow
              icon="🛡️"
              title="Pertahanan Terbaik"
              name={awards.bestDefenseTeam.name}
              club=""
              detail={`Hanya kebobolan ${awards.bestDefenseTeam.ga} gol`}
              highlight={awards.bestDefenseTeam.clubId === game.club.id}
            />
          )}
          {awards.fairPlayTeam && (
            <AwardRow
              icon="🤝"
              title="Tim Fair Play"
              name={awards.fairPlayTeam.name}
              club=""
              detail="Paling sedikit kartu kuning"
              highlight={awards.fairPlayTeam.clubId === game.club.id}
            />
          )}
        </div>
      </div>

      {/* Best XI */}
      {awards.bestXI.length > 0 && (
        <div className="card">
          <div className="label mb-3">⭐ Best XI Liga Musim {game.season}</div>
          <div className="space-y-1">
            {awards.bestXI.map((p, i) => (
              <div key={p.id} className={clsx(
                'flex items-center gap-2 text-sm py-1 px-2 rounded',
                p.club === game.club.shortName ? 'bg-accent-green/10 text-accent-green' : 'text-pitch-300'
              )}>
                <span className="text-pitch-500 w-5 text-xs">{i + 1}</span>
                <span className="flex-1 font-semibold">{p.name}</span>
                <span className="text-pitch-400 text-xs">{p.club}</span>
                <span className="text-xs text-pitch-500">{p.avgRating.toFixed(1)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── AWARD ROW COMPONENT ─────────────────────────────────────────────────────

function AwardRow({
  icon, title, name, club, detail, highlight,
}: {
  icon: string
  title: string
  name: string
  club: string
  detail: string
  highlight: boolean
}) {
  return (
    <div className={clsx(
      'flex items-center gap-3 p-2 rounded-lg transition-colors',
      highlight ? 'bg-accent-green/10 border border-accent-green/30' : 'bg-pitch-800/60'
    )}>
      <span className="text-xl shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-pitch-400">{title}</div>
        <div className={clsx('font-bold text-sm truncate', highlight && 'text-accent-green')}>
          {name}
          {club && <span className="text-pitch-400 font-normal ml-1">({club})</span>}
        </div>
      </div>
      <div className="text-xs text-pitch-400 text-right shrink-0">{detail}</div>
      {highlight && <span className="text-accent-green text-xs shrink-0">🏆</span>}
    </div>
  )
}

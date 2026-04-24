import { useGameStore, selectGame, selectSchedule } from '@/store'
import { getClubMatches } from '@/generators/scheduleGenerator'
import clsx from 'clsx'

export default function SchedulePage() {
  const game     = useGameStore(selectGame)
  const schedule = useGameStore(selectSchedule)
  if (!game) return null

  const myMatches = getClubMatches(schedule, game.club.id)
    .filter(m => m.season === game.season)
    .sort((a, b) => a.week - b.week)

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-black mb-4">📅 Jadwal Musim {game.season}</h1>

      <div className="space-y-2">
        {myMatches.map(match => {
          const isHome = match.homeClubId === game.club.id
          const oppId  = isHome ? match.awayClubId : match.homeClubId
          const opp    = game.allClubs.find(c => c.id === oppId)
          const isCurrent = match.week === game.week
          const isPlayed  = match.isPlayed

          let myGoals = 0, oppGoals = 0, result = ''
          if (match.report) {
            myGoals  = isHome ? match.report.homeScore : match.report.awayScore
            oppGoals = isHome ? match.report.awayScore : match.report.homeScore
            result   = myGoals > oppGoals ? 'W' : myGoals === oppGoals ? 'D' : 'L'
          }

          return (
            <div key={match.id}
              className={clsx('card flex items-center gap-3 transition-all',
                isCurrent ? 'border-accent-green' : '')}>
              {/* Week */}
              <div className={clsx('w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold shrink-0',
                isCurrent ? 'bg-accent-green text-pitch-900' : 'bg-pitch-700 text-pitch-400')}>
                P{match.week}
              </div>

              {/* Teams */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 text-sm">
                  <span>{isHome ? game.club.badge : opp?.badge}</span>
                  <span className="font-bold truncate">{isHome ? game.club.shortName : opp?.shortName}</span>
                  <span className="text-pitch-500 mx-1">vs</span>
                  <span>{isHome ? opp?.badge : game.club.badge}</span>
                  <span className="text-pitch-400 truncate">{isHome ? opp?.shortName : game.club.shortName}</span>
                </div>
                <div className="text-xs text-pitch-500 mt-0.5">
                  {isHome ? '🏟️ Kandang' : '✈️ Tandang'} •
                  {match.competition === 'LEAGUE' ? ' Liga' : ' Piala'}
                </div>
              </div>

              {/* Result or upcoming */}
              <div className="shrink-0 text-right">
                {isPlayed && match.report ? (
                  <>
                    <div className="font-black text-lg">{myGoals} – {oppGoals}</div>
                    <div className={clsx('badge text-xs',
                      result === 'W' ? 'bg-accent-green text-pitch-900' :
                      result === 'D' ? 'bg-accent-yellow text-pitch-900' : 'bg-accent-red text-white')}>
                      {result === 'W' ? 'MENANG' : result === 'D' ? 'SERI' : 'KALAH'}
                    </div>
                  </>
                ) : (
                  <div className="text-pitch-500 text-sm">
                    {isCurrent ? '▶ Hari Ini' : 'Mendatang'}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

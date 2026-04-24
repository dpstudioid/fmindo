import { useGameStore, selectGame, selectLeague } from '@/store'
import { sortLeagueTable } from '@/generators/leagueGenerator'
import clsx from 'clsx'

export default function LeaguePage() {
  const game   = useGameStore(selectGame)
  const league = useGameStore(selectLeague)
  if (!game || !league) return null

  const sorted = sortLeagueTable(league.table)

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <h1 className="text-xl font-black mb-4">🏆 Klasemen Liga</h1>

      <div className="card overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[24px_1fr_28px_28px_28px_28px_36px] gap-1 px-3 py-2
          text-xs text-pitch-500 font-bold border-b border-pitch-700">
          <span>#</span>
          <span>Tim</span>
          <span className="text-center">M</span>
          <span className="text-center">M</span>
          <span className="text-center">S</span>
          <span className="text-center">K</span>
          <span className="text-right">Poin</span>
        </div>

        {sorted.map(row => {
          const club = game.allClubs.find(c => c.id === row.clubId)
          const isMe = row.clubId === game.club.id
          const isDanger = row.position > sorted.length - 3  // degradasi zone
          const isPromo  = row.position <= (game.division === 3 ? 3 : game.division === 2 ? 2 : 0)

          return (
            <div key={row.clubId}
              className={clsx(
                'grid grid-cols-[24px_1fr_28px_28px_28px_28px_36px] gap-1 px-3 py-2.5',
                'border-b border-pitch-800 last:border-0 items-center text-sm',
                isMe ? 'bg-pitch-700' : 'hover:bg-pitch-800/50',
                isDanger ? 'border-l-2 border-l-red-700' : '',
                isPromo  ? 'border-l-2 border-l-accent-green' : '',
              )}>
              <span className={clsx('text-xs font-bold',
                row.position <= 3 ? 'text-accent-yellow' : 'text-pitch-500')}>
                {row.position}
              </span>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-base">{club?.badge ?? '⚽'}</span>
                <span className={clsx('truncate text-xs', isMe ? 'font-bold text-accent-green' : 'text-white')}>
                  {club?.name ?? '—'}
                </span>
              </div>
              <span className="text-center text-xs text-pitch-400">{row.played}</span>
              <span className="text-center text-xs text-accent-green">{row.won}</span>
              <span className="text-center text-xs text-accent-yellow">{row.drawn}</span>
              <span className="text-center text-xs text-accent-red">{row.lost}</span>
              <span className={clsx('text-right font-black text-sm', isMe ? 'text-accent-green' : 'text-white')}>
                {row.points}
              </span>
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-3 text-xs text-pitch-400">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 border-l-2 border-l-accent-green" />
          <span>Zona Promosi</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 border-l-2 border-l-red-700" />
          <span>Zona Degradasi</span>
        </div>
      </div>
    </div>
  )
}

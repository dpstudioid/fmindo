import { useNavigate } from 'react-router-dom'
import { useGameStore, selectGame, selectLeague } from '@/store'
import { sortLeagueTable } from '@/generators/leagueGenerator'
import { getClubNextMatch } from '@/generators/scheduleGenerator'
import { formatNumber } from '@/utils/mathUtils'
import { Trophy, TrendingUp, Users, Inbox, Calendar, ChevronRight } from 'lucide-react'
import clsx from 'clsx'

export default function HomePage() {
  const navigate  = useNavigate()
  const game      = useGameStore(selectGame)
  const league    = useGameStore(selectLeague)

  if (!game) return null

  const sorted   = league ? sortLeagueTable(league.table) : []
  const myRow    = sorted.find(r => r.clubId === game.club.id)
  const position = myRow?.position ?? 0

  const nextMatch = getClubNextMatch(game.schedule, game.club.id, game.week, game.season)
  const oppId     = nextMatch ? (nextMatch.homeClubId === game.club.id ? nextMatch.awayClubId : nextMatch.homeClubId) : null
  const opponent  = game.allClubs.find(c => c.id === oppId)
  const isHome    = nextMatch?.homeClubId === game.club.id

  const injured       = game.players.filter(p => p.status.injurySeverity !== 'NONE')
  const avgCondition  = game.players.length
    ? Math.round(game.players.reduce((s, p) => s + p.status.condition, 0) / game.players.length)
    : 0
  const unread        = game.inbox.filter(m => !m.isRead).length
  const recentMatches = game.schedule
    .filter(m => m.isPlayed && (m.homeClubId === game.club.id || m.awayClubId === game.club.id))
    .slice(-5)

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">

      {/* Club header */}
      <div className="flex items-center gap-3">
        <span className="text-4xl">{game.club.badge}</span>
        <div>
          <h1 className="text-xl font-black">{game.club.name}</h1>
          <p className="text-pitch-400 text-sm">
            Musim {game.season} • Pekan {game.week} •
            {game.division === 1 ? ' Liga Premier' : game.division === 2 ? ' Liga Nusantara' : ' Liga Daerah'}
            {game.isTransferWindow && <span className="ml-2 text-accent-green text-xs font-bold">● Transfer Window</span>}
          </p>
        </div>
      </div>

      {/* Next match card */}
      {nextMatch && opponent ? (
        <div className="card border-accent-green/20 bg-gradient-to-br from-pitch-800 to-pitch-900">
          <div className="flex items-center justify-between mb-1">
            <div className="label">Pertandingan Berikutnya</div>
            <div className="text-xs text-pitch-500">Pekan {nextMatch.week} • {isHome ? 'Kandang' : 'Tandang'}</div>
          </div>
          <div className="flex items-center justify-around py-3">
            <div className="text-center">
              <div className="text-3xl mb-1">{game.club.badge}</div>
              <div className="text-xs font-bold">{game.club.shortName}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-black text-pitch-600">vs</div>
              <div className="text-xs text-pitch-500 mt-1">{isHome ? '🏟️' : '✈️'}</div>
            </div>
            <div className="text-center">
              <div className="text-3xl mb-1">{opponent.badge}</div>
              <div className="text-xs font-bold">{opponent.shortName}</div>
            </div>
          </div>
          <button onClick={() => navigate('/game/match')}
            className="btn-primary w-full">
            ▶ Main Sekarang
          </button>
        </div>
      ) : (
        <div className="card text-center text-pitch-500 py-4 text-sm">
          ✅ Tidak ada pertandingan pekan ini — klik tombol <strong>"Lanjut ke Pekan"</strong> di sidebar untuk maju.
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => navigate('/game/league')}
          className="card text-left hover:border-pitch-400 transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <Trophy size={14} className="text-accent-yellow" />
            <span className="label">Klasemen</span>
          </div>
          <div className="text-3xl font-black text-accent-yellow">#{position}</div>
          <div className="text-xs text-pitch-400 mt-1">
            {myRow ? `${myRow.points} poin` : '—'} •
            <span className="text-accent-green"> M{myRow?.won ?? 0}</span>
            <span className="text-accent-yellow"> S{myRow?.drawn ?? 0}</span>
            <span className="text-accent-red"> K{myRow?.lost ?? 0}</span>
          </div>
        </button>

        <button onClick={() => navigate('/game/finance')}
          className="card text-left hover:border-pitch-400 transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={14} className="text-accent-green" />
            <span className="label">Keuangan</span>
          </div>
          <div className={clsx('text-3xl font-black', game.club.finances.balance >= 0 ? 'text-accent-green' : 'text-accent-red')}>
            {formatNumber(game.club.finances.balance)}
          </div>
          <div className="text-xs text-pitch-400 mt-1">
            Gaji: -{formatNumber(game.club.finances.weeklyWage || 0)}/mg
          </div>
        </button>

        <button onClick={() => navigate('/game/squad')}
          className="card text-left hover:border-pitch-400 transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <Users size={14} className="text-blue-400" />
            <span className="label">Squad</span>
          </div>
          <div className={clsx('text-3xl font-black',
            avgCondition >= 75 ? 'text-accent-green' : avgCondition >= 55 ? 'text-accent-yellow' : 'text-accent-red')}>
            {avgCondition}%
          </div>
          <div className="text-xs text-pitch-400 mt-1">
            {injured.length > 0 ? `⚠️ ${injured.length} cedera` : '✅ Semua fit'} •
            Starter: {game.lineup.playerIds.length}/11
          </div>
        </button>

        <button onClick={() => navigate('/game/inbox')}
          className="card text-left hover:border-pitch-400 transition-colors">
          <div className="flex items-center gap-2 mb-1">
            <Inbox size={14} className={unread > 0 ? 'text-accent-red' : 'text-pitch-400'} />
            <span className="label">Inbox</span>
          </div>
          <div className={clsx('text-3xl font-black', unread > 0 ? 'text-accent-red' : 'text-pitch-500')}>
            {unread}
          </div>
          <div className="text-xs text-pitch-400 mt-1">
            {unread > 0 ? `${unread} pesan belum dibaca` : 'Tidak ada pesan baru'}
          </div>
        </button>
      </div>

      {/* Form terkini */}
      {myRow && myRow.form.length > 0 && (
        <div className="card">
          <div className="label mb-3">Form Terkini</div>
          <div className="flex gap-2">
            {myRow.form.map((r, i) => (
              <div key={i} className={clsx('w-9 h-9 rounded-lg flex items-center justify-center text-sm font-black',
                r === 'W' ? 'bg-accent-green text-pitch-900' :
                r === 'D' ? 'bg-accent-yellow text-pitch-900' : 'bg-red-700 text-white')}>
                {r}
              </div>
            ))}
            {Array.from({ length: Math.max(0, 5 - myRow.form.length) }, (_, i) => (
              <div key={`empty-${i}`} className="w-9 h-9 rounded-lg bg-pitch-700 border border-pitch-600" />
            ))}
          </div>
        </div>
      )}

      {/* League table snippet */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <div className="label">Klasemen Liga</div>
          <button onClick={() => navigate('/game/league')} className="text-xs text-pitch-400 hover:text-white flex items-center gap-1">
            Lihat semua <ChevronRight size={12} />
          </button>
        </div>
        <div className="space-y-1">
          {(() => {
            const start = Math.max(0, Math.min(position - 3, sorted.length - 5))
            return sorted.slice(start, start + 5).map(row => {
              const club = game.allClubs.find(c => c.id === row.clubId)
              const isMe = row.clubId === game.club.id
              return (
                <div key={row.clubId}
                  className={clsx('flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm',
                    isMe ? 'bg-pitch-700' : '')}>
                  <span className={clsx('w-5 text-center text-xs font-bold shrink-0',
                    row.position <= 3 ? 'text-accent-yellow' : 'text-pitch-500')}>
                    {row.position}
                  </span>
                  <span className="text-base">{club?.badge ?? '⚽'}</span>
                  <span className={clsx('flex-1 truncate text-xs', isMe ? 'text-accent-green font-bold' : 'text-white')}>
                    {club?.name ?? '—'}
                  </span>
                  <span className={clsx('font-bold text-sm shrink-0', isMe ? 'text-accent-green' : 'text-white')}>
                    {row.points}
                  </span>
                </div>
              )
            })
          })()}
        </div>
      </div>

      {/* Board targets */}
      <div className="card border-pitch-600">
        <div className="label mb-3">🎯 Target Board Musim {game.season}</div>
        <div className="space-y-0">
          {[
            { label: 'Minimum', text: game.boardExpectation.minimum, pos: game.boardExpectation.minPosition },
            { label: 'Target',  text: game.boardExpectation.target,  pos: game.boardExpectation.targetPosition },
            { label: 'Impian',  text: game.boardExpectation.dream,   pos: game.boardExpectation.dreamPosition },
          ].map(({ label, text, pos }) => {
            const achieved = position <= pos
            return (
              <div key={label} className="stat-row text-sm">
                <span className="text-pitch-500">{label}</span>
                <span className="text-pitch-300 flex-1 ml-3 truncate">{text}</span>
                <span className={clsx('text-xs font-bold shrink-0', achieved ? 'text-accent-green' : 'text-pitch-600')}>
                  {achieved ? '✅' : `Top ${pos}`}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card">
        <div className="label mb-3">⚡ Aksi Cepat</div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: '🎤', label: 'Press Conference', to: '/game/press' },
            { icon: '🇮🇩', label: 'Timnas Indonesia', to: '/game/timnas' },
            { icon: '🏆', label: 'Penghargaan', to: '/game/awards' },
            { icon: '📚', label: 'Tutorial & Misi', to: '/game/tutorial' },
            { icon: '✏️', label: 'Edit Klub', to: '/game/club/editor' },
            { icon: '📊', label: 'Statistik', to: '/game/statistics' },
          ].map(({ icon, label, to }) => (
            <button key={to} onClick={() => navigate(to)}
              className="card hover:border-accent-green/50 text-left flex items-center gap-2 py-2 transition-all">
              <span className="text-lg">{icon}</span>
              <span className="text-sm font-semibold text-pitch-200">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Manager reputation */}
      <div className="card bg-pitch-800/50">
        <div className="flex items-center justify-between mb-2">
          <span className="label">👔 Reputasi Manajer</span>
          <span className="text-sm font-bold text-accent-yellow">{game.manager.reputation}/100</span>
        </div>
        <div className="h-2 bg-pitch-700 rounded-full overflow-hidden">
          <div className="h-full bg-accent-yellow rounded-full transition-all" style={{ width: game.manager.reputation + '%' }} />
        </div>
        <div className="flex justify-between mt-2 text-xs text-pitch-500">
          <span>Legacy Score: <span className="text-accent-yellow font-bold">{game.manager.legacyScore.toLocaleString()}</span></span>
          <span>Gelar: <span className="text-accent-yellow font-bold">{game.manager.titleWon}</span></span>
        </div>
      </div>
    </div>
  )
}

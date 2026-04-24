import { useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useGameStore, selectUnreadCount, selectBalance, selectWeek, selectSeason, selectDivision } from '@/store'
import { useWeekAdvance, useToast } from '@/hooks'
import { ToastContainer } from '@/components/ui'
import { formatNumber } from '@/utils/mathUtils'
import {
  Home, Users, Settings2, Calendar, ArrowLeftRight,
  Search, Wallet, Trophy, Building2, Dumbbell,
  Inbox, UserCog, Settings, SkipForward, BarChart2,
} from 'lucide-react'
import clsx from 'clsx'

const NAV_ITEMS = [
  { to: '/game',              icon: Home,           label: 'Beranda',       end: true },
  { to: '/game/squad',        icon: Users,          label: 'Squad' },
  { to: '/game/tactics',      icon: Settings2,      label: 'Taktik' },
  { to: '/game/schedule',     icon: Calendar,       label: 'Jadwal' },
  { to: '/game/transfer',     icon: ArrowLeftRight, label: 'Transfer' },
  { to: '/game/scouting',     icon: Search,         label: 'Scouting' },
  { to: '/game/finance',      icon: Wallet,         label: 'Keuangan' },
  { to: '/game/league',       icon: Trophy,         label: 'Liga' },
  { to: '/game/statistics',   icon: BarChart2,      label: 'Statistik' },
  { to: '/game/training',     icon: Dumbbell,       label: 'Latihan' },
  { to: '/game/staff',        icon: UserCog,        label: 'Staff' },
  { to: '/game/club',         icon: Building2,      label: 'Klub' },
  { to: '/game/awards',       icon: Trophy,         label: 'Penghargaan' },
  { to: '/game/timnas',       icon: Users,          label: 'Timnas' },
  { to: '/game/press',        icon: Inbox,          label: 'Press Conf.' },
  { to: '/game/tutorial',     icon: Settings,       label: 'Tutorial' },
  { to: '/game/inbox',        icon: Inbox,          label: 'Inbox' },
  { to: '/game/settings',     icon: Settings,       label: 'Pengaturan' },
]

const MOBILE_NAV = [
  { to: '/game',          icon: Home,     label: 'Home',  end: true },
  { to: '/game/squad',    icon: Users,    label: 'Squad' },
  { to: '/game/tactics',  icon: Settings2,label: 'Taktik' },
  { to: '/game/league',   icon: Trophy,   label: 'Liga' },
  { to: '/game/inbox',    icon: Inbox,    label: 'Inbox' },
]

export default function GameLayout() {
  const game     = useGameStore(s => s.game)
  const unread   = useGameStore(selectUnreadCount)
  const balance  = useGameStore(selectBalance)
  const week     = useGameStore(selectWeek)
  const season   = useGameStore(selectSeason)
  const division = useGameStore(selectDivision)
  const save     = useGameStore(s => s.save)
  const navigate = useNavigate()

  const { toasts, addToast, removeToast }          = useToast()
  const { isProcessing, lastResult, advanceWeek, clearNotifications } = useWeekAdvance()

  useEffect(() => {
    if (!lastResult) return
    lastResult.notifications.forEach(n => addToast(n.msg, n.type))
    clearNotifications()
    if (lastResult.isSeasonEnd) addToast('🎊 Musim baru dimulai!', 'success', 5000)
  }, [lastResult])

  if (!game) return null

  const divLabel = division === 1 ? 'Liga Premier' : division === 2 ? 'Liga Nusantara' : 'Liga Daerah'

  async function handleAdvance() {
    const result = await advanceWeek()
    if (result) save()
  }

  return (
    <div className="flex h-screen bg-pitch-950 text-white overflow-hidden">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-52 bg-pitch-900 border-r border-pitch-700 shrink-0">
        <div className="p-4 border-b border-pitch-700">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">{game.club.badge}</span>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">{game.club.name}</div>
              <div className="text-xs text-pitch-400">{divLabel}</div>
            </div>
          </div>
          <div className="flex gap-3 mt-2 text-xs">
            <span className="text-accent-yellow font-bold">💰 {formatNumber(balance)}</span>
            <span className="text-pitch-400">S{season} P{week}</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-pitch-700 text-accent-green border-r-2 border-accent-green'
                  : 'text-pitch-300 hover:bg-pitch-800 hover:text-white'
              )}>
              <Icon size={16} />
              <span>{label}</span>
              {label === 'Inbox' && unread > 0 && (
                <span className="ml-auto badge bg-red-600 text-white text-xs">{unread}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-pitch-700 space-y-2">
          <button onClick={handleAdvance} disabled={isProcessing}
            className={clsx('w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-black transition-all',
              isProcessing
                ? 'bg-pitch-700 text-pitch-500 cursor-not-allowed'
                : 'bg-accent-green text-pitch-900 hover:brightness-110 shadow-[0_2px_12px_rgba(34,197,94,0.3)]')}>
            {isProcessing ? '⏳ Memproses...' : <><SkipForward size={14} /> Lanjut ke Pekan {week + 1}</>}
          </button>
          <button onClick={() => save()} className="btn-secondary w-full text-xs py-1.5">
            💾 Simpan Manual
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between px-4 py-2.5 bg-pitch-900 border-b border-pitch-700 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xl">{game.club.badge}</span>
            <div>
              <div className="font-bold text-sm">{game.club.shortName}</div>
              <div className="text-xs text-pitch-400">S{season} P{week}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-accent-yellow font-bold text-sm">{formatNumber(balance)}</span>
            {unread > 0 && (
              <button onClick={() => navigate('/game/inbox')} className="badge bg-red-600 text-white text-xs">{unread}</button>
            )}
            <button onClick={handleAdvance} disabled={isProcessing}
              className={clsx('flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all',
                isProcessing ? 'bg-pitch-700 text-pitch-500' : 'bg-accent-green text-pitch-900')}>
              {isProcessing ? '⏳' : <><SkipForward size={12} /> P{week + 1}</>}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="md:hidden flex bg-pitch-900 border-t border-pitch-700 shrink-0">
          {MOBILE_NAV.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => clsx(
                'flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors relative',
                isActive ? 'text-accent-green' : 'text-pitch-400'
              )}>
              <Icon size={18} />
              <span className="text-[10px]">{label}</span>
              {label === 'Inbox' && unread > 0 && (
                <span className="absolute top-1 right-3 w-2 h-2 bg-red-500 rounded-full" />
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}

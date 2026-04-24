import { useGameStore, selectGame } from '@/store'
import { processInboxChoice } from '@/engine/eventEngine'
import type { InboxMessage } from '@/types'
import clsx from 'clsx'

const CATEGORY_ICON: Record<string, string> = {
  BOARD: '🏛️', PLAYER: '👤', SCOUTING: '🔭',
  TRANSFER: '🔄', SYSTEM: '⚙️', MEDIA: '📰',
}

const PRIORITY_BORDER: Record<string, string> = {
  URGENT: 'border-l-red-500', HIGH: 'border-l-amber-500',
  NORMAL: 'border-l-pitch-600', LOW: 'border-l-pitch-700',
}

const PRIORITY_BADGE: Record<string, string> = {
  URGENT: 'bg-red-900 text-red-200', HIGH: 'bg-amber-900 text-amber-200',
  NORMAL: 'bg-pitch-700 text-pitch-300', LOW: 'bg-pitch-800 text-pitch-500',
}

export default function InboxPage() {
  const game         = useGameStore(selectGame)
  const markRead     = useGameStore(s => s.markInboxRead)
  const resolveInbox = useGameStore(s => s.resolveInbox)

  if (!game) return null

  function handleChoice(msg: InboxMessage, action: string) {
    if (!game) return
    // Process side effects of choice
    const newState = processInboxChoice(game, msg.id, action)
    useGameStore.setState({ game: newState })
    // Mark as resolved
    resolveInbox(msg.id, action)
  }

  const unread = game.inbox.filter(m => !m.isRead).length
  const urgent = game.inbox.filter(m => m.isUrgent && !m.isRead)
  const normal = game.inbox.filter(m => !m.isUrgent)
    .sort((a, b) => (!a.isRead ? -1 : 1) - (!b.isRead ? -1 : 1) || b.week - a.week)

  const allSorted = [...urgent, ...normal.filter(m => !urgent.some(u => u.id === m.id))]

  return (
    <div className="p-4 max-w-2xl mx-auto pb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-black">📬 Inbox</h1>
        <div className="text-sm text-pitch-400">
          {unread > 0 ? (
            <span className="text-accent-red font-bold">{unread} belum dibaca</span>
          ) : (
            <span className="text-accent-green">✅ Semua dibaca</span>
          )}
        </div>
      </div>

      {allSorted.length === 0 && (
        <div className="card text-center py-12">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-pitch-400">Inbox kosong.</p>
          <p className="text-pitch-600 text-sm mt-1">Pesan baru akan muncul seiring berjalannya waktu.</p>
        </div>
      )}

      <div className="space-y-2">
        {allSorted.map(msg => (
          <MessageCard
            key={msg.id}
            msg={msg}
            onRead={() => markRead(msg.id)}
            onChoice={(action) => handleChoice(msg, action)}
          />
        ))}
      </div>
    </div>
  )
}

function MessageCard({
  msg,
  onRead,
  onChoice,
}: {
  msg: InboxMessage
  onRead: () => void
  onChoice: (action: string) => void
}) {
  const hasChoices  = msg.choices.length > 0 && !msg.chosenAction
  const isResolved  = !!msg.chosenAction

  return (
    <div
      onClick={() => !msg.isRead && onRead()}
      className={clsx(
        'card border-l-4 transition-all',
        PRIORITY_BORDER[msg.priority],
        msg.isRead && !hasChoices ? 'opacity-55' : 'cursor-pointer',
        msg.isUrgent && !msg.isRead ? 'bg-red-950/30' : '',
      )}>
      <div className="flex items-start gap-3">
        <span className="text-xl shrink-0 mt-0.5">{CATEGORY_ICON[msg.category] ?? '📩'}</span>
        <div className="flex-1 min-w-0">
          {/* Title row */}
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={clsx('font-bold text-sm', msg.isRead ? 'text-pitch-300' : 'text-white')}>
              {msg.title}
            </span>
            {!msg.isRead && (
              <span className="w-2 h-2 rounded-full bg-accent-green shrink-0" />
            )}
            <span className={clsx('badge text-[10px] ml-auto', PRIORITY_BADGE[msg.priority])}>
              {msg.priority}
            </span>
          </div>

          {/* Body */}
          <p className="text-xs text-pitch-400 leading-relaxed mb-2">{msg.body}</p>

          {/* Meta */}
          <div className="text-xs text-pitch-600">
            Musim {msg.season} • Pekan {msg.week}
            {msg.expiresWeek && !isResolved && (
              <span className="ml-2 text-amber-600">
                Kedaluwarsa: Pekan {msg.expiresWeek}
              </span>
            )}
          </div>

          {/* Choices */}
          {hasChoices && (
            <div className="flex flex-wrap gap-2 mt-3">
              {msg.choices.map(choice => (
                <button
                  key={choice.action}
                  onClick={e => { e.stopPropagation(); onChoice(choice.action) }}
                  className={clsx('text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all',
                    choice.action.startsWith('ACCEPT') || choice.action === 'PLAYER_TALK'
                      ? 'bg-accent-green/10 border-accent-green text-accent-green hover:bg-accent-green/20'
                      : choice.action.startsWith('REJECT') || choice.action === 'IGNORE'
                        ? 'bg-red-900/30 border-red-700 text-red-300 hover:bg-red-900/50'
                        : 'btn-secondary')}>
                  {choice.label}
                </button>
              ))}
            </div>
          )}

          {/* Resolved */}
          {isResolved && (
            <div className="mt-2 text-xs text-pitch-500 italic flex items-center gap-1">
              <span>✅</span>
              <span>
                Direspons: {msg.choices.find(c => c.action === msg.chosenAction)?.label ?? msg.chosenAction}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

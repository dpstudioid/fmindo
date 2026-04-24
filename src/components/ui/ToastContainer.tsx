import type { Toast } from '@/hooks/useToast'
import clsx from 'clsx'

interface Props {
  toasts:       Toast[]
  onRemove:     (id: string) => void
}

const TYPE_STYLES: Record<Toast['type'], string> = {
  success: 'bg-emerald-900 border-emerald-600 text-emerald-100',
  info:    'bg-pitch-800 border-pitch-500 text-pitch-100',
  warning: 'bg-amber-900 border-amber-600 text-amber-100',
  error:   'bg-red-900 border-red-600 text-red-100',
}

const TYPE_ICONS: Record<Toast['type'], string> = {
  success: '✅', info: 'ℹ️', warning: '⚠️', error: '❌',
}

export function ToastContainer({ toasts, onRemove }: Props) {
  if (toasts.length === 0) return null

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-full max-w-sm px-4">
      {toasts.map(toast => (
        <div key={toast.id}
          onClick={() => onRemove(toast.id)}
          className={clsx(
            'flex items-center gap-2 px-4 py-3 rounded-xl border shadow-xl cursor-pointer',
            'animate-slide-up transition-all',
            TYPE_STYLES[toast.type],
          )}>
          <span className="text-base shrink-0">{TYPE_ICONS[toast.type]}</span>
          <span className="text-sm font-semibold flex-1">{toast.message}</span>
        </div>
      ))}
    </div>
  )
}

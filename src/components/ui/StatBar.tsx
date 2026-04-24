import clsx from 'clsx'

interface Props {
  value:   number
  max?:    number
  color?:  string
  height?: string
  showLabel?: boolean
}

export function StatBar({ value, max = 20, color, height = 'h-1.5', showLabel = false }: Props) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))

  const barColor = color ?? (
    pct >= 75 ? 'bg-accent-green' :
    pct >= 50 ? 'bg-accent-yellow' :
    pct >= 30 ? 'bg-orange-500' : 'bg-accent-red'
  )

  return (
    <div className="flex items-center gap-2">
      <div className={clsx('flex-1 bg-pitch-700 rounded-full overflow-hidden', height)}>
        <div
          className={clsx('h-full rounded-full transition-all duration-300', barColor)}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-bold w-6 text-right text-white">{value}</span>
      )}
    </div>
  )
}

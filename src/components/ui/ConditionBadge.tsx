import clsx from 'clsx'

interface Props {
  condition: number
  size?: 'sm' | 'md'
}

export function ConditionBadge({ condition, size = 'sm' }: Props) {
  const color = condition >= 75 ? 'text-accent-green' :
    condition >= 55 ? 'text-accent-yellow' :
    condition >= 35 ? 'text-orange-400' : 'text-accent-red'

  const icon = condition >= 75 ? '💪' : condition >= 55 ? '😐' : condition >= 35 ? '😓' : '😰'

  return (
    <span className={clsx('font-bold', color, size === 'sm' ? 'text-xs' : 'text-sm')}>
      {icon} {condition}%
    </span>
  )
}

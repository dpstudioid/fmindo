export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

export function weightedRandom<T>(items: Array<[T, number]>): T {
  const total = items.reduce((s, [, w]) => s + w, 0)
  let rand = Math.random() * total
  for (const [item, weight] of items) {
    rand -= weight
    if (rand <= 0) return item
  }
  return items[0][0]
}

export function average(nums: number[]): number {
  if (nums.length === 0) return 0
  return nums.reduce((s, v) => s + v, 0) / nums.length
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000)     return `${(n / 1_000).toFixed(0)}K`
  return n.toString()
}

export function formatCurrency(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n)
}

export function pct(val: number, max = 100): number {
  return Math.min(100, Math.max(0, (val / max) * 100))
}

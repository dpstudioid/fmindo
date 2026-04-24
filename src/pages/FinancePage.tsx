import { useGameStore, selectGame } from '@/store'
import { formatNumber } from '@/utils/mathUtils'
import clsx from 'clsx'

export default function FinancePage() {
  const game = useGameStore(selectGame)
  if (!game) return null
  const { finances } = game.club

  const totalWeeklyWage = game.players.reduce((s, p) => s + p.contract.weeklySalary, 0)
    + game.staff.reduce((s, st) => s + st.weeklySalary, 0)

  const rows = [
    { label: 'Balance', value: finances.balance, color: finances.balance >= 0 ? 'text-accent-green' : 'text-accent-red' },
    { label: 'Gaji per pekan', value: -totalWeeklyWage, color: 'text-accent-red' },
    { label: 'Pemasukan musim ini', value: finances.seasonIncome, color: 'text-accent-green' },
    { label: 'Pengeluaran musim ini', value: -finances.seasonExpenditure, color: 'text-accent-red' },
    { label: 'Sponsor / pekan', value: finances.sponsorIncome, color: 'text-pitch-300' },
    { label: 'Merchandise / pekan', value: finances.merchandiseIncome, color: 'text-pitch-300' },
  ]

  const infraItems = [
    { label: 'Stadion', level: game.club.infrastructure.stadiumLevel, maxLevel: 4, cost: [0,80_000,250_000,800_000] },
    { label: 'Training Center', level: game.club.infrastructure.trainingLevel, maxLevel: 4, cost: [0,100_000,300_000,700_000] },
    { label: 'Akademi Muda', level: game.club.infrastructure.academyLevel, maxLevel: 4, cost: [0,50_000,150_000,400_000] },
    { label: 'Fasilitas Medis', level: game.club.infrastructure.medicalLevel, maxLevel: 3, cost: [0,60_000,200_000] },
  ]

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4">
      <h1 className="text-xl font-black">💰 Keuangan</h1>

      {/* Balance card */}
      <div className="card border-accent-green/30">
        <div className="label mb-1">Saldo Saat Ini</div>
        <div className={clsx('text-4xl font-black', finances.balance >= 0 ? 'text-accent-green' : 'text-accent-red')}>
          {formatNumber(finances.balance)}
        </div>
        {finances.debtWeeks > 0 && (
          <div className="mt-2 text-xs text-accent-red">
            ⚠️ Defisit selama {finances.debtWeeks} pekan berturut-turut
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="card">
        <div className="label mb-3">Ringkasan Keuangan</div>
        <div className="space-y-0">
          {rows.map(r => (
            <div key={r.label} className="stat-row text-sm">
              <span className="text-pitch-400">{r.label}</span>
              <span className={clsx('font-bold', r.color)}>
                {r.value >= 0 ? '+' : ''}{formatNumber(r.value)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Gaji pemain */}
      <div className="card">
        <div className="label mb-3">Gaji Pemain Tertinggi</div>
        <div className="space-y-0">
          {[...game.players]
            .sort((a, b) => b.contract.weeklySalary - a.contract.weeklySalary)
            .slice(0, 8)
            .map(p => (
              <div key={p.id} className="stat-row text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-pitch-500 text-xs w-6">{p.position}</span>
                  <span className="truncate">{p.name}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-accent-yellow font-bold">{formatNumber(p.contract.weeklySalary)}/mg</span>
                  <span className="text-pitch-500 text-xs ml-2">{p.contract.contractYears}th</span>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Infrastruktur */}
      <div className="card">
        <div className="label mb-3">Infrastruktur Klub</div>
        <div className="space-y-3">
          {infraItems.map(item => (
            <div key={item.label}>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-pitch-300">{item.label}</span>
                <span className="text-pitch-400">Level {item.level}/{item.maxLevel}</span>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: item.maxLevel }, (_, i) => (
                  <div key={i} className={clsx('h-2 flex-1 rounded-full',
                    i < item.level ? 'bg-accent-green' : 'bg-pitch-700')} />
                ))}
              </div>
              {item.level < item.maxLevel && (
                <div className="text-xs text-pitch-500 mt-1">
                  Upgrade berikutnya: {formatNumber(item.cost[item.level] ?? 0)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* History */}
      {game.financeHistory.length > 0 && (
        <div className="card">
          <div className="label mb-3">Riwayat Saldo (5 terakhir)</div>
          <div className="space-y-0">
            {[...game.financeHistory].slice(-5).reverse().map((h, i) => (
              <div key={i} className="stat-row text-xs">
                <span className="text-pitch-500">S{h.season} P{h.week}</span>
                <div className="flex gap-3">
                  {h.income  > 0 && <span className="text-accent-green">+{formatNumber(h.income)}</span>}
                  {h.expense > 0 && <span className="text-accent-red">-{formatNumber(h.expense)}</span>}
                  <span className="font-bold">{formatNumber(h.balance)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

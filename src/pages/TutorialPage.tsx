import { useState } from 'react'
import { useGameStore, selectGame } from '@/store'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

// ─── TUTORIAL MISSIONS ───────────────────────────────────────────────────────

export interface TutorialMission {
  id: string
  title: string
  description: string
  reward: string
  rewardValue: number
  rewardType: 'BUDGET' | 'MORAL' | 'SCOUT_REPORT'
  isComplete: boolean
  checkFn: (game: NonNullable<ReturnType<typeof selectGame>>) => boolean
}

export const TUTORIAL_MISSIONS: Omit<TutorialMission, 'isComplete'>[] = [
  {
    id: 'set_lineup',
    title: '⚽ Pilih 11 Starter',
    description: 'Buka halaman Squad dan tentukan lineup utama Anda.',
    reward: '+2.000 budget',
    rewardValue: 2000,
    rewardType: 'BUDGET',
    checkFn: (g) => (g.lineup?.playerIds?.length ?? 0) >= 11,
  },
  {
    id: 'first_match',
    title: '🏟️ Main Pertandingan Pertama',
    description: 'Selesaikan pertandingan liga pertama Anda.',
    reward: '+3.000 budget',
    rewardValue: 3000,
    rewardType: 'BUDGET',
    checkFn: (g) => g.schedule.some(m => m.isPlayed && (m.homeClubId === g.club.id || m.awayClubId === g.club.id)),
  },
  {
    id: 'hire_staff',
    title: '👔 Rekrut 1 Staff',
    description: 'Buka halaman Staff dan rekrut anggota pertama tim pelatih Anda.',
    reward: '+5.000 budget',
    rewardValue: 5000,
    rewardType: 'BUDGET',
    checkFn: (g) => g.staff.length >= 1,
  },
  {
    id: 'send_scout',
    title: '🔍 Kirim Scout',
    description: 'Buka halaman Scouting dan kirim scout ke salah satu wilayah Indonesia.',
    reward: 'Laporan scout gratis',
    rewardValue: 0,
    rewardType: 'SCOUT_REPORT',
    checkFn: (g) => g.scoutMissions.length >= 1 || g.scoutReports.length >= 1,
  },
  {
    id: 'extend_contract',
    title: '📋 Perpanjang 1 Kontrak',
    description: 'Perpanjang kontrak salah satu pemain Anda di halaman Squad.',
    reward: 'Moral tim +0.5',
    rewardValue: 0.5,
    rewardType: 'MORAL',
    checkFn: (g) => g.transferHistory.some(t => t.type === 'FREE' && t.toClubId === g.club.id),
  },
  {
    id: 'complete_season',
    title: '🎊 Selesaikan Musim Pertama',
    description: 'Mainkan sampai akhir musim 1 dan lihat hasilnya.',
    reward: '+10.000 budget + unlock transfer market penuh',
    rewardValue: 10000,
    rewardType: 'BUDGET',
    checkFn: (g) => g.seasonHistory.length >= 1,
  },
]

// ─── TOOLTIP CONTENT ──────────────────────────────────────────────────────────

const PAGE_TIPS: Record<string, { title: string; tips: string[] }> = {
  '/game': {
    title: 'Dashboard',
    tips: [
      'Dashboard menampilkan semua informasi penting dalam satu layar.',
      'Pertandingan berikutnya, kondisi tim, klasemen, dan inbox ada di sini.',
      'Gunakan tombol "Lanjut ke Pekan" untuk memajukan waktu.',
      'Saldo keuangan selalu terlihat di sidebar.',
    ],
  },
  '/game/squad': {
    title: 'Manajemen Squad',
    tips: [
      'Klik pemain untuk melihat detail skill dan statistik lengkap.',
      'Drag & drop posisi pemain di lineup visual.',
      'Pemain dengan kondisi merah (<50%) sebaiknya diistirahatkan.',
      'Pemain muda (U-21) berkembang lebih cepat jika sering dimainkan.',
    ],
  },
  '/game/tactics': {
    title: 'Taktik & Formasi',
    tips: [
      'Pilih formasi sesuai kekuatan squad Anda.',
      'Mentality "Menyerang" meningkatkan attack rating tapi melemahkan defense.',
      'Terlalu sering ganti formasi mengurangi performa -10% di match pertama.',
      'Tactic Clash: High Press lemah vs Direct Play!',
    ],
  },
  '/game/training': {
    title: 'Sistem Latihan',
    tips: [
      'Pilih 1 program latihan tim per pekan.',
      'Intensitas KERAS: XP ×1.5 tapi kondisi cost ×2.',
      'Latihan individual butuh fasilitas training center yang lebih baik.',
      'Rest Week memulihkan kondisi +20% dan moral +0.5.',
    ],
  },
  '/game/transfer': {
    title: 'Transfer Market',
    tips: [
      'Transfer window hanya buka di awal musim dan mid-season.',
      'Di luar window, hanya bisa rekrut free agent.',
      'CPU juga ikut bid untuk pemain yang sama!',
      'Pemain dengan kontrak <1 musim nilainya turun -30%.',
    ],
  },
  '/game/finance': {
    title: 'Keuangan',
    tips: [
      'Gaji dibayar otomatis setiap pekan.',
      'Tingkatkan stadion untuk menambah pendapatan tiket.',
      'Sponsor berbeda tergantung reputasi klub Anda.',
      'Jaga saldo tetap positif — defisit bisa berujung pemecatan!',
    ],
  },
  '/game/scouting': {
    title: 'Scouting',
    tips: [
      'Papua dan Maluku punya peluang wonderkid tertinggi (20%)!',
      'Scout level lebih tinggi = laporan lebih akurat.',
      'Scouting membutuhkan waktu 2-5 pekan tergantung wilayah.',
      'Scout yang sudah ada di daftar pool bisa langsung ditawari kontrak.',
    ],
  },
}

// ─── TUTORIAL PAGE ────────────────────────────────────────────────────────────

export default function TutorialPage() {
  const navigate = useNavigate()
  const game     = useGameStore(selectGame)
  const update   = useGameStore(s => s.updateGame)
  const [claimedMissions, setClaimedMissions] = useState<Set<string>>(new Set())

  if (!game) return null

  const missions = TUTORIAL_MISSIONS.map(m => ({
    ...m,
    isComplete: m.checkFn(game),
  }))

  const completedCount = missions.filter(m => m.isComplete).length
  const progress = (completedCount / missions.length) * 100

  function claimReward(mission: typeof missions[0]) {
    if (!mission.isComplete || claimedMissions.has(mission.id)) return

    update(s => {
      let newState = { ...s }
      if (mission.rewardType === 'BUDGET') {
        newState = {
          ...newState,
          club: {
            ...newState.club,
            finances: {
              ...newState.club.finances,
              balance: newState.club.finances.balance + mission.rewardValue,
            },
          },
        }
      } else if (mission.rewardType === 'MORAL') {
        newState = {
          ...newState,
          players: newState.players.map(p => ({
            ...p,
            status: {
              ...p.status,
              moral: Math.min(10, p.status.moral + mission.rewardValue),
            },
          })),
        }
      }
      return newState
    })

    setClaimedMissions(prev => new Set([...prev, mission.id]))
  }

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">
      <h1 className="text-xl font-black">📚 Tutorial & Misi</h1>

      {/* Progress bar */}
      <div className="card">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-semibold">Misi Musim 1</span>
          <span className="text-sm text-pitch-400">{completedCount}/{missions.length}</span>
        </div>
        <div className="h-2 bg-pitch-700 rounded-full overflow-hidden mb-2">
          <div
            className="h-full bg-accent-green rounded-full transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
        {completedCount === missions.length && (
          <div className="text-center text-accent-green font-bold text-sm animate-pulse">
            🎊 Semua misi selesai! Anda siap menjadi manajer profesional!
          </div>
        )}
      </div>

      {/* Mission list */}
      <div className="space-y-2">
        {missions.map(mission => {
          const claimed = claimedMissions.has(mission.id)
          return (
            <div key={mission.id}
              className={clsx('card transition-all', {
                'border-accent-green/40 bg-accent-green/5': mission.isComplete && !claimed,
                'border-pitch-600 opacity-60': claimed,
                'border-pitch-700': !mission.isComplete,
              })}>
              <div className="flex items-start gap-3">
                <span className={clsx('text-xl shrink-0 mt-0.5', {
                  'grayscale': !mission.isComplete,
                })}>
                  {claimed ? '✅' : mission.isComplete ? '🎯' : '⭕'}
                </span>
                <div className="flex-1">
                  <div className={clsx('font-bold text-sm', {
                    'text-accent-green': mission.isComplete && !claimed,
                    'text-pitch-400': claimed,
                  })}>
                    {mission.title}
                  </div>
                  <div className="text-xs text-pitch-400 mt-0.5">{mission.description}</div>
                  <div className="text-xs text-accent-yellow mt-1">🎁 {mission.reward}</div>
                </div>
                {mission.isComplete && !claimed && (
                  <button
                    onClick={() => claimReward(mission)}
                    className="btn-primary text-xs px-3 py-1.5 shrink-0"
                  >
                    Klaim
                  </button>
                )}
                {claimed && (
                  <span className="text-pitch-500 text-xs shrink-0">Diklaim</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Page tips */}
      <div className="card">
        <div className="label mb-3">💡 Tips per Halaman</div>
        <div className="space-y-3">
          {Object.entries(PAGE_TIPS).map(([path, info]) => (
            <div key={path}>
              <button
                onClick={() => navigate(path)}
                className="font-semibold text-sm text-accent-green hover:underline"
              >
                → {info.title}
              </button>
              <ul className="mt-1 space-y-0.5">
                {info.tips.slice(0, 2).map((tip, i) => (
                  <li key={i} className="text-xs text-pitch-400 pl-3 border-l border-pitch-700">
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Feature unlock guide */}
      <div className="card">
        <div className="label mb-3">🔓 Fitur yang Terbuka per Divisi</div>
        <div className="space-y-2">
          {[
            { label: 'Musim 1', features: ['Squad', 'Taktik', 'Jadwal', 'Liga', 'Transfer dasar'], color: 'text-accent-green' },
            { label: 'Musim 2', features: ['Staff market penuh', 'Scouting advanced', 'Heat map'], color: 'text-accent-yellow' },
            { label: 'Divisi 2', features: ['Piala Nusantara', 'Statistik advanced', 'Loan system'], color: 'text-accent-blue' },
            { label: 'Divisi 1', features: ['Piala Super', 'Timnas', 'Reputasi internasional'], color: 'text-accent-yellow' },
          ].map(row => (
            <div key={row.label}>
              <div className={clsx('text-xs font-bold mb-1', row.color)}>{row.label}</div>
              <div className="flex flex-wrap gap-1">
                {row.features.map(f => (
                  <span key={f} className="text-xs bg-pitch-800 text-pitch-300 px-2 py-0.5 rounded">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick start guide */}
      <div className="card bg-pitch-800/50">
        <div className="label mb-2">🚀 Panduan Cepat Musim Pertama</div>
        <ol className="space-y-2 text-xs text-pitch-300">
          {[
            'Atur lineup di Squad (minimal 11 pemain)',
            'Pilih formasi dan taktik yang sesuai squad',
            'Set latihan tim mingguan',
            'Kirim scout ke Papua/Maluku untuk cari wonderkid',
            'Rekrut 1-2 staff (Fitness Coach sangat direkomendasikan)',
            'Lanjutkan pekan demi pekan dengan menekan "Lanjut Pekan"',
            'Pantau inbox — banyak keputusan penting di sana!',
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-accent-green shrink-0">{i + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

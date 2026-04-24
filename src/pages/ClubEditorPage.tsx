import { useState } from 'react'
import { useGameStore, selectGame } from '@/store'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

const BADGES = [
  '⚽', '🦅', '🦁', '🐯', '🦊', '🐘', '🦏', '🦎', '🐉', '🦅',
  '🌟', '⭐', '💫', '🏆', '🛡️', '⚡', '🔥', '🌊', '🏔️', '🌴',
  '🦜', '🦚', '🦋', '🦈', '🐬', '🦩', '🐦', '🌺', '🌸', '💎',
  '🎯', '🎪', '🎨', '🏅', '🎖️',
]

const PHILOSOPHIES = [
  { value: 'AKADEMI_FIRST', label: 'Akademi First', desc: 'Min 6/11 starter dari akademi. XP akademi +30%.' },
  { value: 'BIG_SPENDING', label: 'Big Spending', desc: 'Min 40% budget digunakan transfer. Board lebih sabar.' },
  { value: 'LOKAL_PRIDE', label: 'Lokal Pride', desc: 'Hanya rekrut dari wilayah sendiri. Fanatisme suporter tinggi.' },
  { value: 'TOTAL_FOOTBALL', label: 'Total Football', desc: 'Min 5 pemain versatile. Ganti formasi tanpa penalti.' },
  { value: 'DEFENSIVE_FORTRESS', label: 'Defensive Fortress', desc: 'Defense rating +5% permanen. Suporter kurang terhibur.' },
  { value: 'COUNTER_ATTACK', label: 'Counter Attack', desc: 'Counter tactic clash +5%. Tidak efektif vs tim bertahan.' },
  { value: 'STAR_SYSTEM', label: 'Star System', desc: '1 marquee player wajib. Marquee +10% performa.' },
  { value: 'BALANCED', label: 'Balanced Pragmatic', desc: 'Kebebasan penuh. Tidak ada bonus atau penalti.' },
]

const JERSEY_COLORS = [
  '#22c55e', '#3b82f6', '#ef4444', '#eab308', '#f97316',
  '#8b5cf6', '#ec4899', '#06b6d4', '#ffffff', '#000000',
  '#1e3a1e', '#1e3a8a', '#7c2d12', '#1e293b', '#374151',
]

export default function ClubEditorPage() {
  const navigate = useNavigate()
  const game     = useGameStore(selectGame)
  const update   = useGameStore(s => s.updateGame)

  const [tab, setTab] = useState<'identity' | 'colors' | 'stadium' | 'philosophy'>('identity')

  const [name, setName]           = useState(game?.club.name ?? '')
  const [shortName, setShortName] = useState(game?.club.shortName ?? '')
  const [city, setCity]           = useState(game?.club.city ?? '')
  const [motto, setMotto]         = useState(game?.club.motto ?? '')
  const [badge, setBadge]         = useState(game?.club.badge ?? '⚽')
  const [colorPrimary, setColorPrimary]     = useState(game?.club.colorPrimary ?? '#22c55e')
  const [colorSecondary, setColorSecondary] = useState(game?.club.colorSecondary ?? '#111811')
  const [stadiumName, setStadiumName] = useState(game?.club.infrastructure.stadiumName ?? '')
  const [philosophy, setPhilosophy]   = useState(game?.club.philosophy ?? 'BALANCED')

  const [saved, setSaved] = useState(false)

  if (!game) return null

  function handleSave() {
    update(s => ({
      ...s,
      club: {
        ...s.club,
        name: name || s.club.name,
        shortName: shortName || s.club.shortName,
        city: city || s.club.city,
        motto: motto || s.club.motto,
        badge,
        colorPrimary,
        colorSecondary,
        philosophy,
        infrastructure: {
          ...s.club.infrastructure,
          stadiumName: stadiumName || s.club.infrastructure.stadiumName,
        },
      },
    }))
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">
      <h1 className="text-xl font-black">✏️ Editor Klub</h1>

      {/* Preview */}
      <div className="card text-center py-4">
        <div
          className="text-5xl mb-2 inline-flex w-16 h-16 items-center justify-center rounded-xl"
          style={{ background: colorPrimary + '22', border: `2px solid ${colorPrimary}` }}
        >
          {badge}
        </div>
        <div className="font-black text-lg" style={{ color: colorPrimary }}>{name || game.club.name}</div>
        <div className="text-pitch-400 text-sm">{city || game.club.city}</div>
        <div className="text-pitch-500 text-xs italic">"{motto || game.club.motto}"</div>
        <div className="flex gap-2 justify-center mt-2">
          <span className="text-xs px-2 py-0.5 rounded" style={{ background: colorPrimary, color: '#000' }}>Home</span>
          <span className="text-xs px-2 py-0.5 rounded" style={{ background: colorSecondary, border: `1px solid ${colorPrimary}`, color: colorPrimary }}>Away</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-pitch-800 rounded-xl p-1">
        {(['identity', 'colors', 'stadium', 'philosophy'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={clsx('flex-1 text-xs py-1.5 rounded-lg transition-colors capitalize font-semibold', {
              'bg-pitch-700 text-white': tab === t,
              'text-pitch-400 hover:text-white': tab !== t,
            })}>
            {t === 'identity' ? '🏟️ Identitas' : t === 'colors' ? '🎨 Warna' : t === 'stadium' ? '⚽ Stadion' : '📋 Filosofi'}
          </button>
        ))}
      </div>

      {/* Identity tab */}
      {tab === 'identity' && (
        <div className="space-y-3">
          <div>
            <label className="label mb-1 block">Nama Klub</label>
            <input value={name} onChange={e => setName(e.target.value)} className="input w-full" maxLength={40} />
          </div>
          <div>
            <label className="label mb-1 block">Nama Singkat (3-5 karakter)</label>
            <input value={shortName} onChange={e => setShortName(e.target.value.toUpperCase())} className="input w-full" maxLength={5} />
          </div>
          <div>
            <label className="label mb-1 block">Kota Asal</label>
            <input value={city} onChange={e => setCity(e.target.value)} className="input w-full" maxLength={30} />
          </div>
          <div>
            <label className="label mb-1 block">Motto Klub</label>
            <input value={motto} onChange={e => setMotto(e.target.value)} className="input w-full" maxLength={60} placeholder="Contoh: Kami Lahir untuk Menang!" />
          </div>
          <div>
            <label className="label mb-2 block">Badge / Emblem</label>
            <div className="grid grid-cols-7 gap-2">
              {BADGES.map(b => (
                <button key={b} onClick={() => setBadge(b)}
                  className={clsx('text-2xl h-10 w-10 rounded-lg flex items-center justify-center transition-all', {
                    'bg-accent-green/20 border-2 border-accent-green scale-110': badge === b,
                    'bg-pitch-700 hover:bg-pitch-600': badge !== b,
                  })}>
                  {b}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Colors tab */}
      {tab === 'colors' && (
        <div className="space-y-4">
          <div>
            <label className="label mb-2 block">Warna Primer (Jersey Home)</label>
            <div className="grid grid-cols-5 gap-2 mb-2">
              {JERSEY_COLORS.map(c => (
                <button key={c} onClick={() => setColorPrimary(c)}
                  className={clsx('h-10 rounded-lg border-2 transition-all', {
                    'border-white scale-110': colorPrimary === c,
                    'border-transparent': colorPrimary !== c,
                  })}
                  style={{ background: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input type="color" value={colorPrimary} onChange={e => setColorPrimary(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border-0" />
              <span className="text-sm text-pitch-400">Custom: {colorPrimary}</span>
            </div>
          </div>

          <div>
            <label className="label mb-2 block">Warna Sekunder (Jersey Away)</label>
            <div className="grid grid-cols-5 gap-2 mb-2">
              {JERSEY_COLORS.map(c => (
                <button key={c} onClick={() => setColorSecondary(c)}
                  className={clsx('h-10 rounded-lg border-2 transition-all', {
                    'border-white scale-110': colorSecondary === c,
                    'border-transparent': colorSecondary !== c,
                  })}
                  style={{ background: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input type="color" value={colorSecondary} onChange={e => setColorSecondary(e.target.value)}
                className="w-10 h-10 rounded cursor-pointer border-0" />
              <span className="text-sm text-pitch-400">Custom: {colorSecondary}</span>
            </div>
          </div>
        </div>
      )}

      {/* Stadium tab */}
      {tab === 'stadium' && (
        <div className="space-y-3">
          <div>
            <label className="label mb-1 block">Nama Stadion</label>
            <input value={stadiumName} onChange={e => setStadiumName(e.target.value)} className="input w-full" maxLength={50} placeholder="Contoh: Stadion Gelora Nusantara" />
          </div>
          <div className="card bg-pitch-800/50">
            <div className="label mb-2">Infrastruktur Saat Ini</div>
            <div className="space-y-2 text-sm">
              <div className="stat-row">
                <span className="text-pitch-400">Level Stadion</span>
                <span>{game.club.infrastructure.stadiumLevel}</span>
              </div>
              <div className="stat-row">
                <span className="text-pitch-400">Kapasitas</span>
                <span>{game.club.infrastructure.stadiumCapacity.toLocaleString()} penonton</span>
              </div>
              <div className="stat-row">
                <span className="text-pitch-400">Training Center</span>
                <span>Level {game.club.infrastructure.trainingCenterLevel}</span>
              </div>
              <div className="stat-row">
                <span className="text-pitch-400">Akademi</span>
                <span>Level {game.club.infrastructure.academyLevel}</span>
              </div>
              <div className="stat-row">
                <span className="text-pitch-400">Fasilitas Medis</span>
                <span>Level {game.club.infrastructure.medicalLevel}</span>
              </div>
            </div>
            <p className="text-xs text-pitch-500 mt-2">Upgrade infrastruktur tersedia di halaman Keuangan.</p>
          </div>
        </div>
      )}

      {/* Philosophy tab */}
      {tab === 'philosophy' && (
        <div className="space-y-2">
          <p className="text-xs text-pitch-400 mb-2">Filosofi menentukan bonus & penalti permanen untuk klub Anda.</p>
          {PHILOSOPHIES.map(p => (
            <button key={p.value} onClick={() => setPhilosophy(p.value)}
              className={clsx('w-full text-left card transition-all', {
                'border-accent-green bg-accent-green/10': philosophy === p.value,
                'hover:border-pitch-500': philosophy !== p.value,
              })}>
              <div className="flex items-start gap-2">
                <span className={clsx('w-4 h-4 rounded-full border-2 shrink-0 mt-0.5 transition-colors', {
                  'border-accent-green bg-accent-green': philosophy === p.value,
                  'border-pitch-500': philosophy !== p.value,
                })} />
                <div>
                  <div className="font-bold text-sm">{p.label}</div>
                  <div className="text-xs text-pitch-400 mt-0.5">{p.desc}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Save button */}
      <button
        onClick={handleSave}
        className={clsx('btn-primary w-full text-sm transition-all', {
          'bg-accent-green': !saved,
          'bg-blue-600': saved,
        })}
      >
        {saved ? '✅ Perubahan Tersimpan!' : '💾 Simpan Perubahan'}
      </button>

      <button onClick={() => navigate('/game/club')} className="btn-secondary w-full text-sm">
        ← Kembali ke Profil Klub
      </button>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useGameStore } from '@/store'
import { getAllSaveMetas, loadGame as loadSave } from '@/utils/saveSystem'
import type { NewGameSetup } from '@/types'
import { ArrowLeft } from 'lucide-react'
import clsx from 'clsx'

const BADGES   = ['⚽','🦁','🦅','🐯','⭐','🔥','💎','🏆','🦊','🐺','🦈','🐉']
const CITIES   = ['Jakarta','Bandung','Surabaya','Medan','Makassar','Yogyakarta','Malang','Semarang','Sorong','Jayapura','Manado','Balikpapan','Pontianak','Denpasar','Ambon']
const COLORS   = ['#22c55e','#3b82f6','#ef4444','#eab308','#8b5cf6','#f97316','#06b6d4','#ec4899','#ffffff','#000000']
const PHILOSOPHIES = [
  { key: 'BALANCED',          label: '⚖️ Balanced — Fleksibel, tidak ada aturan kaku' },
  { key: 'AKADEMI_FIRST',     label: '🌱 Akademi First — Utamakan pemain akademi' },
  { key: 'BIG_SPENDING',      label: '💰 Big Spending — Beli yang terbaik, menang sekarang' },
  { key: 'LOKAL_PRIDE',       label: '🗺️ Lokal Pride — Hanya rekrut pemain dari wilayah sendiri' },
  { key: 'DEFENSIVE_FORTRESS',label: '🛡️ Defensive Fortress — Pertahanan solid dulu' },
  { key: 'COUNTER_ATTACK',    label: '⚡ Counter Attack — Serang balik cepat' },
  { key: 'TOTAL_FOOTBALL',    label: '⚽ Total Football — Semua pemain harus versatile' },
  { key: 'STAR_SYSTEM',       label: '🌟 Star System — Bangun tim di sekitar 1 bintang' },
]
const DIFFICULTIES = [
  { key: 'EASY',   label: 'Santai',  desc: 'Budget lebih, CPU lebih lemah' },
  { key: 'NORMAL', label: 'Normal',  desc: 'Pengalaman standar' },
  { key: 'HARD',   label: 'Keras',   desc: 'CPU agresif, board tidak sabar' },
  { key: 'LEGEND', label: 'Legenda', desc: 'Budget ketat, tantangan maksimal' },
]

export default function SaveSelect() {
  const navigate       = useNavigate()
  const [params]       = useSearchParams()
  const mode           = params.get('mode') ?? 'load'
  const { newGame, loadGame } = useGameStore()

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
  const [step, setStep]       = useState<'slot' | 'form'>('slot')
  const [form, setForm]       = useState<Partial<NewGameSetup>>({
    managerName: 'Manajer',
    clubName:    'FC Nusantara',
    clubShortName:'FCN',
    clubCity:    'Jakarta',
    clubRegion:  'jabodetabek',
    clubBadge:   '⚽',
    clubColorPrimary:   '#22c55e',
    clubColorSecondary: '#ffffff',
    clubMotto:   'Berjuang Tanpa Henti',
    clubPhilosophy: 'BALANCED',
    difficulty:  'NORMAL',
  })

  const metas = getAllSaveMetas()

  function handleSlotSelect(slot: number) {
    setSelectedSlot(slot)
    if (mode === 'new') setStep('form')
    else {
      const ok = loadGame(slot)
      if (ok) navigate('/game')
    }
  }

  function handleStartGame() {
    if (!selectedSlot) return
    newGame(form as NewGameSetup, selectedSlot)
    navigate('/game')
  }

  function updateCity(city: string) {
    const regionMap: Record<string, string> = {
      Jakarta: 'jabodetabek', Bandung: 'jawa', Surabaya: 'jawa',
      Medan: 'sumatera', Makassar: 'sulawesi', Yogyakarta: 'jawa',
      Malang: 'jawa', Semarang: 'jawa', Sorong: 'maluku_papua',
      Jayapura: 'maluku_papua', Manado: 'sulawesi', Balikpapan: 'kalimantan',
      Pontianak: 'kalimantan', Denpasar: 'bali_ntt', Ambon: 'maluku_papua',
    }
    setForm(f => ({ ...f, clubCity: city, clubRegion: regionMap[city] ?? 'jawa' }))
  }

  // ── SLOT SELECTION ─────────────────────────────────────────────────────────
  if (step === 'slot') return (
    <div className="min-h-screen bg-pitch-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-pitch-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft size={16} /> Kembali
        </button>

        <h2 className="text-xl font-bold mb-1">
          {mode === 'new' ? '🆕 Pilih Slot Save' : '📂 Pilih Save untuk Dilanjutkan'}
        </h2>
        <p className="text-pitch-400 text-sm mb-6">
          {mode === 'new' ? 'Pilih slot untuk memulai karier baru' : 'Pilih save yang ingin dilanjutkan'}
        </p>

        <div className="flex flex-col gap-3">
          {metas.map(meta => (
            <button key={meta.slot}
              onClick={() => handleSlotSelect(meta.slot)}
              disabled={mode === 'load' && meta.isEmpty}
              className={clsx(
                'card text-left transition-all hover:border-accent-green/50',
                mode === 'load' && meta.isEmpty ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
              )}>
              {meta.isEmpty ? (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-pitch-700 flex items-center justify-center text-pitch-400">
                    {meta.slot}
                  </div>
                  <span className="text-pitch-400">
                    {mode === 'new' ? 'Slot Kosong — Mulai di Sini' : 'Slot Kosong'}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-pitch-700 flex items-center justify-center text-2xl">
                    {meta.badge}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold truncate">{meta.clubName}</div>
                    <div className="text-xs text-pitch-400">
                      Div {meta.division} • Musim {meta.season} Pekan {meta.week} • Posisi #{meta.position}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-accent-yellow text-sm font-bold">{(meta.budget/1000).toFixed(0)}K</div>
                    <div className="text-xs text-pitch-500">{new Date(meta.savedAt).toLocaleDateString('id-ID')}</div>
                  </div>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  // ── NEW GAME FORM ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-pitch-950 p-4">
      <div className="max-w-lg mx-auto">
        <button onClick={() => setStep('slot')} className="flex items-center gap-2 text-pitch-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft size={16} /> Kembali
        </button>

        <h2 className="text-xl font-bold mb-6">⚙️ Setup Karier Baru</h2>

        <div className="flex flex-col gap-5">
          {/* Manager name */}
          <div>
            <label className="label mb-2 block">Nama Manajer</label>
            <input className="input w-full" value={form.managerName}
              onChange={e => setForm(f => ({ ...f, managerName: e.target.value }))}
              placeholder="Nama kamu..." maxLength={30} />
          </div>

          {/* Club name */}
          <div>
            <label className="label mb-2 block">Nama Klub</label>
            <div className="flex gap-2">
              <input className="input flex-1" value={form.clubName}
                onChange={e => setForm(f => ({ ...f, clubName: e.target.value }))}
                placeholder="FC Nusantara..." maxLength={30} />
              <input className="input w-16 text-center uppercase" value={form.clubShortName}
                onChange={e => setForm(f => ({ ...f, clubShortName: e.target.value.toUpperCase().slice(0,3) }))}
                placeholder="FCN" maxLength={3} />
            </div>
          </div>

          {/* Kota */}
          <div>
            <label className="label mb-2 block">Kota Asal</label>
            <select className="input w-full" value={form.clubCity}
              onChange={e => updateCity(e.target.value)}>
              {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Badge */}
          <div>
            <label className="label mb-2 block">Badge Klub</label>
            <div className="flex flex-wrap gap-2">
              {BADGES.map(b => (
                <button key={b} onClick={() => setForm(f => ({ ...f, clubBadge: b }))}
                  className={clsx('text-2xl p-2 rounded-lg border transition-all',
                    form.clubBadge === b ? 'border-accent-green bg-pitch-700' : 'border-pitch-600 bg-pitch-800 hover:border-pitch-400')}>
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Warna */}
          <div>
            <label className="label mb-2 block">Warna Jersey</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map(c => (
                <button key={c} onClick={() => setForm(f => ({ ...f, clubColorPrimary: c }))}
                  style={{ backgroundColor: c }}
                  className={clsx('w-8 h-8 rounded-full border-2 transition-all',
                    form.clubColorPrimary === c ? 'border-white scale-125' : 'border-transparent')}>
                </button>
              ))}
            </div>
          </div>

          {/* Filosofi */}
          <div>
            <label className="label mb-2 block">Filosofi Klub</label>
            <div className="flex flex-col gap-2">
              {PHILOSOPHIES.map(p => (
                <button key={p.key} onClick={() => setForm(f => ({ ...f, clubPhilosophy: p.key }))}
                  className={clsx('card text-left text-sm py-2 transition-all',
                    form.clubPhilosophy === p.key ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Motto */}
          <div>
            <label className="label mb-2 block">Motto Klub</label>
            <input className="input w-full" value={form.clubMotto}
              onChange={e => setForm(f => ({ ...f, clubMotto: e.target.value }))}
              placeholder="Berjuang Tanpa Henti..." maxLength={50} />
          </div>

          {/* Difficulty */}
          <div>
            <label className="label mb-2 block">Tingkat Kesulitan</label>
            <div className="grid grid-cols-2 gap-2">
              {DIFFICULTIES.map(d => (
                <button key={d.key} onClick={() => setForm(f => ({ ...f, difficulty: d.key as NewGameSetup['difficulty'] }))}
                  className={clsx('card text-left py-2 transition-all',
                    form.difficulty === d.key ? 'border-accent-green' : 'hover:border-pitch-400')}>
                  <div className="font-bold text-sm">{d.label}</div>
                  <div className="text-xs text-pitch-400 mt-0.5">{d.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="card border-pitch-500 flex items-center gap-4">
            <div className="text-4xl">{form.clubBadge}</div>
            <div>
              <div className="font-black text-lg" style={{ color: form.clubColorPrimary }}>
                {form.clubName || 'Nama Klub'}
              </div>
              <div className="text-pitch-400 text-sm">{form.clubCity} • Divisi 3</div>
              <div className="text-pitch-500 text-xs italic">"{form.clubMotto}"</div>
            </div>
          </div>

          <button onClick={handleStartGame} className="btn-primary py-4 text-lg">
            🏟️ Mulai Karier!
          </button>
        </div>
      </div>
    </div>
  )
}

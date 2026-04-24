import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore, selectSettings } from '@/store'
import { exportSave, importSave, getStorageUsage } from '@/utils/saveSystem'
import { formatNumber } from '@/utils/mathUtils'
import type { GameSettings } from '@/types'

export default function SettingsPage() {
  const navigate       = useNavigate()
  const settings       = useGameStore(selectSettings)
  const update         = useGameStore(s => s.updateSettings)
  const saveSlot       = useGameStore(s => s.saveSlot)
  const game           = useGameStore(s => s.game)
  const fileRef        = useRef<HTMLInputElement>(null)
  const [importStatus, setImportStatus] = useState<string | null>(null)

  const usage = getStorageUsage()

  function toggle(key: keyof GameSettings) {
    update({ [key]: !settings[key] })
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportStatus('Mengimpor...')
    const ok = await importSave(file, saveSlot)
    if (ok) {
      setImportStatus('✅ Import berhasil! Muat ulang halaman untuk memulai.')
    } else {
      setImportStatus('❌ File tidak valid atau rusak.')
    }
    if (fileRef.current) fileRef.current.value = ''
    setTimeout(() => setImportStatus(null), 4000)
  }

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-5">
      <h1 className="text-xl font-black">⚙️ Pengaturan</h1>

      {/* Gameplay */}
      <section>
        <div className="label mb-3">Gameplay</div>
        <div className="card space-y-3">
          {[
            { key: 'autoSave',        label: 'Auto-save',              desc: 'Simpan otomatis setelah pertandingan' },
            { key: 'toastNotifications', label: 'Notifikasi Toast',   desc: 'Tampilkan notifikasi singkat' },
            { key: 'subSuggestions',  label: 'Saran Substitusi',       desc: 'Saran ganti pemain dari asisten' },
            { key: 'tacticWarnings',  label: 'Peringatan Taktik',      desc: 'Notifikasi jika formasi tidak optimal' },
            { key: 'animations',      label: 'Animasi',                desc: 'Efek transisi dan animasi UI' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">{label}</div>
                <div className="text-xs text-pitch-400">{desc}</div>
              </div>
              <button onClick={() => toggle(key as keyof GameSettings)}
                className={`relative w-11 h-6 rounded-full transition-colors ${settings[key as keyof GameSettings] ? 'bg-accent-green' : 'bg-pitch-600'}`}>
                <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings[key as keyof GameSettings] ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Match speed */}
      <section>
        <div className="label mb-3">Kecepatan Match Default</div>
        <div className="grid grid-cols-4 gap-2">
          {(['SLOW','NORMAL','FAST','INSTANT'] as const).map(s => (
            <button key={s} onClick={() => update({ matchSpeed: s })}
              className={`card text-center py-2 text-xs transition-all ${settings.matchSpeed === s ? 'border-accent-green text-accent-green' : 'hover:border-pitch-400'}`}>
              {s === 'SLOW' ? '🐢' : s === 'NORMAL' ? '🚶' : s === 'FAST' ? '🏃' : '⚡'}
              <div className="mt-1">{s === 'INSTANT' ? 'Instan' : s.toLowerCase()}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Data */}
      <section>
        <div className="label mb-3">Data & Save</div>
        <div className="card space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span>Storage digunakan</span>
            <span className="text-pitch-400">{(usage.used / 1024).toFixed(0)} KB / {(usage.total / 1024 / 1024).toFixed(0)} MB</span>
          </div>
          <div className="h-1.5 bg-pitch-700 rounded-full overflow-hidden">
            <div className="h-full bg-accent-green rounded-full" style={{ width: `${(usage.used / usage.total) * 100}%` }} />
          </div>

          {game && (
            <button onClick={() => exportSave(saveSlot)} className="btn-secondary w-full text-sm">
              📥 Export Save (JSON)
            </button>
          )}

          <div>
            <button onClick={() => fileRef.current?.click()} className="btn-secondary w-full text-sm">
              📤 Import Save (JSON)
            </button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
            {importStatus && (
              <div className="mt-1 text-xs text-center text-pitch-400">{importStatus}</div>
            )}
          </div>

          <button onClick={() => navigate('/game/tutorial')} className="btn-secondary w-full text-sm">
            📚 Tutorial & Misi
          </button>

          <button onClick={() => { if (confirm('Yakin keluar tanpa save?')) navigate('/') }}
            className="btn-danger w-full text-sm">
            🚪 Keluar ke Menu Utama
          </button>
        </div>
      </section>

      {/* Credits */}
      <section className="text-center text-pitch-600 text-xs pb-4">
        <p>Football Manager Indonesia v0.1.0</p>
        <p className="mt-1">Dibuat dengan React + TypeScript + Zustand</p>
      </section>
    </div>
  )
}

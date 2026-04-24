import { useNavigate } from 'react-router-dom'
import { getAllSaveMetas } from '@/utils/saveSystem'

export default function StartScreen() {
  const navigate = useNavigate()
  const metas    = getAllSaveMetas()
  const hasSaves = metas.some(m => !m.isEmpty)

  return (
    <div className="min-h-screen bg-pitch-950 flex flex-col items-center justify-center p-4">
      {/* Glow bg */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-96 h-96 bg-accent-green/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 text-center max-w-sm w-full">
        {/* Logo */}
        <div className="text-7xl mb-4 animate-bounce">⚽</div>
        <h1 className="text-4xl font-black text-accent-green tracking-tight
          drop-shadow-[0_0_30px_rgba(34,197,94,0.5)]">
          FOOTBALL
        </h1>
        <h2 className="text-lg font-light text-pitch-300 tracking-[0.4em] uppercase mb-2">
          Manager
        </h2>
        <p className="text-pitch-400 text-sm mb-10">
          Simulasi Manajer Sepak Bola Indonesia
        </p>

        {/* Buttons */}
        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate('/saves?mode=new')}
            className="btn-primary py-4 text-lg w-full shadow-[0_4px_20px_rgba(34,197,94,0.3)]">
            🏟️ Mulai Karier Baru
          </button>

          {hasSaves && (
            <button
              onClick={() => navigate('/saves?mode=load')}
              className="btn-secondary py-3 w-full">
              📂 Lanjutkan Karier
            </button>
          )}
        </div>

        {/* Version */}
        <p className="mt-8 text-pitch-600 text-xs">v0.1.0 — Offline Edition</p>
      </div>
    </div>
  )
}

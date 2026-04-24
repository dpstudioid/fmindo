import { useNavigate } from 'react-router-dom'
import { useGameStore, selectGame } from '@/store'
import { formatNumber } from '@/utils/mathUtils'
import clsx from 'clsx'

export default function ClubPage() {
  const navigate = useNavigate()
  const game = useGameStore(selectGame)
  if (!game) return null
  const { club, manager, seasonHistory, achievements } = game

  const unlockedAchievements = achievements.filter(a => a.isUnlocked)

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">🏟️ Profil Klub</h1>
        <button onClick={() => navigate('/game/club/editor')} className="btn-secondary text-xs px-3 py-1.5">
          ✏️ Edit Klub
        </button>
      </div>

      {/* Club identity */}
      <div className="card">
        <div className="flex items-center gap-4 mb-4">
          <div className="text-5xl">{club.badge}</div>
          <div>
            <div className="text-xl font-black" style={{ color: club.colorPrimary }}>{club.name}</div>
            <div className="text-pitch-400 text-sm">{club.city} • Est. {club.foundedYear}</div>
            <div className="text-pitch-500 text-xs italic mt-0.5">"{club.motto}"</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4">
          {[
            ['Divisi Saat Ini', `Divisi ${game.division}`],
            ['Reputasi', `${club.reputation}/100`],
            ['Filosofi', club.philosophy.replace(/_/g,' ')],
            ['Fan Base', formatNumber(club.fanBase)],
            ['Fan Mood', `${club.fanMood}/10`],
            ['Stadion', `${club.infrastructure.stadiumName} (${formatNumber(club.infrastructure.stadiumCapacity)})`],
          ].map(([label, val]) => (
            <div key={label} className="stat-row text-sm">
              <span className="text-pitch-400">{label}</span>
              <span className="font-semibold text-right truncate">{val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Manager card */}
      <div className="card">
        <div className="label mb-3">👔 Profil Manajer</div>
        <div className="grid grid-cols-2 gap-x-4">
          {[
            ['Nama', manager.name],
            ['Total Laga', manager.totalMatches.toString()],
            ['Rekor', `M${manager.totalWins} S${manager.totalDraws} K${manager.totalLosses}`],
            ['Win Rate', manager.totalMatches > 0 ? `${Math.round((manager.totalWins / manager.totalMatches) * 100)}%` : '—'],
            ['Gelar', manager.titleWon.toString()],
            ['Legacy Score', manager.legacyScore.toLocaleString()],
          ].map(([k, v]) => (
            <div key={k} className="stat-row text-sm">
              <span className="text-pitch-400">{k}</span>
              <span className="font-semibold">{v}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-pitch-700">
          <div className="text-xs text-pitch-500 mb-1">Legacy Grade</div>
          <div className={clsx('font-black text-lg',
            manager.legacyScore >= 10_000 ? 'text-accent-yellow' :
            manager.legacyScore >= 6_000  ? 'text-purple-400' :
            manager.legacyScore >= 3_000  ? 'text-accent-green' :
            manager.legacyScore >= 1_000  ? 'text-blue-400' : 'text-pitch-400')}>
            {manager.legacyScore >= 10_000 ? '👑 MAESTRO' :
             manager.legacyScore >= 6_000  ? '💎 Ikon Sepak Bola' :
             manager.legacyScore >= 3_000  ? '🥇 Manajer Legendaris' :
             manager.legacyScore >= 1_000  ? '🥈 Manajer Berpengaruh' : '🥉 Manajer Lokal'}
          </div>
        </div>
      </div>

      {/* Infrastruktur */}
      <div className="card">
        <div className="label mb-3">🏗️ Infrastruktur</div>
        <div className="space-y-3">
          {[
            { label: 'Stadion', level: club.infrastructure.stadiumLevel, max: 4 },
            { label: 'Training Center', level: club.infrastructure.trainingLevel, max: 4 },
            { label: 'Akademi Muda', level: club.infrastructure.academyLevel, max: 4 },
            { label: 'Fasilitas Medis', level: club.infrastructure.medicalLevel, max: 3 },
          ].map(item => (
            <div key={item.label}>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-pitch-300">{item.label}</span>
                <span className="text-pitch-400 text-xs">Level {item.level}/{item.max}</span>
              </div>
              <div className="flex gap-1">
                {Array.from({ length: item.max }, (_, i) => (
                  <div key={i} className={clsx('h-2 flex-1 rounded-full',
                    i < item.level ? 'bg-accent-green' : 'bg-pitch-700')} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Season history */}
      {seasonHistory.length > 0 && (
        <div className="card">
          <div className="label mb-3">📚 Riwayat Musim</div>
          <div className="space-y-2">
            {[...seasonHistory].reverse().map(s => {
              const myClubWon = s.champion === club.id
              const wasPromoted = s.promoted.includes(club.id) && !myClubWon
              const wasDegraded = s.relegated.includes(club.id)
              return (
                <div key={s.number} className={clsx('flex items-center gap-3 p-2 rounded-lg text-sm',
                  myClubWon ? 'bg-amber-950/50 border border-amber-700' :
                  wasPromoted ? 'bg-emerald-950/50 border border-emerald-700' :
                  wasDegraded ? 'bg-red-950/50 border border-red-800' : 'bg-pitch-800')}>
                  <div className="w-12 text-center">
                    <div className="font-bold">S{s.number}</div>
                    <div className="text-xs text-pitch-500">Div {s.division}</div>
                  </div>
                  <div className="flex-1">
                    {myClubWon && <span className="text-accent-yellow font-bold">🏆 JUARA!</span>}
                    {wasPromoted && <span className="text-accent-green font-bold">⬆️ Promosi</span>}
                    {wasDegraded && <span className="text-accent-red font-bold">⬇️ Degradasi</span>}
                    {!myClubWon && !wasPromoted && !wasDegraded && <span className="text-pitch-300">Musim Biasa</span>}
                  </div>
                  <div className="text-xs text-pitch-500 text-right">
                    {s.endWeek} pekan
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Achievements */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <div className="label">🏅 Achievement</div>
          <div className="text-xs text-pitch-500">{unlockedAchievements.length}/{achievements.length}</div>
        </div>
        {unlockedAchievements.length === 0 ? (
          <div className="text-center text-pitch-500 text-sm py-4">
            Belum ada achievement. Terus berjuang!
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {unlockedAchievements.map(a => (
              <div key={a.id} className="bg-pitch-700 rounded-lg p-2.5">
                <div className="font-bold text-xs text-accent-yellow">{a.title}</div>
                <div className="text-pitch-400 text-xs mt-0.5 leading-relaxed">{a.description}</div>
                {a.unlockedSeason && (
                  <div className="text-pitch-600 text-xs mt-1">Musim {a.unlockedSeason}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Locked preview */}
        {achievements.filter(a => !a.isUnlocked).length > 0 && (
          <div className="mt-3 pt-3 border-t border-pitch-700">
            <div className="text-xs text-pitch-500 mb-2">Belum dibuka ({achievements.filter(a => !a.isUnlocked).length}):</div>
            <div className="flex flex-wrap gap-1.5">
              {achievements.filter(a => !a.isUnlocked).slice(0, 6).map(a => (
                <div key={a.id} className="bg-pitch-800 rounded-lg px-2 py-1 text-xs text-pitch-600">
                  {a.category === 'UNIQUE' ? '???' : a.title}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Rivals */}
      {club.rivalClubIds.length > 0 && (
        <div className="card">
          <div className="label mb-3">⚔️ Rival Klub</div>
          <div className="space-y-2">
            {club.rivalClubIds.map(id => {
              const rival = game.allClubs.find(c => c.id === id)
              return rival ? (
                <div key={id} className="flex items-center gap-2 text-sm">
                  <span className="text-xl">{rival.badge}</span>
                  <span>{rival.name}</span>
                </div>
              ) : null
            })}
          </div>
        </div>
      )}
    </div>
  )
}

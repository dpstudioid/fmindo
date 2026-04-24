import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore, selectGame } from '@/store'
import { analyseSeasonEnd, buildNewSeason, getExpiringContracts } from '@/engine/seasonEngine'
import { sortLeagueTable } from '@/generators/leagueGenerator'
import { formatNumber } from '@/utils/mathUtils'
import { saveGame } from '@/utils/saveSystem'
import clsx from 'clsx'

export default function SeasonEndPage() {
  const navigate  = useNavigate()
  const game      = useGameStore(selectGame)
  const saveSlot  = useGameStore(s => s.saveSlot)
  const [step, setStep] = useState<'SUMMARY' | 'CONTRACTS' | 'DONE'>('SUMMARY')

  if (!game) { navigate('/game'); return null }

  const result   = analyseSeasonEnd(game)
  const expiring = getExpiringContracts(game.players)
  const sorted   = sortLeagueTable(game.league.table)

  function startNewSeason() {
    const newState = buildNewSeason(game, result)
    useGameStore.setState({ game: newState })
    saveGame(newState, saveSlot)
    navigate('/game')
  }

  function renewPlayer(playerId: string) {
    const player = game.players.find(p => p.id === playerId)
    if (!player) return
    const newSalary = Math.round(player.contract.weeklySalary * 1.1 / 100) * 100
    useGameStore.setState(s => ({
      game: s.game ? {
        ...s.game,
        players: s.game.players.map(p =>
          p.id === playerId
            ? { ...p, contract: { ...p.contract, weeklySalary: newSalary, contractYears: 2 }, status: { ...p.status, moral: Math.min(10, p.status.moral + 1) } }
            : p
        ),
      } : null,
    }))
  }

  function releasePlayer(playerId: string) {
    useGameStore.setState(s => ({
      game: s.game ? {
        ...s.game,
        players:  s.game.players.filter(p => p.id !== playerId),
        lineup:   { ...s.game.lineup, playerIds: s.game.lineup.playerIds.filter(id => id !== playerId), benchIds: s.game.lineup.benchIds.filter(id => id !== playerId) },
      } : null,
    }))
  }

  const resultBg  = result.isChampion ? 'from-emerald-950 to-pitch-950' : result.isPromoted ? 'from-blue-950 to-pitch-950' : result.isDegraded ? 'from-red-950 to-pitch-950' : 'from-pitch-900 to-pitch-950'
  const resultIcon= result.isChampion ? '🏆' : result.isPromoted ? '⬆️' : result.isDegraded ? '⬇️' : '📋'
  const resultText= result.isChampion ? 'JUARA!' : result.isPromoted ? 'PROMOSI!' : result.isDegraded ? 'DEGRADASI' : 'Musim Berakhir'
  const resultColor= result.isChampion ? 'text-accent-yellow' : result.isPromoted ? 'text-accent-green' : result.isDegraded ? 'text-accent-red' : 'text-white'

  return (
    <div className={clsx('min-h-screen bg-gradient-to-b p-4', resultBg)}>
      <div className="max-w-2xl mx-auto space-y-4">

        {/* Result banner */}
        <div className="text-center py-8">
          <div className="text-6xl mb-3">{resultIcon}</div>
          <h1 className={clsx('text-4xl font-black', resultColor)}>{resultText}</h1>
          <p className="text-pitch-400 mt-2">
            Musim {game.season} • {result.isPromoted ? `Naik ke Divisi ${result.newDivision}` : result.isDegraded ? `Turun ke Divisi ${result.newDivision}` : `Tetap di Divisi ${game.division}`}
          </p>
        </div>

        {step === 'SUMMARY' && (
          <>
            {/* Season stats */}
            <div className="card">
              <div className="label mb-3">Ringkasan Musim {game.season}</div>
              {[
                ['Posisi Akhir', `#${result.position} dari ${sorted.length} tim`],
                ['Rekor', (() => { const r = sorted.find(x => x.clubId === game.club.id); return r ? `M${r.won} S${r.drawn} K${r.lost} • ${r.gf} gol` : '—' })()],
                ['Prize Money', result.prizeMoney > 0 ? `+${formatNumber(result.prizeMoney)}` : 'Tidak ada'],
                ['Top Scorer', result.topScorer ? `${result.topScorer.name} (${result.topScorer.goals} gol)` : '—'],
                ['Top Assist', result.topAssist ? `${result.topAssist.name} (${result.topAssist.assists})` : '—'],
                ['MVP', result.mvp ? `${result.mvp.name} (${result.mvp.rating} avg)` : '—'],
              ].map(([k, v]) => (
                <div key={k} className="stat-row text-sm">
                  <span className="text-pitch-400">{k}</span>
                  <span className="font-semibold text-right">{v}</span>
                </div>
              ))}
            </div>

            {/* Final table */}
            <div className="card">
              <div className="label mb-3">Klasemen Akhir</div>
              <div className="space-y-1">
                {sorted.map(row => {
                  const club = game.allClubs.find(c => c.id === row.clubId)
                  const isMe = row.clubId === game.club.id
                  const isDeg = row.position > sorted.length - 3
                  const isPro = row.position <= (game.division === 3 ? 3 : 2)
                  return (
                    <div key={row.clubId}
                      className={clsx('flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm',
                        isMe ? 'bg-pitch-700' : '',
                        isPro ? 'border-l-2 border-l-accent-green pl-2' : isDeg ? 'border-l-2 border-l-red-700 pl-2' : '')}>
                      <span className={clsx('w-5 text-center text-xs font-bold shrink-0', row.position <= 3 ? 'text-accent-yellow' : 'text-pitch-500')}>{row.position}</span>
                      <span className="text-base">{club?.badge ?? '⚽'}</span>
                      <span className={clsx('flex-1 truncate text-xs', isMe ? 'text-accent-green font-bold' : '')}>{club?.name}</span>
                      <span className={clsx('font-black text-sm shrink-0', isMe ? 'text-accent-green' : '')}>{row.points}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2">
              <button onClick={() => navigate('/game/awards')} className="btn-secondary w-full py-3">
                🏆 Lihat Penghargaan Musim Ini
              </button>
              {expiring.length > 0 && (
                <button onClick={() => setStep('CONTRACTS')} className="btn-secondary w-full py-3">
                  📋 Kelola Kontrak ({expiring.length} pemain habis kontrak)
                </button>
              )}
              <button onClick={() => setStep('CONTRACTS')} className="btn-primary w-full py-4 text-lg">
                Lanjut ke Musim {game.season + 1} →
              </button>
            </div>
          </>
        )}

        {step === 'CONTRACTS' && (
          <>
            <div className="card">
              <div className="label mb-1">📋 Kontrak Habis / Hampir Habis</div>
              <p className="text-xs text-pitch-400 mb-3">Perpanjang atau lepas pemain sebelum musim baru.</p>
              <div className="space-y-3">
                {game.players
                  .filter(p => p.contract.contractYears <= 1)
                  .sort((a, b) => a.contract.contractYears - b.contract.contractYears)
                  .map(p => {
                    const newSalary = Math.round(p.contract.weeklySalary * 1.1 / 100) * 100
                    const isExpired = p.contract.contractYears <= 0
                    return (
                      <div key={p.id} className={clsx('bg-pitch-700 rounded-xl p-3', isExpired ? 'border border-red-700' : 'border border-pitch-600')}>
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="font-bold text-sm">{p.name}</div>
                            <div className="text-xs text-pitch-400">{p.position} • {p.age}thn</div>
                          </div>
                          <div className={clsx('badge text-xs', isExpired ? 'bg-red-900 text-red-200' : 'bg-amber-900 text-amber-200')}>
                            {isExpired ? 'Habis!' : `${p.contract.contractYears}thn tersisa`}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => renewPlayer(p.id)}
                            className="btn-primary flex-1 text-xs py-1.5">
                            Perpanjang ({formatNumber(newSalary)}/mg)
                          </button>
                          <button onClick={() => releasePlayer(p.id)}
                            className="btn-danger text-xs py-1.5 px-3">
                            Lepas
                          </button>
                        </div>
                      </div>
                    )
                  })}
                {game.players.filter(p => p.contract.contractYears <= 1).length === 0 && (
                  <div className="text-center text-pitch-400 text-sm py-4">Semua kontrak aman ✅</div>
                )}
              </div>
            </div>

            <button onClick={startNewSeason} className="btn-primary w-full py-4 text-lg">
              🚀 Mulai Musim {game.season + 1}!
            </button>
          </>
        )}
      </div>
    </div>
  )
}

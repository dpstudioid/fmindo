import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore, selectGame } from '@/store'
import { simulateMatch, generateWeather } from '@/engine/matchEngine'
import { getMatchPrizeMoney } from '@/engine/economyEngine'
import { getClubNextMatch } from '@/generators/scheduleGenerator'
import type { MatchEvent, MatchReport } from '@/types'
import { pickRandom, randInt } from '@/utils/mathUtils'
import clsx from 'clsx'

type Speed = 'SLOW' | 'NORMAL' | 'FAST' | 'INSTANT'
const SPEED_DELAY: Record<Speed, number> = { SLOW: 1200, NORMAL: 550, FAST: 200, INSTANT: 0 }

export default function MatchPage() {
  const navigate    = useNavigate()
  const game        = useGameStore(selectGame)
  const setGame     = useGameStore(s => s.save)
  const addBalance  = useGameStore(s => s.addBalance)
  const advanceWeek = useGameStore(s => s.advanceWeek)

  const [phase, setPhase]  = useState<'PRE' | 'LIVE' | 'POST'>('PRE')
  const [speed, setSpeed]  = useState<Speed>('NORMAL')
  const [events, setEvents]= useState<MatchEvent[]>([])
  const [score, setScore]  = useState({ home: 0, away: 0 })
  const [report, setReport]= useState<MatchReport | null>(null)
  const [running, setRunning] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [events])

  if (!game) return null

  const nextMatch = getClubNextMatch(game.schedule, game.club.id, game.week, game.season)
  const isHome    = nextMatch?.homeClubId === game.club.id
  const oppId     = nextMatch ? (isHome ? nextMatch.awayClubId : nextMatch.homeClubId) : null
  const opponent  = game.allClubs.find(c => c.id === oppId)

  if (!nextMatch || !opponent) {
    return (
      <div className="p-4 text-center py-20">
        <p className="text-2xl mb-3">📅</p>
        <p className="text-pitch-400 mb-4">Tidak ada pertandingan pekan ini.</p>
        <button onClick={() => navigate('/game')} className="btn-secondary">← Beranda</button>
      </div>
    )
  }

  const myScore  = isHome ? score.home : score.away
  const oppScore = isHome ? score.away : score.home
  const noLineup = game.lineup.playerIds.length < 11

  async function startMatch() {
    if (noLineup || running) return
    setPhase('LIVE')
    setRunning(true)
    setEvents([])
    setScore({ home: 0, away: 0 })

    const weather  = generateWeather(game!.club.region, game!.week)
    const referee  = pickRandom(game!.referees)
    const homeClub = isHome ? game!.club : opponent!
    const awayClub = isHome ? opponent! : game!.club

    // Build CPU players for opponent
    const cpuPlayers = game!.allPlayers
      .filter(p => !game!.players.some(mp => mp.id === p.id))
      .slice(0, 22)

    const homePlayers = isHome ? game!.players : cpuPlayers.slice(0, 11)
    const awayPlayers = isHome ? cpuPlayers.slice(0, 11) : game!.players

    const homeLineup = isHome
      ? game!.lineup
      : { ...game!.lineup, playerIds: cpuPlayers.slice(0, 11).map(p => p.id), benchIds: [] }
    const awayLineup = isHome
      ? { ...game!.lineup, playerIds: cpuPlayers.slice(0, 11).map(p => p.id), benchIds: [] }
      : game!.lineup

    const result = simulateMatch({
      homeClub, awayClub, homePlayers, awayPlayers,
      homeLineup, awayLineup, weather, pitchCondition: 'GOOD', referee,
    })

    if (speed === 'INSTANT') {
      setEvents(result.report.events)
      setScore({ home: result.homeGoals, away: result.awayGoals })
      setReport(result.report)
      setPhase('POST')
      setRunning(false)
      await applyMatchResults(result.homeGoals, result.awayGoals)
      return
    }

    for (const ev of result.report.events) {
      await new Promise<void>(r => setTimeout(r, SPEED_DELAY[speed]))
      setEvents(prev => [...prev, ev])
      setScore({ home: ev.homeScore, away: ev.awayScore })
    }

    setReport(result.report)
    setPhase('POST')
    setRunning(false)
    await applyMatchResults(result.homeGoals, result.awayGoals)
  }

  async function applyMatchResults(hg: number, ag: number) {
    if (!game) return
    const myG   = isHome ? hg : ag
    const oppG  = isHome ? ag : hg
    const res   = myG > oppG ? 'WIN' : myG === oppG ? 'DRAW' : 'LOSS'
    const prize = getMatchPrizeMoney(res)

    // Mark match played in schedule
    const newSchedule = game.schedule.map(m =>
      m.id === nextMatch.id ? { ...m, isPlayed: true } : m
    )

    // Update league table
    const newTable = game.league.table.map(row => {
      if (row.clubId === nextMatch.homeClubId) {
        const w = hg > ag ? 1 : 0, d = hg === ag ? 1 : 0, l = hg < ag ? 1 : 0
        const form = [...row.form, w ? 'W' : d ? 'D' : 'L'].slice(-5) as Array<'W'|'D'|'L'>
        return { ...row, played: row.played+1, won: row.won+w, drawn: row.drawn+d, lost: row.lost+l, gf: row.gf+hg, ga: row.ga+ag, gd: row.gd+hg-ag, points: row.points+w*3+d, form }
      }
      if (row.clubId === nextMatch.awayClubId) {
        const w = ag > hg ? 1 : 0, d = ag === hg ? 1 : 0, l = ag < hg ? 1 : 0
        const form = [...row.form, w ? 'W' : d ? 'D' : 'L'].slice(-5) as Array<'W'|'D'|'L'>
        return { ...row, played: row.played+1, won: row.won+w, drawn: row.drawn+d, lost: row.lost+l, gf: row.gf+ag, ga: row.ga+hg, gd: row.gd+ag-hg, points: row.points+w*3+d, form }
      }
      return row
    })

    // Apply condition changes
    const newPlayers = game.players.map(p => {
      const perf = report?.performances.find(pf => pf.playerId === p.id)
      if (!perf) return p
      return {
        ...p,
        status: {
          ...p.status,
          condition: Math.max(5, p.status.condition - randInt(12, 20)),
          form: Math.min(10, Math.max(1, p.status.form + (res === 'WIN' ? 0.5 : res === 'DRAW' ? 0 : -0.5))),
          moral: Math.min(10, Math.max(1, p.status.moral + (res === 'WIN' ? 0.5 : res === 'DRAW' ? 0 : -0.3))),
        },
        careerStats: {
          ...p.careerStats,
          totalApps:    p.careerStats.totalApps + 1,
          totalGoals:   p.careerStats.totalGoals + perf.goals,
          totalAssists: p.careerStats.totalAssists + perf.assists,
          avgRating: p.careerStats.totalApps > 0
            ? (p.careerStats.avgRating * p.careerStats.totalApps + perf.rating) / (p.careerStats.totalApps + 1)
            : perf.rating,
        },
      }
    })

    useGameStore.setState(s => ({
      game: s.game ? {
        ...s.game,
        schedule: newSchedule,
        players:  newPlayers,
        league:   { ...s.game.league, table: newTable },
        club: {
          ...s.game.club,
          fanMood: Math.min(10, Math.max(1, s.game.club.fanMood + (res === 'WIN' ? 0.5 : res === 'DRAW' ? 0 : -0.5))),
          finances: {
            ...s.game.club.finances,
            balance: s.game.club.finances.balance + prize,
            seasonIncome: s.game.club.finances.seasonIncome + prize,
          },
        },
        manager: {
          ...s.game.manager,
          totalMatches: s.game.manager.totalMatches + 1,
          totalWins:    s.game.manager.totalWins + (res === 'WIN' ? 1 : 0),
          totalDraws:   s.game.manager.totalDraws + (res === 'DRAW' ? 1 : 0),
          totalLosses:  s.game.manager.totalLosses + (res === 'LOSS' ? 1 : 0),
        },
      } : null
    }))

    advanceWeek()
  }

  const evColor = (t: MatchEvent['type']) => {
    if (t === 'GOAL')           return 'text-accent-green border-l-2 border-accent-green pl-2'
    if (t === 'MISS')           return 'text-pitch-400'
    if (t === 'YELLOW_CARD')    return 'text-yellow-400'
    if (t === 'RED_CARD')       return 'text-red-400'
    if (t === 'INJURY')         return 'text-orange-400'
    if (t === 'GREAT_SAVE')     return 'text-blue-400'
    if (t === 'PENALTY_SCORED') return 'text-accent-green'
    if (t === 'PENALTY_MISSED') return 'text-red-400'
    return 'text-pitch-400'
  }

  return (
    <div className="p-4 max-w-lg mx-auto">

      {/* Score header */}
      <div className="card mb-4 text-center relative">
        <div className="text-xs text-pitch-500 mb-3">
          Musim {game.season} • Pekan {game.week} • {isHome ? '🏟️ Kandang' : '✈️ Tandang'}
        </div>
        <div className="flex items-center justify-around">
          <div className="text-center">
            <div className="text-4xl mb-1">{game.club.badge}</div>
            <div className="text-xs font-bold">{game.club.shortName}</div>
          </div>
          <div className="text-center flex-1">
            <div className={clsx('text-5xl font-black tabular-nums', phase !== 'PRE' ? 'text-white' : 'text-pitch-600')}>
              {phase === 'PRE' ? '- : -' : `${myScore} : ${oppScore}`}
            </div>
            {phase === 'LIVE' && (
              <div className="text-xs text-accent-green animate-pulse mt-1">● Live</div>
            )}
          </div>
          <div className="text-center">
            <div className="text-4xl mb-1">{opponent.badge}</div>
            <div className="text-xs font-bold">{opponent.shortName}</div>
          </div>
        </div>
      </div>

      {/* PRE-MATCH */}
      {phase === 'PRE' && (
        <div className="space-y-4">
          <div className="card">
            <div className="label mb-3">Informasi Laga</div>
            <div className="space-y-0">
              {[
                ['Lawan', opponent.name],
                ['Formasi', game.lineup.tactics.formation],
                ['Mentality', game.lineup.tactics.instructions.mentality.replace('_',' ')],
                ['Pressing', game.lineup.tactics.instructions.pressing.replace('_',' ')],
                ['Starter', `${game.lineup.playerIds.length}/11`],
              ].map(([k, v]) => (
                <div key={k} className="stat-row text-sm">
                  <span className="text-pitch-400">{k}</span>
                  <span className="font-semibold">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="label mb-2">Kecepatan</div>
            <div className="grid grid-cols-4 gap-2">
              {(['SLOW','NORMAL','FAST','INSTANT'] as Speed[]).map(s => (
                <button key={s} onClick={() => setSpeed(s)}
                  className={clsx('card text-center py-2 text-xs transition-all',
                    speed === s ? 'border-accent-green text-accent-green' : 'hover:border-pitch-400')}>
                  <div>{s === 'SLOW' ? '🐢' : s === 'NORMAL' ? '🚶' : s === 'FAST' ? '🏃' : '⚡'}</div>
                  <div className="mt-1">{s === 'INSTANT' ? 'Instan' : s === 'SLOW' ? 'Lambat' : s === 'NORMAL' ? 'Normal' : 'Cepat'}</div>
                </button>
              ))}
            </div>
          </div>

          <button onClick={startMatch} disabled={noLineup}
            className={clsx('btn-primary w-full py-4 text-lg', noLineup ? 'opacity-50 cursor-not-allowed' : '')}>
            {noLineup ? `⚠️ Pilih ${11 - game.lineup.playerIds.length} pemain lagi` : '▶ Mulai Pertandingan'}
          </button>
        </div>
      )}

      {/* LIVE / POST */}
      {(phase === 'LIVE' || phase === 'POST') && (
        <>
          <div ref={logRef}
            className="card h-72 overflow-y-auto space-y-0.5 mb-4 text-sm"
            style={{ scrollBehavior: 'smooth' }}>
            {events.length === 0 && (
              <div className="text-center text-pitch-500 py-16 animate-pulse">⏳ Memulai...</div>
            )}
            {events.map(ev => (
              <div key={ev.id} className={clsx('py-1.5', evColor(ev.type))}>
                {ev.narrative}
              </div>
            ))}
          </div>

          {/* POST result */}
          {phase === 'POST' && report && (
            <div className="space-y-3">
              <div className={clsx('card text-center border-2 py-5',
                myScore > oppScore ? 'border-accent-green' :
                myScore === oppScore ? 'border-accent-yellow' : 'border-accent-red')}>
                <div className="text-4xl mb-2">
                  {myScore > oppScore ? '🏆' : myScore === oppScore ? '🤝' : '😔'}
                </div>
                <div className={clsx('text-2xl font-black',
                  myScore > oppScore ? 'text-accent-green' : myScore === oppScore ? 'text-accent-yellow' : 'text-accent-red')}>
                  {myScore > oppScore ? 'MENANG!' : myScore === oppScore ? 'SERI' : 'KALAH'}
                </div>
                <div className="text-pitch-400 text-sm mt-1">
                  {myScore} – {oppScore} • {myScore > oppScore ? '+3 poin' : myScore === oppScore ? '+1 poin' : '0 poin'}
                </div>
              </div>

              <div className="card">
                <div className="label mb-3">Statistik</div>
                {[
                  ['Penguasaan', `${isHome ? report.homeStats.possession : report.awayStats.possession}%`, `${isHome ? report.awayStats.possession : report.homeStats.possession}%`],
                  ['Tembakan', `${isHome ? report.homeStats.shots : report.awayStats.shots}`, `${isHome ? report.awayStats.shots : report.homeStats.shots}`],
                  ['On Target', `${isHome ? report.homeStats.shotsOnTarget : report.awayStats.shotsOnTarget}`, `${isHome ? report.awayStats.shotsOnTarget : report.homeStats.shotsOnTarget}`],
                  ['Kartu Kuning', `${isHome ? report.homeStats.yellowCards : report.awayStats.yellowCards}`, `${isHome ? report.awayStats.yellowCards : report.homeStats.yellowCards}`],
                ].map(([l, m, t]) => (
                  <div key={l} className="stat-row text-sm">
                    <span className="font-bold text-white">{m}</span>
                    <span className="text-pitch-500 text-xs">{l}</span>
                    <span className="font-bold text-pitch-400">{t}</span>
                  </div>
                ))}
              </div>

              {/* Top performers */}
              {report.manOfMatch && (
                <div className="card">
                  <div className="label mb-2">⭐ Man of the Match</div>
                  {(() => {
                    const p = game.players.find(pl => pl.id === report.manOfMatch)
                    const perf = report.performances.find(pf => pf.playerId === report.manOfMatch)
                    return p ? (
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">⭐</span>
                        <div>
                          <div className="font-bold">{p.name}</div>
                          <div className="text-xs text-pitch-400">
                            Rating: <span className="text-accent-yellow font-bold">{perf?.rating.toFixed(1)}</span>
                            {perf?.goals ? ` • ${perf.goals} gol` : ''}
                            {perf?.assists ? ` • ${perf.assists} assist` : ''}
                          </div>
                        </div>
                      </div>
                    ) : null
                  })()}
                </div>
              )}

              <button onClick={() => navigate('/game')} className="btn-primary w-full py-3">
                ← Kembali ke Beranda
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore, selectGame } from '@/store'
import { calculateOverall, getSkillLabel } from '@/generators/playerGenerator'
import type { Player, Position } from '@/types'
import { SKILL_WEIGHTS_BY_POSITION } from '@/constants'
import clsx from 'clsx'

type FilterPos = 'ALL' | 'GK' | 'DEF' | 'MID' | 'ATK'
type SortKey   = 'overall' | 'age' | 'salary' | 'condition' | 'form'

const POS_GROUPS: Record<string, FilterPos> = {
  GK: 'GK', RB: 'DEF', CB: 'DEF', LB: 'DEF', RWB: 'DEF', LWB: 'DEF',
  CDM:'MID', CM:'MID', CAM:'MID', RM:'MID', LM:'MID',
  RW: 'ATK', LW:'ATK', ST:'ATK', CF:'ATK',
}

function overallColor(ov: number) {
  if (ov >= 14) return 'bg-accent-green text-pitch-900'
  if (ov >= 11) return 'bg-accent-yellow text-pitch-900'
  if (ov >= 8)  return 'bg-orange-600 text-white'
  return 'bg-pitch-600 text-white'
}

function condColor(c: number) {
  if (c >= 75) return 'text-accent-green'
  if (c >= 55) return 'text-accent-yellow'
  return 'text-accent-red'
}

export default function SquadPage() {
  const game       = useGameStore(selectGame)
  const setLineup  = useGameStore(s => s.setLineup)
  const navigate   = useNavigate()

  const [filter, setFilter] = useState<FilterPos>('ALL')
  const [sort, setSort]     = useState<SortKey>('overall')
  const [selected, setSelected] = useState<Player | null>(null)

  if (!game) return null

  const { players, lineup } = game

  const filtered = players
    .filter(p => filter === 'ALL' || POS_GROUPS[p.position] === filter)
    .sort((a, b) => {
      if (sort === 'overall')   return calculateOverall(b) - calculateOverall(a)
      if (sort === 'age')       return a.age - b.age
      if (sort === 'salary')    return b.contract.weeklySalary - a.contract.weeklySalary
      if (sort === 'condition') return b.status.condition - a.status.condition
      if (sort === 'form')      return b.status.form - a.status.form
      return 0
    })

  function toggleLineup(playerId: string) {
    const current = lineup.playerIds
    if (current.includes(playerId)) {
      setLineup({ ...lineup, playerIds: current.filter(id => id !== playerId) })
    } else {
      if (current.length >= 11) return
      setLineup({ ...lineup, playerIds: [...current, playerId] })
    }
  }

  const inLineup = (id: string) => lineup.playerIds.includes(id)

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-black">👥 Squad</h1>
        <div className="text-sm text-pitch-400">
          Starter: <span className={clsx('font-bold', lineup.playerIds.length >= 11 ? 'text-accent-green' : 'text-accent-yellow')}>
            {lineup.playerIds.length}/11
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
        {(['ALL','GK','DEF','MID','ATK'] as FilterPos[]).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={clsx('tab shrink-0 px-3 py-1.5 text-xs', filter === f ? 'tab-active' : 'tab-inactive')}>
            {f}
          </button>
        ))}
        <select value={sort} onChange={e => setSort(e.target.value as SortKey)}
          className="input text-xs ml-auto shrink-0">
          <option value="overall">Terbaik</option>
          <option value="age">Termuda</option>
          <option value="salary">Gaji</option>
          <option value="condition">Kondisi</option>
          <option value="form">Form</option>
        </select>
      </div>

      {/* Player list */}
      <div className="space-y-2 mb-4">
        {filtered.map(p => {
          const ov     = calculateOverall(p)
          const active = inLineup(p.id)
          const injured= p.status.injurySeverity !== 'NONE'

          return (
            <div key={p.id}
              onClick={() => setSelected(selected?.id === p.id ? null : p)}
              className={clsx(
                'card cursor-pointer transition-all hover:border-pitch-400',
                active  ? 'border-accent-green bg-pitch-700/50' : '',
                injured ? 'border-orange-800' : ''
              )}>
              <div className="flex items-center gap-3">
                {/* Overall badge */}
                <div className={clsx('w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 text-xs font-black', overallColor(ov))}>
                  <span className="text-sm leading-none">{ov}</span>
                  <span className="text-[9px] leading-none opacity-75">{p.position}</span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm truncate">{p.name}</div>
                  <div className="flex gap-3 text-xs text-pitch-400 mt-0.5">
                    <span>{p.age}thn</span>
                    <span className={condColor(p.status.condition)}>{p.status.condition}%</span>
                    <span>Form {p.status.form}/10</span>
                    {injured && <span className="text-orange-400">⚠️ Cedera</span>}
                  </div>
                </div>

                  <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-accent-yellow">{(p.contract.weeklySalary/1000).toFixed(1)}K</span>
                  <button
                    onClick={e => { e.stopPropagation(); navigate(`/game/player/${p.id}`) }}
                    className="text-xs text-pitch-500 hover:text-pitch-300 px-1">
                    →
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); toggleLineup(p.id) }}
                    disabled={!active && lineup.playerIds.length >= 11}
                    className={clsx('text-xs font-bold px-2.5 py-1 rounded-lg transition-all',
                      active ? 'bg-red-900 text-red-200 border border-red-700' :
                      lineup.playerIds.length >= 11 ? 'bg-pitch-700 text-pitch-500 cursor-not-allowed' :
                      'bg-pitch-700 text-accent-green border border-pitch-500 hover:border-accent-green')}>
                    {active ? 'Keluar' : 'Mainkan'}
                  </button>
                </div>
              </div>

              {/* Expanded detail */}
              {selected?.id === p.id && (
                <div className="mt-3 pt-3 border-t border-pitch-600 animate-slide-up">
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(SKILL_WEIGHTS_BY_POSITION[p.position] ?? {})
                      .sort(([,a],[,b]) => (b as number) - (a as number))
                      .map(([skill]) => {
                        const val = p.skills[skill as keyof typeof p.skills] as number
                        return (
                          <div key={skill}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-pitch-400 capitalize">{skill}</span>
                              <span className="font-bold text-white">{val}</span>
                            </div>
                            <div className="h-1.5 bg-pitch-700 rounded-full overflow-hidden">
                              <div className="h-full bg-accent-green rounded-full transition-all"
                                style={{ width: `${(val/20)*100}%` }} />
                            </div>
                          </div>
                        )
                      })}
                  </div>
                  <div className="flex gap-2 mt-3 text-xs text-pitch-400">
                    <span>Kontrak: {p.contract.contractYears}thn</span>
                    <span>•</span>
                    <span>Nilai: {(p.marketValue/1000).toFixed(1)}K</span>
                    <span>•</span>
                    <span>Asal: {p.birthCity}</span>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

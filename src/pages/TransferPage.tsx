import { useState, useMemo } from 'react'
import { useGameStore, selectGame } from '@/store'
import { calculateOverall } from '@/generators/playerGenerator'
import { generateTransferMarket, placeBid, completeBuyTransfer, completeSellTransfer } from '@/engine/transferEngine'
import { formatNumber } from '@/utils/mathUtils'
import type { Player } from '@/types'
import clsx from 'clsx'

type Tab = 'BUY' | 'SELL'

export default function TransferPage() {
  const game = useGameStore(selectGame)
  const [tab, setTab] = useState<Tab>('BUY')
  const [search, setSearch] = useState('')
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)
  const [bidAmount, setBidAmount] = useState('')
  const [bidMessage, setBidMessage] = useState<{ text: string; success: boolean } | null>(null)
  const [sellPlayer, setSellPlayer] = useState<Player | null>(null)

  if (!game) return null

  // Generate market players once per render
  const market = useMemo(() => generateTransferMarket(game), [game.week, game.season])

  const filteredMarket = market.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.position.toLowerCase().includes(search.toLowerCase())
  )

  const myPlayers = [...game.players].sort((a, b) =>
    calculateOverall(b) - calculateOverall(a)
  )

  function handleBid(player: Player) {
    if (!game) return
    const fee = parseInt(bidAmount.replace(/\D/g, ''))
    if (isNaN(fee) || fee <= 0) {
      setBidMessage({ text: 'Masukkan jumlah bid yang valid.', success: false })
      return
    }

    const result = placeBid(game, player.id, fee)
    setBidMessage({ text: result.message, success: result.success })

    if (result.success && result.finalFee) {
      // Complete the transfer with default contract
      const { fair } = { fair: Math.round(Math.sqrt(player.marketValue) * 8 / 100) * 100 }
      const { newState } = completeBuyTransfer(game, player, result.finalFee, fair, 2)
      useGameStore.setState({ game: newState })
      setSelectedPlayer(null)
      setBidAmount('')
    }
  }

  function handleSell(player: Player, pct: number) {
    if (!game) return
    const fee = Math.round(player.marketValue * pct / 500) * 500
    const { newState } = completeSellTransfer(game, player.id, fee)
    useGameStore.setState({ game: newState })
    setSellPlayer(null)
  }

  const ovColor = (ov: number) =>
    ov >= 14 ? 'bg-accent-green text-pitch-900' :
    ov >= 11 ? 'bg-accent-yellow text-pitch-900' :
    ov >= 8  ? 'bg-orange-600 text-white' : 'bg-pitch-600 text-white'

  return (
    <div className="p-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-black">🔄 Transfer Market</h1>
        <div className={clsx('badge text-xs font-bold',
          game.isTransferWindow ? 'bg-accent-green text-pitch-900' : 'bg-red-900 text-red-200')}>
          {game.isTransferWindow ? '✅ Window Buka' : '🔒 Window Tutup'}
        </div>
      </div>

      {/* Budget */}
      <div className="card mb-4 flex items-center justify-between">
        <div>
          <div className="label">Budget Tersedia</div>
          <div className="text-2xl font-black text-accent-yellow">{formatNumber(game.club.finances.balance)}</div>
        </div>
        <div className="text-right">
          <div className="label">Transaksi Window Ini</div>
          <div className="text-lg font-bold text-pitch-300">{game.transferWindowBids}/5</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex mb-4 border-b border-pitch-700">
        {(['BUY','SELL'] as Tab[]).map(t => (
          <button key={t} onClick={() => { setTab(t); setSelectedPlayer(null); setSellPlayer(null); setBidMessage(null) }}
            className={clsx('tab', tab === t ? 'tab-active' : 'tab-inactive')}>
            {t === 'BUY' ? '🛒 Beli Pemain' : '💸 Jual Pemain'}
          </button>
        ))}
      </div>

      {/* BUY TAB */}
      {tab === 'BUY' && (
        <div className="space-y-3">
          <input
            className="input w-full"
            placeholder="Cari nama atau posisi..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {!game.isTransferWindow && (
            <div className="card border-pitch-600 text-sm text-pitch-400 text-center py-3">
              Transfer window tutup. Buka lagi saat pra-musim (P1–2) atau mid-season (P19).
            </div>
          )}

          <div className="space-y-2">
            {filteredMarket.slice(0, 20).map(p => {
              const ov = calculateOverall(p)
              const isSelected = selectedPlayer?.id === p.id
              const canAfford  = game.club.finances.balance >= p.marketValue

              return (
                <div key={p.id}>
                  <div onClick={() => setSelectedPlayer(isSelected ? null : p)}
                    className={clsx('card cursor-pointer transition-all flex items-center gap-3',
                      isSelected ? 'border-accent-green' : 'hover:border-pitch-400')}>
                    <div className={clsx('w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 text-xs font-black', ovColor(ov))}>
                      <span className="text-sm">{ov}</span>
                      <span className="text-[9px] opacity-75">{p.position}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm truncate">{p.name}</div>
                      <div className="flex gap-2 text-xs text-pitch-400 mt-0.5">
                        <span>{p.age}thn</span>
                        <span>{p.birthCity}</span>
                        <span>Form {p.status.form}/10</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={clsx('font-bold text-sm', canAfford ? 'text-accent-yellow' : 'text-red-400')}>
                        {formatNumber(p.marketValue)}
                      </div>
                      <div className="text-xs text-pitch-500">{formatNumber(p.contract.weeklySalary)}/mg</div>
                    </div>
                  </div>

                  {/* Expanded bid form */}
                  {isSelected && (
                    <div className="bg-pitch-800 border border-pitch-600 border-t-0 rounded-b-xl p-4 animate-slide-up">
                      {/* Skills */}
                      <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                        {[
                          ['Scoring',    p.skills.scoring],
                          ['Defending',  p.skills.defending],
                          ['Playmaking', p.skills.playmaking],
                          ['Winger',     p.skills.winger],
                          ['Physical',   p.skills.physical],
                          ['Passing',    p.skills.passing],
                        ].map(([k, v]) => (
                          <div key={k as string}>
                            <div className="flex justify-between mb-0.5">
                              <span className="text-pitch-400">{k}</span>
                              <span className="font-bold">{v}</span>
                            </div>
                            <div className="h-1 bg-pitch-700 rounded-full overflow-hidden">
                              <div className="h-full bg-accent-green rounded-full" style={{ width: `${((v as number) / 20) * 100}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      {game.isTransferWindow ? (
                        <>
                          <div className="flex gap-2 mb-2">
                            <input
                              type="text"
                              className="input flex-1 text-sm"
                              placeholder={`Min. ${formatNumber(Math.round(p.marketValue * 0.85 / 500) * 500)}`}
                              value={bidAmount}
                              onChange={e => { setBidAmount(e.target.value); setBidMessage(null) }}
                            />
                            <button onClick={() => handleBid(p)}
                              disabled={!canAfford}
                              className={clsx('btn-primary text-sm px-4', !canAfford ? 'opacity-50 cursor-not-allowed' : '')}>
                              Bid
                            </button>
                          </div>
                          {bidMessage && (
                            <div className={clsx('text-xs p-2 rounded-lg', bidMessage.success ? 'bg-emerald-900 text-emerald-200' : 'bg-red-900 text-red-200')}>
                              {bidMessage.text}
                            </div>
                          )}
                          <div className="text-xs text-pitch-500 mt-2">
                            💡 Nilai pasar: {formatNumber(p.marketValue)} • Kontrak: {p.contract.contractYears}thn
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-pitch-500 text-center py-2">Transfer window tutup</div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* SELL TAB */}
      {tab === 'SELL' && (
        <div className="space-y-2">
          {myPlayers.map(p => {
            const ov = calculateOverall(p)
            const isSelected = sellPlayer?.id === p.id
            const profit = p.marketValue - p.transferFeeWhenJoined

            return (
              <div key={p.id}>
                <div onClick={() => setSellPlayer(isSelected ? null : p)}
                  className={clsx('card cursor-pointer transition-all flex items-center gap-3',
                    isSelected ? 'border-accent-yellow' : 'hover:border-pitch-400')}>
                  <div className={clsx('w-10 h-10 rounded-lg flex flex-col items-center justify-center shrink-0 text-xs font-black', ovColor(ov))}>
                    <span className="text-sm">{ov}</span>
                    <span className="text-[9px] opacity-75">{p.position}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate">{p.name}</div>
                    <div className="text-xs text-pitch-400">
                      {p.age}thn • Kontrak {p.contract.contractYears}thn
                      {profit > 0 && <span className="text-accent-green ml-2">+{formatNumber(profit)} profit</span>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-accent-yellow font-bold text-sm">{formatNumber(p.marketValue)}</div>
                    <div className="text-xs text-pitch-500">{formatNumber(p.contract.weeklySalary)}/mg</div>
                  </div>
                </div>

                {isSelected && (
                  <div className="bg-pitch-800 border border-pitch-600 border-t-0 rounded-b-xl p-4 animate-slide-up">
                    <div className="text-sm text-pitch-300 mb-3">Pilih harga jual:</div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { pct: 0.8,  label: 'Murah',  sublabel: '80% nilai' },
                        { pct: 1.0,  label: 'Normal', sublabel: '100% nilai' },
                        { pct: 1.15, label: 'Mahal',  sublabel: '115% nilai' },
                      ].map(opt => {
                        const fee = Math.round(p.marketValue * opt.pct / 500) * 500
                        return (
                          <button key={opt.pct}
                            onClick={() => game.isTransferWindow ? handleSell(p, opt.pct) : null}
                            disabled={!game.isTransferWindow}
                            className={clsx('card text-center py-3 transition-all',
                              game.isTransferWindow ? 'hover:border-accent-yellow cursor-pointer' : 'opacity-40 cursor-not-allowed')}>
                            <div className="font-bold text-sm">{opt.label}</div>
                            <div className="text-accent-yellow text-xs mt-0.5">{formatNumber(fee)}</div>
                            <div className="text-pitch-500 text-xs">{opt.sublabel}</div>
                          </button>
                        )
                      })}
                    </div>
                    {!game.isTransferWindow && (
                      <div className="text-xs text-pitch-500 text-center mt-2">Transfer window tutup</div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

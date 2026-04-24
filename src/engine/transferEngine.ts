import type { Player, Club, GameState, TransferRecord, TransferBid } from '@/types'
import { calculateMarketValue, calculateExpectedSalary } from '@/generators/playerGenerator'
import { generatePlayer } from '@/generators/playerGenerator'
import { nanoid } from '@/utils/nanoid'
import { randInt, pickRandom } from '@/utils/mathUtils'

// ─── TRANSFER MARKET GENERATION ───────────────────────────────────────────────

/**
 * Generate a pool of players available on the transfer market.
 * Mix of CPU squad players listed for transfer + free agents.
 */
export function generateTransferMarket(state: GameState): Player[] {
  const allCPUPlayers = state.allPlayers.filter(p =>
    !state.players.some(mp => mp.id === p.id)
  )

  // 30% of CPU players "available" — sorted by how transferable they are
  const listed = allCPUPlayers
    .filter(() => Math.random() < 0.30)
    .slice(0, 25)

  // Generate 5 free agents
  const freeAgents: Player[] = Array.from({ length: 5 }, () => {
    const p = generatePlayer({ age: randInt(28, 34) })
    return { ...p, contract: { ...p.contract, weeklySalary: Math.round(p.contract.weeklySalary * 0.6 / 100) * 100 }, marketValue: Math.round(p.marketValue * 0.7 / 500) * 500 }
  })

  return [...listed, ...freeAgents]
}

// ─── BID VALIDATION ───────────────────────────────────────────────────────────

export interface BidResult {
  success:    boolean
  message:    string
  finalFee?:  number
}

export function placeBid(
  state:    GameState,
  playerId: string,
  bidFee:   number,
): BidResult {
  const player = state.allPlayers.find(p => p.id === playerId)
  if (!player) return { success: false, message: 'Pemain tidak ditemukan.' }

  if (!state.isTransferWindow) {
    return { success: false, message: 'Transfer window sedang tutup.' }
  }

  if (state.club.finances.balance < bidFee) {
    return { success: false, message: `Budget tidak cukup. Dibutuhkan ${bidFee.toLocaleString()}, tersedia ${state.club.finances.balance.toLocaleString()}.` }
  }

  const marketValue = player.marketValue
  const minAcceptable = marketValue * 0.85

  if (bidFee < minAcceptable) {
    const counter = Math.round(marketValue * pickRandom([0.95, 1.0, 1.05]) / 500) * 500
    return {
      success: false,
      message: `Tawaran terlalu rendah. Klub meminta minimal ${counter.toLocaleString()}.`,
    }
  }

  // Check salary negotiation
  const { fair: expectedSalary } = calculateExpectedSalary(player)

  return {
    success:  true,
    message:  `Tawaran diterima! Sekarang negosiasi kontrak dengan agen (gaji yang diminta: ${expectedSalary.toLocaleString()}/pekan).`,
    finalFee: bidFee,
  }
}

// ─── COMPLETE TRANSFER ────────────────────────────────────────────────────────

export interface TransferCompletion {
  newState:   GameState
  record:     TransferRecord
}

export function completeBuyTransfer(
  state:      GameState,
  player:     Player,
  fee:        number,
  weeklySalary:number,
  contractYears:number,
): TransferCompletion {
  const record: TransferRecord = {
    playerId:   player.id,
    fromClubId: null,
    toClubId:   state.club.id,
    fee,
    season:     state.season,
    week:       state.week,
    type:       'BUY',
  }

  const newPlayer: Player = {
    ...player,
    contract: {
      ...player.contract,
      weeklySalary,
      contractYears,
      signingBonus: 0,
    },
    joinedSeason: state.season,
    joinedWeek:   state.week,
    transferFeeWhenJoined: fee,
    status: {
      ...player.status,
      moral: Math.min(10, player.status.moral + 1),  // happy to join
    },
  }

  const newState: GameState = {
    ...state,
    players: [...state.players, newPlayer],
    club: {
      ...state.club,
      finances: {
        ...state.club.finances,
        balance:          state.club.finances.balance - fee,
        transferBudget:   Math.max(0, state.club.finances.transferBudget - fee),
        seasonExpenditure:state.club.finances.seasonExpenditure + fee,
      },
    },
    transferHistory: [...state.transferHistory, record],
    transferWindowBids: state.transferWindowBids + 1,
  }

  return { newState, record }
}

export function completeSellTransfer(
  state:    GameState,
  playerId: string,
  fee:      number,
): TransferCompletion {
  const player = state.players.find(p => p.id === playerId)
  if (!player) throw new Error('Player not found')

  const record: TransferRecord = {
    playerId,
    fromClubId: state.club.id,
    toClubId:   'CPU',
    fee,
    season:     state.season,
    week:       state.week,
    type:       'SELL',
  }

  const newState: GameState = {
    ...state,
    players: state.players.filter(p => p.id !== playerId),
    lineup: {
      ...state.lineup,
      playerIds: state.lineup.playerIds.filter(id => id !== playerId),
      benchIds:  state.lineup.benchIds.filter(id => id !== playerId),
    },
    club: {
      ...state.club,
      finances: {
        ...state.club.finances,
        balance:      state.club.finances.balance + fee,
        seasonIncome: state.club.finances.seasonIncome + fee,
      },
    },
    transferHistory: [...state.transferHistory, record],
  }

  return { newState, record }
}

// ─── CPU TRANSFER ACTIVITY ────────────────────────────────────────────────────

/**
 * Simulate CPU clubs buying/selling players between themselves.
 * Called at transfer window open.
 */
export function simulateCPUTransfers(state: GameState): GameState {
  // Simple simulation — just update some CPU player market values
  const updatedAllPlayers = state.allPlayers.map(p => ({
    ...p,
    marketValue: calculateMarketValue(p, state.division),
  }))

  return { ...state, allPlayers: updatedAllPlayers }
}

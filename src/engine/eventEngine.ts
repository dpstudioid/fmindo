import type { GameState, InboxMessage, Player } from '@/types'
import { nanoid } from '@/utils/nanoid'
import { randInt, pickRandom } from '@/utils/mathUtils'

// ─── EVENT TYPES ──────────────────────────────────────────────────────────────

export type GameEventType =
  | 'PLAYER_UNHAPPY'
  | 'CONTRACT_EXPIRY'
  | 'FORM_BOOST'
  | 'INJURY_WARNING'
  | 'SPONSOR_OFFER'
  | 'BUDGET_WARNING'
  | 'YOUNG_TALENT_NOTICE'
  | 'RIVAL_STATEMENT'
  | 'BOARD_PRESSURE'
  | 'FAN_UNREST'
  | 'PLAYER_MILESTONE'
  | 'WEATHER_WARNING'
  | 'TRANSFER_OFFER_RECEIVED'

// ─── EVENT GENERATOR ─────────────────────────────────────────────────────────

export function generateWeeklyEvents(state: GameState): InboxMessage[] {
  const messages: InboxMessage[] = []
  const roll = Math.random()

  // ── CONTRACT EXPIRY (always check) ─────────────────────────────────────────
  const expiring = state.players.filter(p => p.contract.contractYears <= 1 && p.contract.contractYears > 0)
  if (expiring.length > 0 && Math.random() < 0.2) {
    const p = pickRandom(expiring)
    messages.push(buildMessage('PLAYER', 'NORMAL',
      `📋 Kontrak ${p.name} Hampir Habis`,
      `${p.name} memiliki ${p.contract.contractYears} musim kontrak tersisa. Pertimbangkan perpanjangan agar tidak pergi gratis.`,
      [
        { label: 'Perpanjang Sekarang', action: 'EXTEND_CONTRACT', payload: { playerId: p.id } },
        { label: 'Jual ke Bursa', action: 'LIST_TRANSFER', payload: { playerId: p.id } },
        { label: 'Nanti', action: 'LATER', payload: {} },
      ],
      state.season, state.week
    ))
  }

  // ── PLAYER UNHAPPY (if moral < 4) ──────────────────────────────────────────
  const unhappy = state.players.filter(p => p.status.moral < 4 && p.status.moral > 0)
  if (unhappy.length > 0 && Math.random() < 0.25) {
    const p = pickRandom(unhappy)
    messages.push(buildMessage('PLAYER', 'HIGH',
      `😤 ${p.name} Tidak Puas`,
      `Moral ${p.name} sangat rendah (${p.status.moral}/10). ${
        p.careerStats.totalApps < 5
          ? 'Dia merasa tidak mendapat cukup menit bermain.'
          : 'Dia kecewa dengan performa tim belakangan ini.'
      }`,
      [
        { label: 'Bicara dengan Mereka', action: 'PLAYER_TALK', payload: { playerId: p.id } },
        { label: 'Jual ke Bursa', action: 'LIST_TRANSFER', payload: { playerId: p.id } },
        { label: 'Abaikan', action: 'IGNORE', payload: {} },
      ],
      state.season, state.week
    ))
  }

  // ── BUDGET WARNING ─────────────────────────────────────────────────────────
  const wages = state.players.reduce((s, p) => s + p.contract.weeklySalary, 0)
    + state.staff.reduce((s, st) => s + st.weeklySalary, 0)
  if (state.club.finances.balance < wages * 3 && Math.random() < 0.3) {
    messages.push(buildMessage('SYSTEM', 'HIGH',
      '⚠️ Peringatan Keuangan',
      `Saldo hanya cukup untuk ${Math.floor(state.club.finances.balance / Math.max(1, wages))} pekan ke depan. Pertimbangkan menjual pemain atau mencari sponsor baru.`,
      [{ label: 'Lihat Keuangan', action: 'VIEW_FINANCE', payload: {} }],
      state.season, state.week
    ))
  }

  // ── SPONSOR OFFER (occasional) ─────────────────────────────────────────────
  if (roll < 0.05 && state.club.reputation > 20) {
    const value = randInt(500, state.club.reputation * 50)
    const sponsors = ['PT Garuda Energi', 'Bank Nusantara', 'Kopi Semeru', 'Batik Nusantara', 'Telko Indonesia']
    const name = pickRandom(sponsors)
    messages.push(buildMessage('TRANSFER', 'NORMAL',
      `💼 Tawaran Sponsor Baru: ${name}`,
      `${name} menawarkan kontrak sponsor senilai ${value.toLocaleString()}/pekan selama 1 musim. Apakah Anda menerima?`,
      [
        { label: `Terima (+${value.toLocaleString()}/mg)`, action: 'ACCEPT_SPONSOR', payload: { name, value } },
        { label: 'Tolak', action: 'REJECT_SPONSOR', payload: {} },
      ],
      state.season, state.week
    ))
  }

  // ── PLAYER MILESTONE ───────────────────────────────────────────────────────
  const milestone = state.players.find(p =>
    p.careerStats.totalApps > 0 &&
    [10, 25, 50, 100, 150, 200].includes(p.careerStats.totalApps)
  )
  if (milestone && Math.random() < 0.4) {
    messages.push(buildMessage('PLAYER', 'LOW',
      `🎉 ${milestone.name} Capai ${milestone.careerStats.totalApps} Penampilan`,
      `${milestone.name} baru saja menyelesaikan penampilan ke-${milestone.careerStats.totalApps} untuk ${state.club.name}. Terima kasih atas dedikasinya!`,
      [{ label: 'Akui Pencapaian', action: 'ACKNOWLEDGE', payload: {} }],
      state.season, state.week
    ))
  }

  // ── BOARD PRESSURE (if losing streak) ────────────────────────────────────
  const myRow = state.league.table.find(r => r.clubId === state.club.id)
  if (myRow && myRow.form.length >= 3) {
    const recentForm = myRow.form.slice(-3).join('')
    if (recentForm === 'LLL' && Math.random() < 0.4) {
      messages.push(buildMessage('BOARD', 'URGENT',
        '⚠️ Board Tidak Puas',
        `Tiga kekalahan berturut-turut sangat mengecewakan. Board mengharapkan perbaikan segera. Jika performa tidak membaik, posisi Anda mungkin terancam.`,
        [{ label: 'Mengerti, akan diperbaiki', action: 'ACKNOWLEDGE', payload: {} }],
        state.season, state.week
      ))
    }
  }

  // ── FAN UNREST (if low mood) ───────────────────────────────────────────────
  if (state.club.fanMood <= 3 && Math.random() < 0.3) {
    messages.push(buildMessage('SYSTEM', 'HIGH',
      '😤 Suporter Tidak Puas',
      `Mood suporter sangat rendah (${state.club.fanMood}/10). Pendapatan tiket terpengaruh dan tekanan meningkat. Raih kemenangan untuk meredakan situasi.`,
      [{ label: 'Mengerti', action: 'ACKNOWLEDGE', payload: {} }],
      state.season, state.week
    ))
  }

  // ── YOUNG TALENT NOTICE ────────────────────────────────────────────────────
  const youngTalent = state.players.find(p => p.age <= 20 && p.status.form >= 8)
  if (youngTalent && Math.random() < 0.1) {
    messages.push(buildMessage('PLAYER', 'LOW',
      `⭐ ${youngTalent.name} Menunjukkan Performa Gemilang`,
      `${youngTalent.name} (${youngTalent.age}thn) sedang dalam performa terbaik dengan form ${youngTalent.status.form}/10. Berikan lebih banyak menit bermain untuk akselerasi perkembangannya.`,
      [{ label: 'Siap!', action: 'ACKNOWLEDGE', payload: {} }],
      state.season, state.week
    ))
  }

  // ── TRANSFER OFFER RECEIVED (for good players) ─────────────────────────────
  const transferTarget = state.players.find(p =>
    p.marketValue > 20_000 &&
    !p.contract.noTransferClause &&
    Math.random() < 0.03
  )
  if (transferTarget) {
    const offerValue = Math.round(transferTarget.marketValue * (1.1 + Math.random() * 0.3) / 500) * 500
    const clubs = ['Persib Bandung', 'Persija Jakarta', 'Bali United', 'PSM Makassar', 'Arema FC']
    const buyerClub = pickRandom(clubs)
    messages.push(buildMessage('TRANSFER', 'HIGH',
      `💰 Tawaran untuk ${transferTarget.name}`,
      `${buyerClub} mengajukan tawaran resmi sebesar ${offerValue.toLocaleString()} untuk ${transferTarget.name}. Nilai pasar saat ini: ${transferTarget.marketValue.toLocaleString()}.`,
      [
        { label: `Terima +${offerValue.toLocaleString()}`, action: 'ACCEPT_TRANSFER', payload: { playerId: transferTarget.id, fee: offerValue } },
        { label: 'Tolak', action: 'REJECT_TRANSFER', payload: { playerId: transferTarget.id } },
        { label: 'Negosiasi', action: 'NEGOTIATE_TRANSFER', payload: { playerId: transferTarget.id, fee: offerValue } },
      ],
      state.season, state.week
    ))
  }

  return messages
}

// ─── HELPER ───────────────────────────────────────────────────────────────────

function buildMessage(
  category: InboxMessage['category'],
  priority: InboxMessage['priority'],
  title: string,
  body: string,
  choices: InboxMessage['choices'],
  season: number,
  week: number,
): InboxMessage {
  return {
    id:           nanoid(),
    season,
    week,
    category,
    priority,
    title,
    body,
    isRead:       false,
    isUrgent:     priority === 'URGENT',
    choices,
    chosenAction: null,
    expiresWeek:  week + 3,
  }
}

// ─── PROCESS INBOX CHOICE ─────────────────────────────────────────────────────

export function processInboxChoice(
  state: GameState,
  messageId: string,
  action: string,
): GameState {
  const message = state.inbox.find(m => m.id === messageId)
  if (!message) return state

  let newState = { ...state }

  switch (action) {
    case 'ACCEPT_SPONSOR': {
      const payload = message.choices.find(c => c.action === action)?.payload as { name: string; value: number } | undefined
      if (payload) {
        newState = {
          ...newState,
          club: {
            ...newState.club,
            finances: {
              ...newState.club.finances,
              sponsorIncome: newState.club.finances.sponsorIncome + payload.value,
            },
          },
        }
      }
      break
    }

    case 'ACCEPT_TRANSFER': {
      const payload = message.choices.find(c => c.action === action)?.payload as { playerId: string; fee: number } | undefined
      if (payload) {
        newState = {
          ...newState,
          players: newState.players.filter(p => p.id !== payload.playerId),
          lineup: {
            ...newState.lineup,
            playerIds: newState.lineup.playerIds.filter(id => id !== payload.playerId),
            benchIds:  newState.lineup.benchIds.filter(id => id !== payload.playerId),
          },
          club: {
            ...newState.club,
            finances: {
              ...newState.club.finances,
              balance: newState.club.finances.balance + payload.fee,
              seasonIncome: newState.club.finances.seasonIncome + payload.fee,
            },
          },
        }
      }
      break
    }

    case 'PLAYER_TALK': {
      const payload = message.choices.find(c => c.action === action)?.payload as { playerId: string } | undefined
      if (payload) {
        newState = {
          ...newState,
          players: newState.players.map(p =>
            p.id === payload.playerId
              ? { ...p, status: { ...p.status, moral: Math.min(10, p.status.moral + 1.5) } }
              : p
          ),
        }
      }
      break
    }
  }

  return newState
}

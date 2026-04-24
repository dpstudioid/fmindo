import { useState } from 'react'
import { useGameStore, selectGame } from '@/store'
import { useNavigate } from 'react-router-dom'
import { nanoid } from '@/utils/nanoid'
import { pickRandom } from '@/utils/mathUtils'
import clsx from 'clsx'

// ─── TYPES ────────────────────────────────────────────────────────────────────

type JournalistType = 'NATIONAL' | 'LOCAL' | 'TABLOID' | 'ANALYST'
type AnswerType = 'CONFIDENT' | 'CAUTIOUS' | 'DIPLOMATIC' | 'DEFLECT'

interface Question {
  id: string
  journalist: JournalistType
  journalistName: string
  text: string
  answers: Answer[]
  context: string
}

interface Answer {
  type: AnswerType
  label: string
  text: string
  effect: {
    managerRep?: number
    playerMoral?: number
    chemistry?: number
    fanMood?: number
    msg: string
  }
}

// ─── JOURNALIST PROFILES ─────────────────────────────────────────────────────

const JOURNALIST_ICONS: Record<JournalistType, string> = {
  NATIONAL: '📺',
  LOCAL: '📰',
  TABLOID: '📸',
  ANALYST: '📊',
}

const JOURNALIST_LABELS: Record<JournalistType, string> = {
  NATIONAL: 'Media Nasional',
  LOCAL: 'Media Lokal',
  TABLOID: 'Tabloid',
  ANALYST: 'Analis Taktik',
}

const JOURNALIST_NAMES: Record<JournalistType, string[]> = {
  NATIONAL: ['Andi Kurniawan', 'Budi Santosa', 'Rizky Pratama', 'Siti Rahayu'],
  LOCAL: ['Pak Hendra', 'Bu Dewi', 'Mas Doni', 'Mbak Fitri'],
  TABLOID: ['Bombastis', 'Kontroversial', 'Skandal Daily', 'Gosip FC'],
  ANALYST: ['Coach Analitik', 'Data Football ID', 'Taktik Nusantara', 'Stats Indonesia'],
}

// ─── QUESTION GENERATOR ───────────────────────────────────────────────────────

function generateQuestions(state: ReturnType<typeof selectGame>): Question[] {
  if (!state) return []

  const questions: Question[] = []
  const { manager, club, league, week, season, players, division } = state

  const sorted = [...league.table].sort((a, b) =>
    b.points - a.points || (b.gf - b.ga) - (a.gf - a.ga)
  )
  const myRow   = sorted.find(r => r.clubId === club.id)
  const pos     = myRow?.position ?? 0
  const pts     = myRow?.points ?? 0
  const wins    = myRow?.won ?? 0
  const losses  = myRow?.lost ?? 0
  const divName = division === 1 ? 'Liga Premier' : division === 2 ? 'Liga Nusantara' : 'Liga Daerah'

  const recentFive = state.schedule
    .filter(m => m.isPlayed && (m.homeClubId === club.id || m.awayClubId === club.id))
    .slice(-3)
  const lastResult  = recentFive[recentFive.length - 1]
  const isHomeL     = lastResult?.homeClubId === club.id
  const recentWin   = lastResult?.report
    ? (isHomeL ? lastResult.report.homeScore > lastResult.report.awayScore
                : lastResult.report.awayScore > lastResult.report.homeScore)
    : false

  const expiring  = players.filter(p => p.contract.contractYears <= 1)
  const topScorer = [...players].sort((a, b) =>
    b.careerStats.totalGoals - a.careerStats.totalGoals
  )[0]

  // Q1 – Performa terkini
  questions.push({
    id: nanoid(),
    journalist: 'NATIONAL',
    journalistName: pickRandom(JOURNALIST_NAMES.NATIONAL),
    context: `Pekan ${week}, Posisi ${pos} di ${divName}`,
    text: `Posisi ${pos} dengan ${pts} poin. Bagaimana pandangan Anda tentang performa tim musim ini?`,
    answers: [
      {
        type: 'CONFIDENT',
        label: '"Kami di jalur yang benar"',
        text: 'Tim kami berkembang dengan sangat baik. Kami percaya diri bisa mencapai target.',
        effect: { managerRep: recentWin ? +2 : -1, msg: recentWin ? 'Kepercayaan diri terbaca positif!' : 'Media skeptis dengan pernyataan Anda.' },
      },
      {
        type: 'CAUTIOUS',
        label: '"Masih banyak yang harus diperbaiki"',
        text: 'Ada banyak ruang untuk peningkatan. Kami fokus pada proses, bukan hanya hasil.',
        effect: { managerRep: +1, msg: 'Media menghargai kejujuran Anda.' },
      },
      {
        type: 'DIPLOMATIC',
        label: '"Kami ambil satu laga satu-satu"',
        text: 'Kami tidak melihat terlalu jauh ke depan. Fokus pada pertandingan berikutnya.',
        effect: { managerRep: +1, playerMoral: +0.2, msg: 'Jawaban bijaksana, tim merasa terlindungi.' },
      },
      {
        type: 'DEFLECT',
        label: '"Tanya saja pemain saya"',
        text: 'Semua yang perlu dikatakan sudah ada di lapangan. Pemain yang berbicara.',
        effect: { managerRep: -1, chemistry: +0.3, msg: 'Media kecewa, tapi pemain merasa dihargai.' },
      },
    ],
  })

  // Q2 – Taktik (Analis)
  questions.push({
    id: nanoid(),
    journalist: 'ANALYST',
    journalistName: pickRandom(JOURNALIST_NAMES.ANALYST),
    context: `${wins}M ${myRow?.drawn ?? 0}S ${losses}K musim ini`,
    text: 'Formasi Anda terlihat berubah-ubah. Apakah ada filosofi taktis yang menjadi pegangan?',
    answers: [
      {
        type: 'CONFIDENT',
        label: '"Fleksibilitas adalah kunci"',
        text: 'Filosofi saya: adaptasi terhadap lawan. Tidak ada formasi terbaik, hanya konteks terbaik.',
        effect: { managerRep: +3, msg: 'Para analis terkesan. Reputasi taktis naik!' },
      },
      {
        type: 'CAUTIOUS',
        label: '"Kami masih bereksperimen"',
        text: 'Kami sedang mencari kombinasi terbaik. Proses evaluasi masih berlangsung.',
        effect: { managerRep: +0, msg: 'Jawaban aman, tidak ada dampak signifikan.' },
      },
      {
        type: 'DIPLOMATIC',
        label: '"Pemain yang menentukan formasi"',
        text: 'Saya percaya formasi harus mengikuti kekuatan pemain, bukan sebaliknya.',
        effect: { managerRep: +2, playerMoral: +0.3, msg: 'Filosofi yang mengesankan para ahli!' },
      },
      {
        type: 'DEFLECT',
        label: '"Itu rahasia profesional"',
        text: 'Saya tidak akan membocorkan strategi kepada lawan potensial kami.',
        effect: { managerRep: -2, msg: 'Analis kecewa. Reputasi taktis turun sedikit.' },
      },
    ],
  })

  // Q3 – Transfer (jika ada pemain expiring)
  if (expiring.length > 0) {
    questions.push({
      id: nanoid(),
      journalist: 'LOCAL',
      journalistName: pickRandom(JOURNALIST_NAMES.LOCAL),
      context: `${expiring.length} pemain kontrak habis musim ini`,
      text: `${expiring.length} pemain akan habis kontrak. Apakah ${club.name} siap menghadapi kemungkinan kehilangan mereka?`,
      answers: [
        {
          type: 'CONFIDENT',
          label: '"Kami sudah bicara dengan mereka"',
          text: 'Negosiasi sudah berjalan dengan baik. Kami optimis akan ada kesepakatan.',
          effect: { managerRep: +1, playerMoral: +0.5, msg: 'Pemain merasa dihargai!' },
        },
        {
          type: 'CAUTIOUS',
          label: '"Situasi masih berkembang"',
          text: 'Ini adalah proses yang wajar dalam sepak bola profesional. Kami kelola dengan baik.',
          effect: { managerRep: +1, msg: 'Pernyataan profesional.' },
        },
        {
          type: 'DIPLOMATIC',
          label: '"Kontrak bukan prioritas utama"',
          text: 'Kami fokus pada performa tim. Urusan kontrak akan diselesaikan pada waktu yang tepat.',
          effect: { managerRep: 0, chemistry: -0.2, msg: 'Pemain khawatir tidak diprioritaskan.' },
        },
        {
          type: 'DEFLECT',
          label: '"Tidak ada yang perlu dikhawatirkan"',
          text: 'Kami tidak akan membahas urusan internal kepada media.',
          effect: { managerRep: -1, msg: 'Media curiga ada masalah tersembunyi.' },
        },
      ],
    })
  }

  // Q4 – Tabloid (sensasional)
  if (losses >= 2) {
    questions.push({
      id: nanoid(),
      journalist: 'TABLOID',
      journalistName: pickRandom(JOURNALIST_NAMES.TABLOID),
      context: `${losses} kekalahan belakangan ini`,
      text: `Ada rumor bahwa beberapa pemain senior tidak puas dengan gaya kepemimpinan Anda. Bagaimana tanggapan Anda?`,
      answers: [
        {
          type: 'CONFIDENT',
          label: '"Gosip murahan!"',
          text: 'Itu sama sekali tidak benar. Squad kami solid dan berkomitmen penuh.',
          effect: { managerRep: losses > 3 ? -2 : +1, chemistry: +0.5, msg: 'Tim bersatu melawan isu ini!' },
        },
        {
          type: 'DIPLOMATIC',
          label: '"Saya hargai setiap masukan"',
          text: 'Saya selalu membuka pintu untuk dialog. Komunikasi adalah kunci kesuksesan tim.',
          effect: { managerRep: +2, playerMoral: +0.5, msg: 'Respons matang yang dihargai semua pihak.' },
        },
        {
          type: 'CAUTIOUS',
          label: '"Kami menyelesaikan internal"',
          text: 'Semua masalah diselesaikan secara internal. Tidak perlu diekspos ke publik.',
          effect: { managerRep: +1, msg: 'Jawaban profesional.' },
        },
        {
          type: 'DEFLECT',
          label: '"Tidak layak dijawab"',
          text: 'Saya tidak akan merespons pertanyaan berbasis gosip tanpa dasar.',
          effect: { fanMood: -0.5, chemistry: -0.3, msg: 'Media menulis artikel negatif tentang Anda.' },
        },
      ],
    })
  }

  // Q5 – Target musim (National)
  if (week <= 5 || season === 1) {
    questions.push({
      id: nanoid(),
      journalist: 'NATIONAL',
      journalistName: pickRandom(JOURNALIST_NAMES.NATIONAL),
      context: `Musim ${season} baru dimulai`,
      text: `Apa target realistis ${club.name} untuk musim ${season} ini?`,
      answers: [
        {
          type: 'CONFIDENT',
          label: division === 3 ? '"Kami kejar promosi!"' : '"Kami kejar gelar!"',
          text: division === 3
            ? 'Target kami jelas: promosi ke Liga Nusantara. Dan kami akan berusaha keras untuk itu.'
            : 'Tidak ada yang lebih menarik dari gelar. Itulah yang kami kejar.',
          effect: { managerRep: +1, playerMoral: +0.5, fanMood: +0.5, msg: 'Target ambisius membangkitkan semangat!' },
        },
        {
          type: 'CAUTIOUS',
          label: '"Kami bangun fondasi yang kuat"',
          text: 'Musim ini fokus kami adalah membangun tim yang solid untuk jangka panjang.',
          effect: { managerRep: +2, msg: 'Pandangan jangka panjang diapresiasi media.' },
        },
        {
          type: 'DIPLOMATIC',
          label: '"Setiap pertandingan adalah target"',
          text: 'Kami tidak menetapkan target angka. Fokus pada proses, hasilnya mengikuti.',
          effect: { managerRep: +1, chemistry: +0.3, msg: 'Tim merasa tidak tertekan — fokus pada bermain.' },
        },
        {
          type: 'DEFLECT',
          label: '"Biarkan pemain yang berbicara"',
          text: 'Performa di lapangan lebih berbicara daripada janji-janji.',
          effect: { managerRep: -1, msg: 'Media kecewa tidak mendapat headline yang menarik.' },
        },
      ],
    })
  }

  // Top scorer highlight (local)
  if (topScorer && topScorer.careerStats.totalGoals >= 3) {
    questions.push({
      id: nanoid(),
      journalist: 'LOCAL',
      journalistName: pickRandom(JOURNALIST_NAMES.LOCAL),
      context: `${topScorer.name} top scorer klub`,
      text: `${topScorer.name} tampil luar biasa musim ini. Bagaimana Anda melihat perkembangan pemain ini?`,
      answers: [
        {
          type: 'CONFIDENT',
          label: '"Dia pemain kelas dunia"',
          text: `${topScorer.name} adalah salah satu talenta terbaik yang pernah saya tangani. Kami sangat bangga.`,
          effect: { playerMoral: +1, managerRep: +1, fanMood: +0.5, msg: `${topScorer.name} sangat termotivasi!` },
        },
        {
          type: 'DIPLOMATIC',
          label: '"Tim yang membuatnya bersinar"',
          text: `Tanpa dukungan tim, tidak ada satu pun pemain bisa bersinar. ${topScorer.name} dibantu rekan-rekannya.`,
          effect: { chemistry: +0.5, managerRep: +1, msg: 'Semangat tim meningkat!' },
        },
        {
          type: 'CAUTIOUS',
          label: '"Masih banyak ruang berkembang"',
          text: `${topScorer.name} punya potensi besar. Kami terus mendorong untuk yang terbaik.`,
          effect: { playerMoral: +0.5, managerRep: +1, msg: 'Pemain termotivasi untuk terus berkembang.' },
        },
        {
          type: 'DEFLECT',
          label: '"Tanya saja sendiri ke dia"',
          text: `Lebih baik Anda langsung berbicara dengan ${topScorer.name} soal performanya.`,
          effect: { managerRep: -1, msg: 'Media kecewa dengan respons singkat Anda.' },
        },
      ],
    })
  }

  return questions.slice(0, 4) // Max 4 pertanyaan
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────

export default function PressConferencePage() {
  const navigate = useNavigate()
  const game     = useGameStore(selectGame)
  const update   = useGameStore(s => s.updateGame)

  const [questions] = useState(() => generateQuestions(game))
  const [currentQ,  setCurrentQ]  = useState(0)
  const [answered,  setAnswered]  = useState<Record<string, Answer>>({})
  const [done,      setDone]      = useState(false)
  const [effects,   setEffects]   = useState<string[]>([])

  if (!game) return null

  function handleAnswer(q: Question, answer: Answer) {
    if (answered[q.id]) return

    const newAnswered = { ...answered, [q.id]: answer }
    setAnswered(newAnswered)
    setEffects(prev => [...prev, answer.effect.msg])

    // Apply effects to game state
    update(s => {
      let managerRep = s.manager.reputation
      if (answer.effect.managerRep) managerRep = Math.max(1, Math.min(100, managerRep + answer.effect.managerRep))

      let fanMood = s.club.fanMood
      if (answer.effect.fanMood) fanMood = Math.max(1, Math.min(10, fanMood + answer.effect.fanMood))

      let chemistry = s.club.fanLoyalty
      if (answer.effect.chemistry) chemistry = Math.max(1, Math.min(10, chemistry + answer.effect.chemistry))

      const players = answer.effect.playerMoral
        ? s.players.map(p => ({
            ...p,
            status: {
              ...p.status,
              moral: Math.max(1, Math.min(10, p.status.moral + (answer.effect.playerMoral ?? 0))),
            },
          }))
        : s.players

      // Add press conference message to inbox
      const inboxMsg = {
        id: nanoid(),
        season: s.season,
        week: s.week,
        category: 'MEDIA' as const,
        priority: 'LOW' as const,
        title: `📸 Press Conference Selesai`,
        body: `Anda menjawab ${Object.keys(newAnswered).length} pertanyaan wartawan. ${answer.effect.msg}`,
        isRead: false,
        isUrgent: false,
        choices: [],
        chosenAction: null,
        expiresWeek: null,
      }

      return {
        ...s,
        manager: { ...s.manager, reputation: managerRep },
        club: { ...s.club, fanMood, fanLoyalty },
        players,
        inbox: [inboxMsg, ...s.inbox],
      }
    })

    // Move to next question after delay
    setTimeout(() => {
      if (currentQ < questions.length - 1) {
        setCurrentQ(currentQ + 1)
      } else {
        setDone(true)
      }
    }, 800)
  }

  if (done) {
    return (
      <div className="p-4 max-w-xl mx-auto space-y-4">
        <div className="card text-center py-8">
          <div className="text-5xl mb-4">🎤</div>
          <h2 className="text-xl font-black mb-2">Press Conference Selesai</h2>
          <p className="text-pitch-400 text-sm mb-6">
            Anda telah menjawab semua pertanyaan wartawan. Respons Anda akan mempengaruhi persepsi media dan moral tim.
          </p>

          <div className="space-y-2 mb-6 text-left">
            <div className="label mb-2">Dampak Keputusan Anda:</div>
            {effects.map((e, i) => (
              <div key={i} className="flex items-start gap-2 text-sm text-pitch-300">
                <span className="text-accent-green mt-0.5">•</span>
                <span>{e}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {Object.entries(answered).map(([qId, answer]) => {
              const q = questions.find(q => q.id === qId)
              if (!q) return null
              return (
                <div key={qId} className="bg-pitch-800 rounded-lg p-3 text-left">
                  <div className="text-xs text-pitch-400 mb-1">
                    {JOURNALIST_ICONS[q.journalist]} {JOURNALIST_LABELS[q.journalist]}
                  </div>
                  <div className="text-xs text-pitch-300 mb-1">{q.text}</div>
                  <div className="text-xs text-accent-green font-semibold">→ {answer.label}</div>
                </div>
              )
            })}
          </div>

          <button onClick={() => navigate('/game')} className="btn-primary mt-4 w-full">
            Kembali ke Dashboard
          </button>
        </div>
      </div>
    )
  }

  const q = questions[currentQ]

  return (
    <div className="p-4 max-w-xl mx-auto space-y-4 pb-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-black">🎤 Press Conference</h1>
        <span className="text-sm text-pitch-400">{currentQ + 1} / {questions.length}</span>
      </div>

      {/* Progress */}
      <div className="h-1 bg-pitch-700 rounded-full overflow-hidden">
        <div
          className="h-full bg-accent-green rounded-full transition-all duration-500"
          style={{ width: `${((currentQ) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question card */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-xl">{JOURNALIST_ICONS[q.journalist]}</span>
          <div>
            <div className="font-bold text-sm">{q.journalistName}</div>
            <div className="text-xs text-pitch-400">{JOURNALIST_LABELS[q.journalist]}</div>
          </div>
          <span className="ml-auto text-xs text-pitch-500 text-right">{q.context}</span>
        </div>

        <div className="bg-pitch-800 rounded-lg p-3 mb-4">
          <p className="text-sm leading-relaxed">"{q.text}"</p>
        </div>

        {answered[q.id] ? (
          <div className="text-center py-4">
            <div className="text-accent-green text-sm font-bold animate-pulse">✓ Jawaban tercatat...</div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="label mb-2">Pilih jawaban Anda:</div>
            {q.answers.map(answer => (
              <button
                key={answer.type}
                onClick={() => handleAnswer(q, answer)}
                className="w-full text-left card hover:border-accent-green/50 transition-all group"
              >
                <div className="flex items-start gap-3">
                  <span className={clsx('text-xs font-bold px-2 py-0.5 rounded mt-0.5 shrink-0', {
                    'bg-accent-green/20 text-accent-green': answer.type === 'CONFIDENT',
                    'bg-blue-500/20 text-blue-400': answer.type === 'DIPLOMATIC',
                    'bg-yellow-500/20 text-yellow-400': answer.type === 'CAUTIOUS',
                    'bg-pitch-600 text-pitch-300': answer.type === 'DEFLECT',
                  })}>
                    {answer.type === 'CONFIDENT' ? '💪' :
                     answer.type === 'DIPLOMATIC' ? '🤝' :
                     answer.type === 'CAUTIOUS' ? '🛡️' : '🤐'}
                  </span>
                  <div>
                    <div className="text-sm font-semibold group-hover:text-accent-green transition-colors">
                      {answer.label}
                    </div>
                    <div className="text-xs text-pitch-400 mt-0.5">{answer.text}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Previous answers */}
      {currentQ > 0 && (
        <div className="space-y-2">
          <div className="label">Jawaban Sebelumnya:</div>
          {questions.slice(0, currentQ).map(prevQ => {
            const prevAns = answered[prevQ.id]
            if (!prevAns) return null
            return (
              <div key={prevQ.id} className="bg-pitch-800/60 rounded-lg p-2 text-xs text-pitch-400">
                <span className="mr-1">{JOURNALIST_ICONS[prevQ.journalist]}</span>
                {prevQ.text.substring(0, 50)}... →{' '}
                <span className="text-accent-green">{prevAns.label}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

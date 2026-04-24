import type { PlayerRegion } from '@/types'

// ─── DATABASE NAMA ────────────────────────────────────────────────────────────

const NAME_DATABASE: Record<PlayerRegion, { first: string[]; last: string[] }> = {
  jawa: {
    first: [
      'Budi','Agus','Eko','Wahyu','Rizky','Fajar','Bagas','Galih','Dimas','Raka',
      'Bayu','Aldi','Farel','Gibran','Arya','Satria','Rama','Andra','Dani','Hendra',
      'Rian','Joko','Slamet','Bambang','Sudarto','Teguh','Wawan','Yudi','Zaki','Adi',
      'Bimo','Candra','Dedy','Egi','Faisal','Gilang','Hadi','Ivan','Jaka','Krisna',
    ],
    last: [
      'Santoso','Saputra','Wijaya','Kusuma','Pratama','Wibowo','Nugroho','Permana',
      'Susanto','Hidayat','Firmansyah','Ramadhan','Maulana','Kurniawan','Setiawan',
      'Prasetyo','Purnomo','Hartanto','Suryadi','Budiman','Hakim','Irawan','Gunawan',
      'Lestari','Mulyadi','Nurdiana','Oktavian','Pangestu','Qodir','Raharjo',
    ],
  },
  sunda: {
    first: [
      'Asep','Dede','Ujang','Cecep','Iwan','Deni','Rendi','Teguh','Nanang','Encep',
      'Dudung','Mamang','Obon','Kang','Aa','Agip','Beben','Cucu','Dadan','Eep',
      'Firman','Gian','Hendra','Ijal','Jajang','Komar','Luki','Maman','Nana','Oji',
    ],
    last: [
      'Suhendar','Ginanjar','Mulyana','Hermawan','Suherman','Gunawan','Rukmana',
      'Sopandi','Rohman','Suhendra','Wijaksana','Permana','Suganda','Rakasiwi',
      'Nugraha','Koswara','Jatnika','Iskandar','Hamzah','Garnadi','Firmansyah',
    ],
  },
  batak: {
    first: [
      'Hotman','Parlindungan','Maruli','Tigor','Binsar','Lambok','Sahat','Togar',
      'Bornok','Haposan','Manahan','Nelson','Obaja','Pardomuan','Rotua','Soritua',
      'Tumpal','Ugamo','Victor','Wansen','Xaverius','Yanto','Zul','Amris','Balok',
    ],
    last: [
      'Siregar','Nasution','Lubis','Harahap','Panjaitan','Simanjuntak','Hutagalung',
      'Sinaga','Situmorang','Manurung','Gultom','Simbolon','Tobing','Tampubolon',
      'Siahaan','Nainggolan','Munthe','Lumbantobing','Purba','Pakpahan','Rajagukguk',
    ],
  },
  minang: {
    first: [
      'Fadli','Zulkifli','Hendri','Amri','Fauzi','Ridwan','Khairul','Ikhsan','Adek',
      'Roni','Syafri','Taufik','Umar','Vandri','Wendi','Yusrizal','Zainal','Afrizal',
      'Burhanudin','Chairul','Defri','Edy','Fendri','Gordi','Hamdi','Irfan','Jasmi',
    ],
    last: [
      'Rahman','Hakim','Putra','Amin','Sutan','Bagindo','Dt. Marajo','Piliang',
      'Caniago','Melayu','Koto','Panjang','Sikumbang','Tanjuang','Jambak',
      'Guci','Mandahiling','Bodi','Pisang','Payung','Limo','Kaampek','Suku',
    ],
  },
  bugis: {
    first: [
      'Andi','Muh','Abdul','Akbar','Fajrin','Rezky','Irfan','Syahrul','Nurdin',
      'Hasanuddin','Amirullah','Baharuddin','Chairuddin','Darmawan','Erwin',
      'Firdaus','Gunawan','Hamid','Ibrahim','Jamaluddin','Kamaruddin','Lutfi',
    ],
    last: [
      'Mappasomba','Daeng','Mattola','Tenriajeng','Parenrengi','Luwu','Paleteang',
      'Toampuang','Sidenreng','Pangkajene','Maros','Bone','Soppeng','Wajo',
      'Makassar','Karaeng','Puang','Baso','Massinring','Manappa','Langkara',
    ],
  },
  melayu: {
    first: [
      'Azrul','Hafizan','Syahril','Mukhlis','Zulham','Tengku','Raja','Wan',
      'Azman','Bahtiar','Candra','Dafiq','Edy','Fadhil','Ghazali','Hasyim',
      'Ismail','Jefri','Kamal','Latif','Mahir','Nizam','Osman','Pahrul',
    ],
    last: [
      'Syahputra','Effendi','Azhari','Hafiz','Harahap','Tanjung','Siregar',
      'Nasution','Dalimunthe','Rangkuti','Batubara','Ritonga','Pohan','Hasibuan',
      'Matondang','Rambe','Lubis','Panjaitan','Pasaribu','Silitonga','Tampubolon',
    ],
  },
  maluku_papua: {
    first: [
      'Yance','Ones','Yohanis','Matheus','Stevy','Oktovianus','Welber','Johanis',
      'Ramses','Benyamin','Chandler','Dolfie','Emanuel','Freddy','Gregorius',
      'Hendrik','Izak','Jonas','Kaspar','Lukas','Markus','Noel','Obadiah','Petrus',
    ],
    last: [
      'Womsiwor','Rumbiak','Mandowen','Kossay','Rumkorem','Sawaki','Mote','Ajoi',
      'Waropen','Manokwari','Biak','Serui','Nabire','Sorong','Mansel','Wamena',
      'Yahukimo','Puncak','Pegunungan','Asmat','Mappi','Merauke','Aru','Tanimbar',
    ],
  },
  betawi: {
    first: [
      'Rohmat','Hasan','Sapri','Udin','Mamat','Entong','Soleh','Bachtiar',
      'Amril','Benyamin','Cokro','Duloh','Emang','Fuad','Gozali','Hamim',
      'Idris','Jalal','Komar','Limin','Murod','Nasir','Obet','Pardi',
    ],
    last: [
      'Saleh','Ismail','Hamid','Yusuf','Tohir','Sabeni','Rais','Qosim',
      'Pulo','Oneng','Nawi','Mursid','Leba','Kelana','Jamal','Iman',
      'Hasan','Gumilang','Fuad','Edi','Daud','Caem','Bani','Amir',
    ],
  },
}

// ─── DISTRIBUSI WILAYAH ───────────────────────────────────────────────────────

const REGION_WEIGHTS: Array<[PlayerRegion, number]> = [
  ['jawa',         0.40],
  ['sunda',        0.15],
  ['batak',        0.10],
  ['minang',       0.08],
  ['bugis',        0.12],
  ['melayu',       0.08],
  ['maluku_papua', 0.05],
  ['betawi',       0.02],
]

// ─── UTILS ────────────────────────────────────────────────────────────────────

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function weightedRandom(weights: Array<[PlayerRegion, number]>): PlayerRegion {
  const total = weights.reduce((sum, [, w]) => sum + w, 0)
  let rand = Math.random() * total
  for (const [region, weight] of weights) {
    rand -= weight
    if (rand <= 0) return region
  }
  return weights[0][0]
}

// ─── EXPORTS ──────────────────────────────────────────────────────────────────

export function generatePlayerName(forceRegion?: PlayerRegion): {
  name:   string
  region: PlayerRegion
} {
  const region = forceRegion ?? weightedRandom(REGION_WEIGHTS)
  const db     = NAME_DATABASE[region]
  const first  = pickRandom(db.first)
  const last   = pickRandom(db.last)
  return { name: `${first} ${last}`, region }
}

export function generateBirthCity(region: PlayerRegion): string {
  const cities: Record<PlayerRegion, string[]> = {
    jawa:         ['Surabaya','Semarang','Yogyakarta','Malang','Solo','Bogor','Cirebon','Kediri','Blitar','Magelang'],
    sunda:        ['Bandung','Bekasi','Bogor','Depok','Cirebon','Tasikmalaya','Sukabumi','Karawang'],
    batak:        ['Medan','Pematangsiantar','Sibolga','Tarutung','Balige','Padang Sidempuan'],
    minang:       ['Padang','Bukittinggi','Payakumbuh','Solok','Padang Panjang','Sawahlunto'],
    bugis:        ['Makassar','Parepare','Bone','Soppeng','Wajo','Sinjai','Barru','Pangkajene'],
    melayu:       ['Pekanbaru','Batam','Tanjungpinang','Dumai','Bengkalis','Siak'],
    maluku_papua: ['Jayapura','Sorong','Manokwari','Ambon','Ternate','Biak','Nabire','Wamena'],
    betawi:       ['Jakarta','Tangerang','Bekasi','Depok'],
  }
  return pickRandom(cities[region])
}

export function generateRandomAge(min = 16, max = 33): number {
  return randomInt(min, max)
}

import type { Achievement } from '@/types'

export const ACHIEVEMENTS_TEMPLATE: Achievement[] = [
  // LEAGUE
  { id: 'first_season',    title: 'Langkah Pertama',    description: 'Selesaikan musim pertama',                    category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'promotion',       title: 'Naik Kelas',         description: 'Promosi ke divisi lebih tinggi pertama kali', category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'top_flight',      title: 'Sampai di Puncak',   description: 'Promosi ke Divisi 1',                         category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'champion',        title: 'Raja Liga',          description: 'Juara Divisi 1 pertama kali',                 category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'dynasty',         title: 'Dinasti',            description: 'Juara Divisi 1 tiga musim berturut-turut',    category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'unbeaten',        title: 'Tak Terkalahkan',    description: 'Satu musim penuh tanpa kekalahan',            category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'goal_machine',    title: 'Mesin Gol',          description: 'Cetak 100+ gol dalam satu musim',             category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'iron_defense',    title: 'Benteng Baja',       description: 'Kebobolan kurang dari 20 gol satu musim',     category: 'LEAGUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },

  // CAREER
  { id: 'veteran_manager', title: 'Veteran',            description: 'Mainkan 10 musim dengan klub yang sama',      category: 'CAREER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'phoenix',         title: 'Phoenix',            description: 'Promosi setelah degradasi musim sebelumnya',  category: 'CAREER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'speedrun',        title: 'Speedrun',           description: 'Capai Divisi 1 dalam 3 musim atau kurang',    category: 'CAREER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'comeback_king',   title: 'Comeback King',      description: 'Menang dari ketertinggalan 2 gol (5 kali)',   category: 'CAREER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'derby_maestro',   title: 'Derby Maestro',      description: 'Menang 10 derby vs rival kota',               category: 'CAREER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'marathon',        title: 'Manajer Besi',       description: 'Main 500 pertandingan total',                 category: 'UNIQUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },

  // FINANCIAL
  { id: 'rich_club',       title: 'Hemat Pangkal Kaya', description: 'Surplus 500.000 di akhir musim',              category: 'FINANCIAL', isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'speculator',      title: 'Spekulan Ulung',     description: 'Jual pemain dengan profit 5× harga beli',     category: 'FINANCIAL', isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'tycoon',          title: 'Taipan Bola',        description: 'Balance menembus 1.000.000',                  category: 'FINANCIAL', isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'mega_stadium',    title: 'Stadion Megah',      description: 'Upgrade stadion ke level 4',                  category: 'FINANCIAL', isUnlocked: false, unlockedSeason: null, unlockedWeek: null },

  // SCOUTING
  { id: 'eagle_eye',       title: 'Mata Elang',         description: 'Rekrut wonderkid pertama kali',               category: 'SCOUTING',  isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'papua_gold',      title: 'Tambang Papua',      description: 'Rekrut 3 wonderkid dari Papua/Maluku',        category: 'SCOUTING',  isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'academy_champ',   title: 'Akademi Juara',      description: 'Pemain akademi sendiri jadi top scorer liga', category: 'SCOUTING',  isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'local_pride',     title: 'Lokal Pride',        description: 'Turunkan 11 pemain hasil scouting lokal',     category: 'SCOUTING',  isUnlocked: false, unlockedSeason: null, unlockedWeek: null },

  // PLAYER
  { id: 'legend_maker',    title: 'Legenda Hidup',      description: 'Kembangkan pemain hingga skill 18+',          category: 'PLAYER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'perfection',      title: 'Pemain Sempurna',    description: 'Kembangkan pemain hingga skill 20',           category: 'PLAYER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'loyal_soul',      title: 'Loyal Sampai Mati',  description: 'Satu pemain bermain 8 musim tanpa dijual',    category: 'PLAYER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'goal_king',       title: 'Raja Gol',           description: 'Satu striker cetak 30+ gol satu musim',       category: 'PLAYER',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },

  // UNIQUE
  { id: 'underdog',        title: 'Underdog',           description: 'Kalahkan tim dengan rating 20+ lebih tinggi', category: 'UNIQUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'all_indonesia',   title: 'All Indonesian',     description: 'Squad 100% hasil scouting wilayah Indonesia', category: 'UNIQUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
  { id: 'secret',          title: '???',                description: 'Kondisi tersembunyi — temukan sendiri',        category: 'UNIQUE',    isUnlocked: false, unlockedSeason: null, unlockedWeek: null },
]

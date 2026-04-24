# ⚽ Football Manager Indonesia

Simulasi manajer sepak bola berbasis web, **sepenuhnya offline**, dengan identitas lokal Indonesia yang kuat.

> Terinspirasi dari Hattrick & Sokker — kedalaman manajemen berbasis teks & angka, bukan visual 3D.

---

## Setup

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build
```

## Tech Stack

| Layer       | Library                      |
|-------------|------------------------------|
| Framework   | React 18 + TypeScript + Vite |
| State       | Zustand + Immer              |
| Styling     | Tailwind CSS                 |
| Routing     | React Router v6              |
| Storage     | localStorage (no backend)    |

---

## Struktur Folder

```
src/
├── types/          # 7 TypeScript interface files (semua entitas game)
├── constants/      # Formasi, konstanta game, balance values
├── generators/     # Generate pemain, klub, jadwal, liga
│   ├── nameGenerator.ts     # Nama Indonesia per 8 wilayah
│   ├── playerGenerator.ts   # Generate pemain dengan tipe perkembangan
│   ├── clubGenerator.ts     # Generate klub CPU + klub player
│   ├── leagueGenerator.ts   # Generate liga, table, CPU manager
│   └── scheduleGenerator.ts # Round-robin schedule
├── engine/         # Game logic murni (no React)
│   ├── matchEngine.ts       # Simulasi pertandingan tick-by-tick
│   ├── playerEngine.ts      # XP, skill growth, decline, injury
│   ├── economyEngine.ts     # Gaji, tiket, sponsor, merchandise
│   ├── transferEngine.ts    # Bid, buy, sell pemain
│   ├── staffEngine.ts       # Generate & hire staff
│   ├── weekProcessor.ts     # Proses semua yang terjadi per pekan
│   ├── seasonEngine.ts      # Akhir musim, promosi/degradasi
│   ├── eventEngine.ts       # Random events & inbox choices
│   └── achievementEngine.ts # Check & unlock 30+ achievement
├── store/          # Zustand store (game state)
├── hooks/          # useWeekAdvance, useToast
├── utils/          # Save system, math utils, nanoid
├── components/ui/  # ToastContainer, StatBar, ConditionBadge
└── pages/          # 21 halaman UI
```

---

## Fitur Lengkap

### Core Gameplay
- ✅ New game setup (nama, kota, badge, warna, filosofi)
- ✅ 3 save slots + export/import JSON + auto-save
- ✅ Multiple musim dengan promosi/degradasi
- ✅ Transfer window (pra-musim & mid-season)

### Squad & Taktik
- ✅ Squad 25 pemain dengan nama Indonesia per wilayah
- ✅ 7 formasi dengan visual pitch
- ✅ Instruksi tim (mentality, pressing, tempo, fokus)
- ✅ Tactic familiarity system
- ✅ Player detail page dengan XP progress per skill

### Match Engine
- ✅ Simulasi tick-by-tick (30 tick per laga)
- ✅ Live event log dengan narasi Indonesia
- ✅ Momentum system (-8 sampai +8)
- ✅ Tactic clash (batu-gunting-kertas)
- ✅ Kondisi pemain turun seiring menit
- ✅ 4 mode kecepatan (lambat → instan)
- ✅ Post-match: rating pemain, statistik, man of match

### Latihan
- ✅ 7 program latihan tim
- ✅ Slot latihan individual per pemain
- ✅ XP progress bar tiap skill
- ✅ Intensitas (ringan/normal/keras)
- ✅ Perkembangan skill berbasis XP

### Transfer & Scouting
- ✅ Transfer market dengan bid system
- ✅ Buy/sell dengan negosiasi harga
- ✅ Scouting 7 wilayah Indonesia
- ✅ 4 tier pemain (Ordinary → Wonderkid)
- ✅ Scout report dengan skill reveal berdasarkan level scout

### Staff
- ✅ 8 tipe staff dengan 5 skill masing-masing
- ✅ Staff market per divisi
- ✅ Hire/fire dengan validasi slot & budget

### Ekonomi
- ✅ Gaji otomatis per pekan
- ✅ Pendapatan tiket, sponsor, merchandise
- ✅ Infrastruktur upgradeable (stadion, training, akademi, medis)
- ✅ Inflasi 8% per musim
- ✅ Debt warning system

### Musim & Liga
- ✅ 3 divisi (Liga Daerah, Nusantara, Premier)
- ✅ Promosi & degradasi otomatis
- ✅ Kelola kontrak akhir musim
- ✅ Aging & skill decline pemain
- ✅ Season End page dengan statistik lengkap

### Events & Inbox
- ✅ Random events per pekan (30+ tipe)
- ✅ Inbox dengan pilihan keputusan
- ✅ Board pressure, player unhappy, sponsor offer
- ✅ Transfer offers, milestones, budget warnings

### Achievement & Legacy
- ✅ 30+ achievement dalam 6 kategori
- ✅ Legacy Score & Grade (Manajer Lokal → MAESTRO)
- ✅ Hall of Fame permanen lintas save
- ✅ Riwayat musim lengkap

---

## Roadmap

| Phase | Status |
|-------|--------|
| Phase 1 — Foundation (types, generators, store, basic UI) | ✅ Done |
| Phase 2 — Core Gameplay (match, training, transfer, staff) | ✅ Done |
| Phase 3 — Multiple Seasons (season end, achievements, stats) | ✅ Done |
| Phase 4 — Polish (events, player detail, inbox choices) | ✅ Done |
| Phase 5 — Depth (youth academy, cup competition, sponsor UI) | 🔜 |

---

## GDD

Game Design Document lengkap: `GDD_Football_Manager_Indonesia.md`

# POS System — Frontend

Next.js 14 (App Router) mijozi. Restoran/choyxona kassiri va ofitsianti uchun,
**offline-first** ishlaydigan POS interfeysi.

## Stack & arxitektura qarorlari

| Qatlam | Texnologiya | Nega |
|--------|-------------|------|
| Framework | **Next.js 14 (App Router) + TS** | SSR/PWA-ready, mobil bilan bir API |
| Server state | **TanStack Query v5** | kesh, invalidatsiya, mutatsiya navbati |
| Client state | **Zustand (+persist)** | auth sessiya, savat qoralamasi |
| HTTP | **axios** | JWT interceptor, envelope unwrap |
| Styling | **Tailwind CSS** | tez, sensorli ekranlarga mos |

## Offline-first qanday ishlaydi

1. **Kesh saqlanadi** — React Query keshi `localStorage`ga yoziladi
   (`persistQueryClient`). Ilova offline ochilsa ham oxirgi stollar/menyu ko'rinadi.
2. **Mutatsiyalar navbatga olinadi** — offline'da `POST /orders`, `pay`, stol
   holati o'zgarishi **pauza** qilinadi (React Query default `networkMode`),
   lekin `onMutate` orqali **optimistik** ravishda UI darhol yangilanadi
   (masalan, stol → OCCUPIED).
3. **Avtomatik sync** — internet qaytishi bilan `onlineManager` ishga tushib
   `resumePausedMutations()` navbatni **tartib bilan** backendga yuboradi.
4. **Refreshdan keyin ham** — navbatdagi mutatsiyalar `localStorage`da saqlangani
   uchun sahifa yangilansa yoki ilova qayta ochilsa ham yo'qolmaydi
   (mutation default'lar `client.ts`da kalit bo'yicha ro'yxatdan o'tgan → resume bo'ladi).
5. **Status ko'rsatkichi** — yuqoridagi `SyncStatusBar` offline (qizil) /
   sinxronlanmoqda (sariq) holatini va navbatdagi amallar sonini ko'rsatadi.

## Struktura

```
src/
├── app/
│   ├── layout.tsx            # Providers (QueryClient + persist)
│   ├── page.tsx              # auth holatiga qarab redirect
│   ├── login/                # login sahifasi
│   └── (app)/                # himoyalangan zona (auth guard + nav)
│       ├── tables/           # zal planlari (stol holati ranglar bilan)
│       ├── tables/[id]/      # POS ekrani: menyu + savat + buyurtma
│       └── orders/           # buyurtmalar ro'yxati + to'lov
├── components/               # Providers, SyncStatusBar
├── hooks/                    # useAuth/useTables/useMenu/useOrders + online/sync
├── lib/
│   ├── api/                  # axios client + typed endpoints
│   └── query/                # QueryClient, keys, persister
├── store/                    # zustand: auth.store, cart.store
└── types/                    # backend bilan moslashtirilgan tiplar
```

## Ishga tushirish

```bash
pnpm install
cp .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
pnpm dev                            # http://localhost:3001
```

Backend (`../backend`) `:3000` da ishlab turishi kerak. Demo login: `admin / admin123`.

## Offline'ni sinash
DevTools → Network → **Offline** qiling → stol oching, buyurtma bering
(optimistik ko'rinadi, banner qizil) → **Online** qiling → navbat avtomatik
backendga yuboriladi va ma'lumotlar yangilanadi.

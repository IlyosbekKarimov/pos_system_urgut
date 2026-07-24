# POS System — Backend

SaaS-ready POS (Point of Sale) backend for restaurants & teahouses.
**NestJS + Prisma + PostgreSQL**, designed as a standalone API for both the
Next.js web client and a future React Native mobile app.

## Arxitektura

Module-driven, Clean Architecture asosida:

```
src/
├── main.ts                  # bootstrap: global pipe, filter, swagger, CORS
├── app.module.ts            # global guards (JWT + RBAC) + filter wiring
├── config/                  # typed configuration (@nestjs/config)
├── prisma/                  # global PrismaService + module
├── common/                  # cross-cutting: guards, decorators, filters
│   ├── decorators/          # @Roles, @Public, @CurrentUser
│   ├── guards/              # JwtAuthGuard, RolesGuard
│   ├── filters/             # HttpExceptionFilter (+ Prisma error mapping)
│   ├── interceptors/        # TransformInterceptor (response envelope)
│   └── interfaces/          # JwtPayload, AuthenticatedUser
└── modules/
    ├── auth/                # JWT login/register + JwtStrategy
    ├── restaurants/         # SaaS tenant management (SUPERADMIN)
    ├── tables/              # FREE | OCCUPIED | BILL_REQUESTED | DIRTY
    ├── menu/                # taomlar + stop-list (isAvailable)
    └── orders/             # buyurtmalar + "PAID → table FREE" trigger
```

### Multi-tenancy
Har bir biznes jadvalida `restaurantId` bor. Barcha service so'rovlari shu
maydon bo'yicha filtrlanadi — tenant izolyatsiyasi shu yerda ta'minlanadi.
`restaurantId` mijozdan **olinmaydi**, balki JWT'dan (`AuthenticatedUser`) keladi.

### "Order PAID → Table FREE" mantiqi
`OrdersService.pay()` ichida bitta tranzaksiyada: order `PAID` bo'ladi,
tegishli stol `FREE` ga o'tadi va `currentOrderId` tozalanadi. Ixtiyoriy
DB-trigger (`prisma/triggers.sql`) ham mavjud — DB darajasidagi kafolat uchun.

### RBAC
`SUPERADMIN | ADMIN | CASHIER | WAITER | KITCHEN`. Global `JwtAuthGuard` +
`RolesGuard`. Endpointlarda `@Roles(...)`, public uchun `@Public()`.
SUPERADMIN barcha role tekshiruvlaridan o'tadi.

## Ishga tushirish

```bash
# 1. Bog'liqliklarni o'rnatish (pnpm!)
pnpm install

# 2. .env tayyorlash
cp .env.example .env   # DATABASE_URL va JWT_SECRET ni to'ldiring

# 3. Prisma client + migratsiya
pnpm prisma:generate
pnpm prisma:migrate     # dev migratsiya

# 4. (ixtiyoriy) DB trigger
psql "$DATABASE_URL" -f prisma/triggers.sql

# 5. (ixtiyoriy) demo ma'lumotlar
pnpm db:seed            # superadmin / admin123

# 6. Dev server
pnpm start:dev
```

- API:     `http://localhost:3000/api/v1`
- Swagger:  `http://localhost:3000/api/v1/docs`

## Asosiy endpointlar

| Metod | Yo'l                          | Role                         |
|-------|-------------------------------|------------------------------|
| POST  | `/auth/login`                 | public                       |
| POST  | `/auth/register`              | SUPERADMIN, ADMIN            |
| GET   | `/auth/me`                    | any                          |
| CRUD  | `/restaurants`                | SUPERADMIN                   |
| POST  | `/tables`                     | ADMIN                        |
| PATCH | `/tables/:id/status`          | ADMIN, CASHIER, WAITER       |
| CRUD  | `/menu`                       | ADMIN (+ stop-list: KITCHEN) |
| POST  | `/orders`                     | WAITER, CASHIER, ADMIN       |
| PATCH | `/orders/:id/items`           | WAITER, CASHIER, ADMIN (dopis)|
| PATCH | `/orders/:id/pay`             | CASHIER, ADMIN               |
| PATCH | `/orders/:id/cancel`          | CASHIER, ADMIN               |

> Pricing serverda hisoblanadi (menyu narxidan), mijozga ishonilmaydi.
> `final = total × (1 − discount%) × (1 + service%)`.

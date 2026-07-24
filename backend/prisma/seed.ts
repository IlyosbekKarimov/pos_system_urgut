import { PrismaClient, Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/**
 * Verified real food photos from the Unsplash CDN (dev seed only — in
 * production each restaurant uploads its own dish photos). Keyed by visual
 * type and reused across similar dishes.
 */
const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=400&q=70`;
const IMG = {
  plov: u('1606491956689-2ea866880c84'),
  kebab: u('1601050690597-df0568f70950'),
  kebab2: u('1544025162-d76694265947'),
  soup: u('1547592180-85f173990554'),
  salad: u('1546069901-ba9599a7e63c'),
  dessert: u('1551024601-bec78aea704b'),
  bread: u('1509440159596-0249088772ff'),
  noodles: u('1569718212165-3a8278d5f624'),
  dumpling: u('1496116218417-1a781b1c416c'),
  drink: u('1622483767028-3f66f32aef97'),
  meat: u('1432139555190-58524dae6a55'),
  tea: u('1576092768241-dec231879fc3'),
};

type MenuSeed = Omit<Prisma.MenuItemCreateManyInput, 'restaurantId'>;

// Full Uzbek menu for the main demo restaurant.
const FULL_MENU: MenuSeed[] = [
  // ── Milliy taomlar ──
  { name: 'Osh (Palov)', price: 35000, category: 'Milliy taomlar', imageUrl: IMG.plov },
  { name: 'Norin', price: 30000, category: 'Milliy taomlar', imageUrl: IMG.noodles },
  { name: 'Beshbarmoq', price: 45000, category: 'Milliy taomlar', imageUrl: IMG.meat },
  { name: 'Manti', price: 28000, category: 'Milliy taomlar', imageUrl: IMG.dumpling },
  { name: 'Chuchvara', price: 25000, category: 'Milliy taomlar', imageUrl: IMG.dumpling },
  { name: "Lag'mon", price: 30000, category: 'Milliy taomlar', imageUrl: IMG.noodles },
  { name: 'Dimlama', price: 32000, category: 'Milliy taomlar', imageUrl: IMG.meat },

  // ── Shashliklar ──
  { name: "Qo'y shashlik", price: 25000, category: 'Shashliklar', imageUrl: IMG.kebab, hasHalfPortion: true, halfPortionPrice: 13000 },
  { name: 'Mol shashlik', price: 23000, category: 'Shashliklar', imageUrl: IMG.kebab2 },
  { name: 'Tovuq shashlik', price: 20000, category: 'Shashliklar', imageUrl: IMG.kebab },
  { name: 'Jigar shashlik', price: 22000, category: 'Shashliklar', imageUrl: IMG.kebab2 },
  { name: 'Lula kabob', price: 26000, category: 'Shashliklar', imageUrl: IMG.kebab },

  // ── Sho'rvalar ──
  { name: 'Mastava', price: 18000, category: "Sho'rvalar", imageUrl: IMG.soup },
  { name: "Sho'rva", price: 20000, category: "Sho'rvalar", imageUrl: IMG.soup },
  { name: "Mosh xo'rda", price: 17000, category: "Sho'rvalar", imageUrl: IMG.soup },

  // ── Somsa va non ──
  { name: 'Tandir somsa', price: 12000, category: 'Somsa va non', imageUrl: IMG.bread },
  { name: 'Varaqi somsa', price: 14000, category: 'Somsa va non', imageUrl: IMG.bread },
  { name: 'Patir non', price: 8000, category: 'Somsa va non', imageUrl: IMG.bread },
  { name: 'Obi non', price: 5000, category: 'Somsa va non', imageUrl: IMG.bread },

  // ── Salatlar ──
  { name: 'Achichuk', price: 12000, category: 'Salatlar', imageUrl: IMG.salad },
  { name: 'Olivye', price: 15000, category: 'Salatlar', imageUrl: IMG.salad },
  { name: 'Sezar', price: 22000, category: 'Salatlar', imageUrl: IMG.salad },

  // ── Ichimliklar ──
  { name: 'Coca-Cola 0.5L', price: 10000, category: 'Ichimliklar', imageUrl: IMG.drink },
  { name: 'Fanta 0.5L', price: 10000, category: 'Ichimliklar', imageUrl: IMG.drink },
  { name: 'Mineral suv', price: 6000, category: 'Ichimliklar', imageUrl: IMG.drink },
  { name: "Choy (ko'k)", price: 5000, category: 'Ichimliklar', imageUrl: IMG.tea },
  { name: 'Choy (qora)', price: 5000, category: 'Ichimliklar', imageUrl: IMG.tea },

  // ── Shirinliklar ──
  { name: 'Chak-chak', price: 15000, category: 'Shirinliklar', imageUrl: IMG.dessert },
  { name: 'Halva', price: 12000, category: 'Shirinliklar', imageUrl: IMG.dessert },
  { name: 'Muzqaymoq', price: 10000, category: 'Shirinliklar', imageUrl: IMG.dessert },
];

// Smaller menu for the second tenant (proves multi-tenancy isolation).
const SMALL_MENU: MenuSeed[] = [
  { name: 'Osh (Palov)', price: 32000, category: 'Milliy taomlar', imageUrl: IMG.plov },
  { name: "Lag'mon", price: 28000, category: 'Milliy taomlar', imageUrl: IMG.noodles },
  { name: "Qo'y shashlik", price: 24000, category: 'Shashliklar', imageUrl: IMG.kebab },
  { name: "Choy (ko'k)", price: 4000, category: 'Ichimliklar', imageUrl: IMG.tea },
];

async function wipe() {
  // Delete in FK-dependency order (orders → tables via SetNull on order delete).
  await prisma.auditLog.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.table.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.user.deleteMany();
  await prisma.restaurant.deleteMany();
}

async function main() {
  await wipe();
  const hash = (pw: string) => bcrypt.hash(pw, 10);

  // ── Platform-level SUPERADMIN (no tenant) ──
  await prisma.user.create({
    data: {
      name: 'Platforma Egasi',
      username: 'superadmin',
      passwordHash: await hash('superadmin123'),
      role: UserRole.SUPERADMIN,
      restaurantId: null,
    },
  });

  // ── Restaurant 1: Urgut Lazzat (full data) ──
  const r1 = await prisma.restaurant.create({
    data: {
      name: 'Urgut Lazzat',
      subdomain: 'urgut-lazzat',
      expiresAt: new Date('2027-12-31'),
    },
  });

  await prisma.user.createMany({
    data: [
      { name: 'Eldor Karimov', username: 'admin', passwordHash: await hash('admin123'), role: UserRole.ADMIN, restaurantId: r1.id },
      { name: 'Kassir Aziz', username: 'kassir', passwordHash: await hash('kassir123'), role: UserRole.CASHIER, restaurantId: r1.id },
      { name: 'Ofitsiant Ali', username: 'ofitsiant', passwordHash: await hash('ofitsiant123'), role: UserRole.WAITER, restaurantId: r1.id },
      { name: 'Oshpaz Vali', username: 'oshpaz', passwordHash: await hash('oshpaz123'), role: UserRole.KITCHEN, restaurantId: r1.id },
    ],
  });

  await prisma.table.createMany({
    data: [
      ...['1', '2', '3', '4', '5', '6'].map((n) => ({
        restaurantId: r1.id,
        tableNumber: n,
        hallName: 'Asosiy zal',
      })),
      ...['Sufa-1', 'Sufa-2', 'Sufa-3'].map((n) => ({
        restaurantId: r1.id,
        tableNumber: n,
        hallName: 'Yozgi maydon',
      })),
    ],
  });

  await prisma.menuItem.createMany({
    data: FULL_MENU.map((m) => ({ ...m, restaurantId: r1.id })),
  });

  // ── Restaurant 2: Samarqand Osh Markazi (light data) ──
  const r2 = await prisma.restaurant.create({
    data: {
      name: 'Samarqand Osh Markazi',
      subdomain: 'samarqand-osh',
      subscriptionType: 'LIFETIME', // muddatsiz — demo uchun
      expiresAt: null,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Sardor Toshev',
      username: 'admin2',
      passwordHash: await hash('admin123'),
      role: UserRole.ADMIN,
      restaurantId: r2.id,
    },
  });

  await prisma.table.createMany({
    data: ['1', '2', '3', '4'].map((n) => ({
      restaurantId: r2.id,
      tableNumber: n,
      hallName: 'Asosiy zal',
    })),
  });

  await prisma.menuItem.createMany({
    data: SMALL_MENU.map((m) => ({ ...m, restaurantId: r2.id })),
  });

  /* eslint-disable no-console */
  console.log('✅ Seed tugadi.');
  console.log('   SUPERADMIN : superadmin / superadmin123  (platforma)');
  console.log('   ADMIN      : admin / admin123            (Urgut Lazzat)');
  console.log('   CASHIER    : kassir / kassir123');
  console.log('   WAITER     : ofitsiant / ofitsiant123');
  console.log('   KITCHEN    : oshpaz / oshpaz123');
  console.log('   ADMIN-2    : admin2 / admin123           (Samarqand Osh)');
  /* eslint-enable no-console */
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

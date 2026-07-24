'use client';

import Link from 'next/link';
import { HBars, RevenueArea } from '@/components/charts';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/Skeleton';
import { usePlatformSummary } from '@/hooks/useReports';

export default function SuperadminDashboard() {
  const { data, isLoading } = usePlatformSummary();

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Platforma boshqaruvi</h1>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-52" />
      </div>
    );
  }

  const topRestaurants = data.topRestaurants
    .filter((r) => r.revenue > 0)
    .map((r) => ({ label: r.name, value: r.revenue }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Platforma boshqaruvi</h1>
          <p className="text-sm text-slate-500">Barcha restoranlar boʻyicha</p>
        </div>
        <Link href="/superadmin/restaurants" className="btn-primary">
          Restoranlar →
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Restoranlar" value={data.totalRestaurants} icon="🏢" />
        <StatCard label="Faol" value={data.activeRestaurants} icon="✅" accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Obunasi tugayotgan" value={data.expiringSoon} icon="⚠️" accent="bg-amber-50 text-amber-600" />
        <StatCard label="Foydalanuvchilar" value={data.totalUsers} icon="👥" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-600">
            7 kunlik umumiy tushum
          </h3>
          <RevenueArea data={data.revenue7d} />
        </div>
        <div className="card p-4">
          <h3 className="mb-3 text-sm font-semibold text-slate-600">
            Bugungi eng yaxshi restoranlar
          </h3>
          {topRestaurants.length ? (
            <HBars data={topRestaurants} />
          ) : (
            <div className="grid h-[200px] place-items-center text-sm text-slate-400">
              Bugun savdo boʻlmagan
            </div>
          )}
        </div>
      </div>

      <div className="card p-4">
        <h3 className="mb-3 text-sm font-semibold text-slate-600">Restoranlar</h3>
        <div className="divide-y divide-slate-100">
          {data.restaurants.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2.5">
              <div>
                <div className="font-medium">{r.name}</div>
                <div className="text-xs text-slate-400">
                  {r.subdomain}.pos.uz · {r._count.users} xodim
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-400">
                  {new Date(r.expiresAt).toLocaleDateString('uz')}
                </span>
                <span
                  className={`badge ${
                    r.isActive
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {r.isActive ? 'Faol' : 'Faol emas'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

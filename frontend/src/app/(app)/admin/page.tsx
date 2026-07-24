'use client';

import { HBars, HourlyBars, RevenueArea } from '@/components/charts';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/Skeleton';
import { useAdminSummary } from '@/hooks/useReports';
import { money } from '@/lib/format';
import { useAuthStore } from '@/store/auth.store';

const PAY_LABEL: Record<string, string> = {
  CASH: 'Naqd',
  CARD: 'Karta',
  CLICK: 'Click',
  PAYME: 'Payme',
  DEBT: 'Nasiya',
};

function ChartCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-600">{title}</h3>
      {children}
    </div>
  );
}

export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading } = useAdminSummary();

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Salom, {user?.name} 👋</h1>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
        <Skeleton className="h-52" />
      </div>
    );
  }

  const payments = data.paymentBreakdown.map((p) => ({
    label: PAY_LABEL[p.type] ?? p.type,
    value: p.sum,
  }));
  const topItems = data.topItems.map((t) => ({ label: t.name, value: t.quantity }));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Salom, {user?.name} 👋</h1>
        <p className="text-sm text-slate-500">Bugungi koʻrsatkichlar</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Bugungi tushum" value={money(data.todayRevenue)} icon="💰" accent="bg-emerald-50 text-emerald-600" />
        <StatCard label="Bugungi buyurtmalar" value={data.ordersToday} icon="🧾" />
        <StatCard label="Faol buyurtmalar" value={data.activeOrders} icon="⏳" accent="bg-amber-50 text-amber-600" />
        <StatCard label="Band stollar" value={`${data.tables.occupied}/${data.tables.total}`} icon="🍽️" accent="bg-red-50 text-red-600" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="7 kunlik tushum">
          <RevenueArea data={data.revenue7d} />
        </ChartCard>
        <ChartCard title="Bugungi soatlik savdo">
          {data.hourlyToday.length ? (
            <HourlyBars data={data.hourlyToday} />
          ) : (
            <Empty />
          )}
        </ChartCard>
        <ChartCard title="Toʻlov turlari (bugun)">
          {payments.length ? <HBars data={payments} categorical /> : <Empty />}
        </ChartCard>
        <ChartCard title="Ommabop taomlar (bugun)">
          {topItems.length ? <HBars data={topItems} unit=" ta" /> : <Empty />}
        </ChartCard>
      </div>
    </div>
  );
}

function Empty() {
  return (
    <div className="grid h-[200px] place-items-center text-sm text-slate-400">
      Bugun hali maʼlumot yoʻq
    </div>
  );
}

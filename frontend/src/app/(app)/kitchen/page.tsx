'use client';

import { useKitchenOrders, useSetOrderStatus } from '@/hooks/useOrders';
import { SkeletonGrid } from '@/components/Skeleton';
import { toast } from '@/store/toast.store';
import type { Order, OrderStatus } from '@/types';

const minsAgo = (iso: string) =>
  Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));

// Urgency by wait time — red tickets need attention.
function accent(mins: number) {
  if (mins >= 20) return 'border-red-400 bg-red-50';
  if (mins >= 10) return 'border-amber-400 bg-amber-50';
  return 'border-slate-200 bg-white';
}

const NEXT: Record<string, { status: OrderStatus; label: string } | null> = {
  PENDING: { status: 'PREPARING', label: '👨‍🍳 Tayyorlashni boshlash' },
  PREPARING: { status: 'READY', label: '✅ Tayyor' },
  READY: { status: 'SERVED', label: '🍽️ Berildi' },
};

export default function KitchenPage() {
  const { data: tickets, isLoading } = useKitchenOrders();
  const setStatus = useSetOrderStatus();

  const advance = (o: Order) => {
    const next = NEXT[o.status];
    if (!next) return;
    setStatus.mutate(
      { id: o.id, status: next.status },
      {
        onSuccess: () =>
          toast.success(`Stol ${o.table?.tableNumber}: ${next.status}`),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Oshxona (KDS)</h1>
        <span className="badge bg-slate-100 text-slate-600">
          {tickets?.length ?? 0} faol tiket · jonli
        </span>
      </div>

      {isLoading ? (
        <SkeletonGrid />
      ) : (tickets ?? []).length === 0 ? (
        <div className="card grid place-items-center p-12 text-center text-slate-400">
          <div className="text-4xl">🍳</div>
          <p className="mt-2">Yangi buyurtmalar yoʻq</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {(tickets ?? []).map((o) => {
            const mins = minsAgo(o.createdAt);
            const next = NEXT[o.status];
            return (
              <div key={o.id} className={`rounded-2xl border-2 p-3 shadow-sm ${accent(mins)}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xl font-extrabold">
                    Stol {o.table?.tableNumber}
                  </span>
                  <span className="text-sm font-medium text-slate-500">
                    {mins} daq
                  </span>
                </div>
                <div className="text-xs text-slate-400">{o.waiter?.name}</div>

                <ul className="my-3 space-y-1">
                  {(o.items ?? []).map((it) => (
                    <li key={it.id} className="flex justify-between text-sm">
                      <span>{it.menuItem?.name}</span>
                      <span className="font-bold">×{Number(it.quantity)}</span>
                    </li>
                  ))}
                </ul>

                {next && (
                  <button
                    disabled={setStatus.isPending}
                    onClick={() => advance(o)}
                    className="btn-primary w-full !py-2.5 text-sm"
                  >
                    {next.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { Modal } from '@/components/Modal';
import { Receipt } from '@/components/Receipt';
import { SkeletonGrid } from '@/components/Skeleton';
import { useOrders, usePayOrder } from '@/hooks/useOrders';
import { useRestaurantSettings } from '@/hooks/useRestaurantSettings';
import { money } from '@/lib/format';
import { toast } from '@/store/toast.store';
import type { Order } from '@/types';

export default function KassaPage() {
  const { data: orders, isLoading } = useOrders();
  const { data: settings } = useRestaurantSettings();
  const payOrder = usePayOrder();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [discount, setDiscount] = useState(0);

  // Cashier only cares about OPEN bills (occupied tables to be paid).
  const openOrders = useMemo(
    () =>
      (orders ?? [])
        .filter((o) => o.status !== 'PAID' && o.status !== 'CANCELLED')
        .filter((o) =>
          search
            ? (o.table?.tableNumber ?? '')
                .toLowerCase()
                .includes(search.toLowerCase())
            : true,
        ),
    [orders, search],
  );

  const selected = orders?.find((o) => o.id === selectedId) ?? null;
  const service = settings?.servicePercent ?? selected?.servicePercent ?? 10;
  const previewFinal = selected
    ? Number(selected.totalAmount) * (1 - discount / 100) * (1 + service / 100)
    : 0;

  const open = (o: Order) => {
    setSelectedId(o.id);
    setDiscount(o.discountPercent ?? 0);
  };

  const pay = (paymentType: 'CASH' | 'CARD') => {
    if (!selected) return;
    payOrder.mutate(
      { id: selected.id, input: { paymentType, discountPercent: discount } },
      {
        onSuccess: () => {
          toast.success(
            `Stol ${selected.table?.tableNumber} toʻlandi — ${money(previewFinal)}`,
          );
          setSelectedId(null);
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Kassa</h1>
          <p className="text-sm text-slate-500">
            Toʻlov kutayotgan stollar: {openOrders.length}
          </p>
        </div>
        <input
          className="input max-w-xs"
          placeholder="🔍 Stol raqami…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          inputMode="numeric"
        />
      </div>

      {isLoading ? (
        <SkeletonGrid />
      ) : openOrders.length === 0 ? (
        <div className="card grid place-items-center p-12 text-center text-slate-400">
          <div className="text-4xl">🧾</div>
          <p className="mt-2">Toʻlov kutayotgan stollar yoʻq</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {openOrders.map((o) => (
            <button
              key={o.id}
              onClick={() => open(o)}
              className="card flex flex-col p-4 text-left transition hover:border-blue-400 active:scale-[0.98]"
            >
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-extrabold">
                  {o.table?.tableNumber}
                </span>
                <span className="text-xs text-slate-400">
                  {o.items?.length ?? 0} taom
                </span>
              </div>
              <div className="mt-2 text-lg font-bold text-blue-600">
                {money(o.finalAmount)}
              </div>
              <div className="mt-1 line-clamp-1 text-xs text-slate-400">
                {(o.items ?? []).map((i) => i.menuItem?.name).join(', ')}
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={`Stol ${selected?.table?.tableNumber ?? ''} — toʻlov`}
      >
        {selected && (
          <div className="space-y-3">
            <div className="max-h-[45vh] overflow-y-auto rounded-xl border border-slate-200">
              <Receipt
                order={{ ...selected, discountPercent: discount }}
                restaurantName={settings?.name ?? 'Restoran'}
                mode="bill"
              />
            </div>

            {/* Discount */}
            <div>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="label mb-0">Chegirma</span>
                <span className="font-bold">{discount}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span className="font-medium">Jami toʻlov</span>
              <span className="text-xl font-extrabold text-blue-600">
                {money(previewFinal)}
              </span>
            </div>

            <div className="flex gap-2">
              <button onClick={() => window.print()} className="btn-ghost">
                🖨 Hisob
              </button>
              <button
                disabled={payOrder.isPending}
                onClick={() => pay('CASH')}
                className="btn-success flex-1 !py-3"
              >
                💵 Naqd
              </button>
              <button
                disabled={payOrder.isPending}
                onClick={() => pay('CARD')}
                className="btn-primary flex-1 !py-3"
              >
                💳 Karta
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

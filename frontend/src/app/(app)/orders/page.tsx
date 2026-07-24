'use client';

import { useState } from 'react';
import { Modal } from '@/components/Modal';
import { Receipt } from '@/components/Receipt';
import { useCancelOrder, useOrders, usePayOrder } from '@/hooks/useOrders';
import { useRestaurantSettings } from '@/hooks/useRestaurantSettings';
import { money } from '@/lib/format';
import { useAuthStore } from '@/store/auth.store';
import type { Order, OrderStatus } from '@/types';

const TABS: { value?: OrderStatus; label: string }[] = [
  { value: undefined, label: 'Hammasi' },
  { value: 'PENDING', label: 'Yangi' },
  { value: 'PAID', label: 'Toʻlangan' },
  { value: 'CANCELLED', label: 'Bekor' },
];

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  PREPARING: 'bg-blue-100 text-blue-700',
  READY: 'bg-indigo-100 text-indigo-700',
  SERVED: 'bg-slate-100 text-slate-700',
  PAID: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function OrdersPage() {
  const role = useAuthStore((s) => s.user?.role);
  const canPay = role === 'CASHIER' || role === 'ADMIN';

  const [status, setStatus] = useState<OrderStatus | undefined>(undefined);
  const { data: orders, isLoading } = useOrders(status);
  const { data: settings } = useRestaurantSettings();
  const payOrder = usePayOrder();
  const cancelOrder = useCancelOrder();

  const [selected, setSelected] = useState<Order | null>(null);
  const busy = payOrder.isPending || cancelOrder.isPending;

  // Keep the open modal in sync with refreshed list data (e.g. after pay).
  const current = selected
    ? (orders?.find((o) => o.id === selected.id) ?? selected)
    : null;
  const isOpen = current && current.status !== 'PAID' && current.status !== 'CANCELLED';

  const pay = (paymentType: 'CASH' | 'CARD') => {
    if (current) payOrder.mutate({ id: current.id, input: { paymentType } });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Buyurtmalar</h1>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((s) => (
          <button
            key={s.label}
            onClick={() => setStatus(s.value)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${
              status === s.value ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-slate-500">Yuklanmoqda…</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(orders ?? []).map((o) => (
            <button
              key={o.id}
              onClick={() => setSelected(o)}
              className="card flex flex-col p-4 text-left transition hover:border-blue-400 active:scale-[0.99]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-lg font-bold">
                    Stol {o.table?.tableNumber ?? '—'}
                  </div>
                  <div className="text-sm text-slate-400">
                    {o.items?.length ?? 0} ta taom · {o.waiter?.name ?? ''}
                  </div>
                </div>
                <span className={`badge ${STATUS_BADGE[o.status]}`}>{o.status}</span>
              </div>
              {/* First few dish names so the cashier sees content at a glance */}
              <div className="mt-2 line-clamp-2 text-xs text-slate-500">
                {(o.items ?? [])
                  .map((it) => `${it.menuItem?.name ?? 'Taom'}×${Number(it.quantity)}`)
                  .join(', ')}
              </div>
              <div className="mt-2 text-xl font-bold text-slate-800">
                {money(o.finalAmount)}
              </div>
            </button>
          ))}
          {(orders ?? []).length === 0 && (
            <p className="text-slate-500">Buyurtmalar yoʻq.</p>
          )}
        </div>
      )}

      {/* Detail + receipt + payment */}
      <Modal
        open={!!current}
        onClose={() => setSelected(null)}
        title={`Stol ${current?.table?.tableNumber ?? ''} — buyurtma`}
      >
        {current && (
          <div className="space-y-3">
            <div className="max-h-[50vh] overflow-y-auto rounded-xl border border-slate-200">
              <Receipt
                order={current}
                restaurantName={settings?.name ?? 'Restoran'}
                mode={isOpen ? 'bill' : 'receipt'}
              />
            </div>

            <div className="flex gap-2">
              <button onClick={() => window.print()} className="btn-ghost flex-1">
                🖨 {isOpen ? 'Hisob chiqarish' : 'Chek chiqarish'}
              </button>
            </div>

            {isOpen && canPay && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={busy}
                    onClick={() => pay('CASH')}
                    className="btn-success !py-3"
                  >
                    💵 Naqd toʻlov
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => pay('CARD')}
                    className="btn-primary !py-3"
                  >
                    💳 Karta
                  </button>
                </div>
                <button
                  disabled={busy}
                  onClick={() => {
                    const reason = prompt('Bekor qilish sababi?');
                    if (reason) cancelOrder.mutate({ id: current.id, reason });
                  }}
                  className="w-full text-xs text-red-500 hover:underline"
                >
                  Buyurtmani bekor qilish
                </button>
              </>
            )}
            {isOpen && !canPay && (
              <p className="text-center text-xs text-slate-400">
                Toʻlovni kassir amalga oshiradi.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useMenu } from '@/hooks/useMenu';
import { useAddItems, useCreateOrder, useOrder } from '@/hooks/useOrders';
import { useRestaurantSettings } from '@/hooks/useRestaurantSettings';
import { useTables } from '@/hooks/useTables';
import { money } from '@/lib/format';
import { imageSrc } from '@/lib/image';
import { useAuthStore } from '@/store/auth.store';
import { useCartStore } from '@/store/cart.store';

export default function TableOrderPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const role = useAuthStore((s) => s.user?.role);
  const canOrder = role === 'WAITER' || role === 'ADMIN';

  const { data: tables } = useTables();
  const { data: menu, isLoading } = useMenu();
  const { data: settings } = useRestaurantSettings();
  const createOrder = useCreateOrder();
  const addItems = useAddItems();
  const cart = useCartStore();

  const table = tables?.find((t) => t.id === id);
  const isOccupied = !!table?.currentOrderId;
  const { data: currentOrder } = useOrder(table?.currentOrderId);
  const servicePercent = settings?.servicePercent ?? 10;

  const [activeCat, setActiveCat] = useState<string>('');

  useEffect(() => {
    if (id) cart.openTable(id);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = useMemo(
    () => Array.from(new Set((menu ?? []).map((m) => m.category))),
    [menu],
  );
  useEffect(() => {
    if (categories.length && !activeCat) setActiveCat(categories[0]);
  }, [categories, activeCat]);

  const visible = (menu ?? []).filter((m) => m.category === activeCat);

  const submit = () => {
    if (cart.lines.length === 0) return;
    const items = cart.lines.map((l) => ({
      menuItemId: l.menuItemId,
      quantity: l.quantity,
      isHalf: l.isHalf,
      note: l.note,
    }));
    const onSuccess = () => {
      cart.clear();
      router.push('/tables');
    };
    if (isOccupied && table?.currentOrderId) {
      addItems.mutate({ id: table.currentOrderId, items }, { onSuccess });
    } else {
      createOrder.mutate({ tableId: id, items, servicePercent }, { onSuccess });
    }
  };

  const pending = createOrder.isPending || addItems.isPending;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Menu side */}
      <div className="lg:col-span-2">
        <div className="mb-3 flex items-center gap-2">
          <button onClick={() => router.back()} className="btn-ghost !px-3 !py-2">
            ← Orqaga
          </button>
          <div>
            <h1 className="text-lg font-bold leading-tight">
              Stol {table?.tableNumber ?? ''}
            </h1>
            <p className="text-xs text-slate-500">
              {isOccupied ? 'Band — qoʻshimcha (dopis)' : 'Boʻsh — yangi buyurtma'}
            </p>
          </div>
        </div>

        {!canOrder && (
          <div className="card mb-3 bg-amber-50 p-3 text-sm text-amber-700">
            Buyurtma faqat ofitsiant yoki admin tomonidan qabul qilinadi.
          </div>
        )}

        {/* Category tabs */}
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                activeCat === c
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {isLoading ? (
          <p className="text-slate-500">Menyu yuklanmoqda…</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {visible.map((m) => (
              <button
                key={m.id}
                disabled={!m.isAvailable || !canOrder}
                onClick={() => cart.addItem(m)}
                className="card overflow-hidden text-left transition active:scale-[0.98] hover:border-blue-400 disabled:opacity-40"
              >
                <div className="relative h-28 w-full bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageSrc(m.imageUrl)}
                    alt={m.name}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.visibility = 'hidden';
                    }}
                  />
                  {!m.isAvailable && (
                    <span className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-semibold text-red-600">
                      Stop-list
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <div className="text-sm font-semibold leading-tight">{m.name}</div>
                  <div className="mt-1 font-bold text-blue-600">{money(m.price)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Cart side */}
      <aside className="card h-fit p-4 lg:sticky lg:top-20">
        {/* Existing order (when adding to an occupied table) */}
        {isOccupied && currentOrder?.items?.length ? (
          <div className="mb-3 rounded-xl bg-slate-50 p-3">
            <p className="mb-1 text-xs font-semibold text-slate-500">
              Joriy buyurtma ({currentOrder.items.length} ta)
            </p>
            <p className="text-sm">
              Jami: <b>{money(currentOrder.totalAmount)}</b>
            </p>
          </div>
        ) : null}

        <h3 className="mb-3 text-lg font-semibold">
          {isOccupied ? 'Qoʻshiladigan' : 'Savat'}
        </h3>

        {cart.lines.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">Taom tanlang…</p>
        ) : (
          <ul className="space-y-2">
            {cart.lines.map((l) => (
              <li
                key={`${l.menuItemId}:${l.isHalf}`}
                className="flex items-center gap-2 text-sm"
              >
                <span className="flex-1 leading-tight">{l.name}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      cart.setQuantity(l.menuItemId, !!l.isHalf, l.quantity - 1)
                    }
                    className="h-9 w-9 rounded-lg bg-slate-100 text-lg active:scale-95"
                  >
                    −
                  </button>
                  <span className="w-7 text-center font-medium">{l.quantity}</span>
                  <button
                    onClick={() =>
                      cart.setQuantity(l.menuItemId, !!l.isHalf, l.quantity + 1)
                    }
                    className="h-9 w-9 rounded-lg bg-slate-100 text-lg active:scale-95"
                  >
                    +
                  </button>
                </div>
                <span className="w-20 text-right text-slate-600">
                  {money(l.unitPrice * l.quantity)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 space-y-1 border-t pt-3 text-sm">
          <div className="flex justify-between text-slate-500">
            <span>Qoʻshiladigan summa</span>
            <span>{money(cart.total())}</span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>Xizmat {servicePercent}%</span>
            <span>{money((cart.total() * servicePercent) / 100)}</span>
          </div>
          <div className="flex justify-between text-base font-bold">
            <span>Yakuniy</span>
            <span>{money(cart.total() * (1 + servicePercent / 100))}</span>
          </div>
        </div>

        <button
          onClick={submit}
          disabled={cart.lines.length === 0 || pending || !canOrder}
          className="btn-success mt-4 w-full !py-3 text-base"
        >
          {pending
            ? 'Yuborilmoqda…'
            : isOccupied
              ? 'Buyurtmaga qoʻshish'
              : 'Buyurtma berish'}
        </button>
        <p className="mt-2 text-center text-xs text-slate-400">
          Offline boʻlsangiz ham saqlanadi va internet kelganda yuboriladi.
        </p>
      </aside>
    </div>
  );
}

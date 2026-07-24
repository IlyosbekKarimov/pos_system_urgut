'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Modal } from '@/components/Modal';
import { SkeletonGrid } from '@/components/Skeleton';
import { useSetTableStatus, useTables } from '@/hooks/useTables';
import { toast } from '@/store/toast.store';
import type { Table, TableStatus } from '@/types';

const STATUS_STYLE: Record<TableStatus, { bg: string; label: string }> = {
  FREE: { bg: 'bg-emerald-500', label: 'Boʻsh' },
  OCCUPIED: { bg: 'bg-red-500', label: 'Band' },
  BILL_REQUESTED: { bg: 'bg-amber-500', label: 'Hisob soʻraldi' },
  DIRTY: { bg: 'bg-slate-500', label: 'Tozalash' },
};

export default function TablesPage() {
  const router = useRouter();
  const { data: tables, isLoading, isError, error } = useTables();
  const setStatus = useSetTableStatus();
  const [selected, setSelected] = useState<Table | null>(null);

  const onTableClick = (t: Table) => {
    if (t.status === 'FREE') {
      router.push(`/tables/${t.id}`);
    } else {
      setSelected(t);
    }
  };

  const changeStatus = (t: Table, status: TableStatus, msg: string) => {
    setStatus.mutate(
      { id: t.id, status },
      {
        onSuccess: () => {
          toast.success(msg);
          setSelected(null);
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  if (isError)
    return <p className="text-red-600">Xatolik: {(error as Error).message}</p>;

  const byHall = (tables ?? []).reduce<Record<string, Table[]>>((acc, t) => {
    (acc[t.hallName] ??= []).push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Stollar</h1>
        <div className="flex flex-wrap gap-3 text-xs">
          {(Object.keys(STATUS_STYLE) as TableStatus[]).map((k) => (
            <span key={k} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded-full ${STATUS_STYLE[k].bg}`} />
              {STATUS_STYLE[k].label}
            </span>
          ))}
        </div>
      </div>

      {isLoading ? (
        <SkeletonGrid count={8} />
      ) : (
        Object.entries(byHall).map(([hall, items]) => (
          <section key={hall}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
              {hall}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {items.map((t) => {
                const s = STATUS_STYLE[t.status];
                return (
                  <button
                    key={t.id}
                    onClick={() => onTableClick(t)}
                    className={`flex aspect-square flex-col items-center justify-center rounded-2xl text-white shadow transition active:scale-95 hover:brightness-105 ${s.bg}`}
                  >
                    <span className="text-3xl font-extrabold">{t.tableNumber}</span>
                    <span className="mt-1 px-1 text-center text-[11px] opacity-90">
                      {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))
      )}

      {(tables ?? []).length === 0 && !isLoading && (
        <p className="text-slate-500">Stollar yoʻq. Admin paneldan qoʻshing.</p>
      )}

      {/* Action sheet for a non-free table */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={`Stol ${selected?.tableNumber ?? ''}`}
      >
        {selected && (
          <div className="space-y-2">
            <button
              onClick={() => router.push(`/tables/${selected.id}`)}
              className="btn-primary w-full !py-3"
            >
              ➕ Buyurtmaga qoʻshish (dopis)
            </button>

            {selected.status === 'OCCUPIED' && (
              <button
                onClick={() =>
                  changeStatus(selected, 'BILL_REQUESTED', 'Hisob soʻraldi — kassaga')
                }
                className="btn-ghost w-full !py-3"
              >
                🧾 Hisob soʻraldi
              </button>
            )}
            {selected.status === 'BILL_REQUESTED' && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-center text-sm text-amber-700">
                Toʻlov kassada amalga oshiriladi.
              </p>
            )}
            {selected.status === 'DIRTY' && (
              <button
                onClick={() => changeStatus(selected, 'FREE', 'Stol boʻshatildi')}
                className="btn-success w-full !py-3"
              >
                ✅ Tozalandi — boʻsh qilish
              </button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

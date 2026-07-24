'use client';

import { FormEvent, useState } from 'react';
import { Modal } from '@/components/Modal';
import { useCreateTable, useDeleteTable, useTables } from '@/hooks/useTables';
import type { Table } from '@/types';

export default function TablesAdminPage() {
  const { data: tables, isLoading } = useTables();
  const createTable = useCreateTable();
  const deleteTable = useDeleteTable();

  const [open, setOpen] = useState(false);
  const [tableNumber, setTableNumber] = useState('');
  const [hallName, setHallName] = useState('Asosiy zal');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    createTable.mutate(
      { tableNumber, hallName },
      { onSuccess: () => { setOpen(false); setTableNumber(''); } },
    );
  };

  const byHall = (tables ?? []).reduce<Record<string, Table[]>>((acc, t) => {
    (acc[t.hallName] ??= []).push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Stollar sozlash</h1>
          <p className="text-sm text-slate-500">Zallar va stollarni boshqarish</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          + Stol qoʻshish
        </button>
      </div>

      {isLoading ? (
        <p className="text-slate-500">Yuklanmoqda…</p>
      ) : (
        Object.entries(byHall).map(([hall, items]) => (
          <section key={hall}>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              {hall}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {items.map((t) => (
                <div key={t.id} className="card flex flex-col items-center p-3">
                  <span className="text-xl font-bold">{t.tableNumber}</span>
                  <span className="text-xs text-slate-400">{t.status}</span>
                  <button
                    onClick={() => {
                      if (confirm(`Stol ${t.tableNumber} oʻchirilsinmi?`))
                        deleteTable.mutate(t.id);
                    }}
                    className="mt-2 text-xs text-red-500 hover:underline"
                  >
                    Oʻchirish
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Yangi stol">
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="label">Stol raqami / nomi</label>
            <input
              className="input"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="1, Sufa-2, Kabina-3"
              required
            />
          </div>
          <div>
            <label className="label">Zal</label>
            <input
              className="input"
              value={hallName}
              onChange={(e) => setHallName(e.target.value)}
              placeholder="Asosiy zal"
              required
            />
          </div>
          {createTable.isError && (
            <p className="text-sm text-red-600">{createTable.error.message}</p>
          )}
          <button className="btn-primary w-full" disabled={createTable.isPending}>
            {createTable.isPending ? 'Saqlanmoqda…' : 'Qoʻshish'}
          </button>
        </form>
      </Modal>
    </div>
  );
}

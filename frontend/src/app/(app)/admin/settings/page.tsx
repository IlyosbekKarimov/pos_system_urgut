'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  useRestaurantSettings,
  useUpdateSettings,
} from '@/hooks/useRestaurantSettings';

export default function SettingsPage() {
  const { data: settings, isLoading } = useRestaurantSettings();
  const update = useUpdateSettings();

  const [name, setName] = useState('');
  const [servicePercent, setServicePercent] = useState(10);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setName(settings.name);
      setServicePercent(settings.servicePercent);
    }
  }, [settings]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    update.mutate(
      { name, servicePercent },
      { onSuccess: () => setSaved(true) },
    );
  };

  if (isLoading) return <p className="text-slate-500">Yuklanmoqda…</p>;

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Sozlamalar</h1>
        <p className="text-sm text-slate-500">Restoran sozlamalari</p>
      </div>

      <form onSubmit={submit} className="card space-y-4 p-5">
        <div>
          <label className="label">Restoran nomi</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>

        <div>
          <label className="label">Xizmat haqi (%)</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={30}
              value={servicePercent}
              onChange={(e) => setServicePercent(Number(e.target.value))}
              className="flex-1"
            />
            <span className="w-16 rounded-lg bg-slate-100 py-2 text-center font-bold">
              {servicePercent}%
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Yangi buyurtmalarga shu foiz qoʻshiladi (Oʻzbekistonda odatda 10–15%).
          </p>
        </div>

        {saved && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            ✅ Saqlandi
          </p>
        )}
        <button className="btn-primary w-full" disabled={update.isPending}>
          {update.isPending ? 'Saqlanmoqda…' : 'Saqlash'}
        </button>
      </form>
    </div>
  );
}

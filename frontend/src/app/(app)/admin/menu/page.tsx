'use client';

import { FormEvent, useMemo, useState } from 'react';
import { ImagePicker } from '@/components/ImagePicker';
import { Modal } from '@/components/Modal';
import {
  useCreateMenuItem,
  useDeleteMenuItem,
  useMenu,
  useSetMenuAvailability,
} from '@/hooks/useMenu';
import { money } from '@/lib/format';
import { imageSrc } from '@/lib/image';

export default function MenuAdminPage() {
  const { data: menu, isLoading } = useMenu();
  const createItem = useCreateMenuItem();
  const setAvailability = useSetMenuAvailability();
  const deleteItem = useDeleteMenuItem();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const categories = useMemo(
    () => Array.from(new Set((menu ?? []).map((m) => m.category))),
    [menu],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    createItem.mutate(
      { name, price: Number(price), category, imageUrl: imageUrl || undefined },
      {
        onSuccess: () => {
          setOpen(false);
          setName('');
          setPrice('');
          setImageUrl('');
        },
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Menyu</h1>
          <p className="text-sm text-slate-500">
            Taomlar, narxlar va stop-list boshqaruvi
          </p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          + Taom qoʻshish
        </button>
      </div>

      {isLoading ? (
        <p className="text-slate-500">Yuklanmoqda…</p>
      ) : (
        categories.map((cat) => (
          <section key={cat}>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              {cat}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(menu ?? [])
                .filter((m) => m.category === cat)
                .map((m) => (
                  <div key={m.id} className="card flex overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageSrc(m.imageUrl)}
                      alt={m.name}
                      className="h-24 w-24 shrink-0 bg-slate-100 object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.visibility = 'hidden';
                      }}
                    />
                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <div className="font-medium leading-tight">{m.name}</div>
                        <div className="text-sm text-slate-500">{money(m.price)}</div>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={() =>
                            setAvailability.mutate({
                              id: m.id,
                              isAvailable: !m.isAvailable,
                            })
                          }
                          className={`badge cursor-pointer ${
                            m.isAvailable
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {m.isAvailable ? 'Sotuvda' : 'Stop-list'}
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`"${m.name}" oʻchirilsinmi?`))
                              deleteItem.mutate(m.id);
                          }}
                          className="ml-auto text-xs text-red-500 hover:underline"
                        >
                          Oʻchirish
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        ))
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Yangi taom">
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="label">Nomi</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Narxi (soʻm)</label>
              <input
                type="number"
                className="input"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                min={0}
                required
              />
            </div>
            <div>
              <label className="label">Kategoriya</label>
              <input
                className="input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                list="cats"
                required
              />
              <datalist id="cats">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>
          <div>
            <label className="label">Rasm</label>
            <ImagePicker value={imageUrl} onChange={setImageUrl} />
          </div>
          {createItem.isError && (
            <p className="text-sm text-red-600">{createItem.error.message}</p>
          )}
          <button className="btn-primary w-full" disabled={createItem.isPending}>
            {createItem.isPending ? 'Saqlanmoqda…' : 'Qoʻshish'}
          </button>
        </form>
      </Modal>
    </div>
  );
}

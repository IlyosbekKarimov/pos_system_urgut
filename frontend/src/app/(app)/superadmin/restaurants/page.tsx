'use client';

import { FormEvent, useState } from 'react';
import { Modal } from '@/components/Modal';
import {
  useCreateRestaurant,
  useRestaurants,
  useUpdateRestaurant,
} from '@/hooks/useRestaurants';
import { useCreateStaff } from '@/hooks/useStaff';
import { toast } from '@/store/toast.store';
import type { Restaurant, SubscriptionType } from '@/types';

const SUB_LABEL: Record<SubscriptionType, string> = {
  MONTHLY: 'Oylik',
  YEARLY: 'Yillik',
  LIFETIME: 'Muddatsiz',
};

export default function RestaurantsAdminPage() {
  const { data: restaurants, isLoading } = useRestaurants();
  const createRestaurant = useCreateRestaurant();
  const updateRestaurant = useUpdateRestaurant();
  const createStaff = useCreateStaff();

  const [showCreate, setShowCreate] = useState(false);
  const [adminFor, setAdminFor] = useState<Restaurant | null>(null);

  const [name, setName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [subType, setSubType] = useState<SubscriptionType>('MONTHLY');
  const [expiresAt, setExpiresAt] = useState('2027-12-31');

  const [aName, setAName] = useState('');
  const [aUser, setAUser] = useState('');
  const [aPass, setAPass] = useState('');

  const submitRestaurant = (e: FormEvent) => {
    e.preventDefault();
    createRestaurant.mutate(
      {
        name,
        subdomain,
        subscriptionType: subType,
        expiresAt:
          subType === 'LIFETIME' ? undefined : new Date(expiresAt).toISOString(),
      },
      {
        onSuccess: () => {
          toast.success('Restoran yaratildi');
          setShowCreate(false);
          setName('');
          setSubdomain('');
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  const submitAdmin = (e: FormEvent) => {
    e.preventDefault();
    if (!adminFor) return;
    createStaff.mutate(
      { name: aName, username: aUser, password: aPass, role: 'ADMIN', restaurantId: adminFor.id },
      {
        onSuccess: () => {
          toast.success('Admin yaratildi');
          setAdminFor(null);
          setAName('');
          setAUser('');
          setAPass('');
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  const toggleActive = (r: Restaurant) => {
    updateRestaurant.mutate(
      { id: r.id, input: { isActive: !r.isActive } },
      {
        onSuccess: () =>
          toast.success(r.isActive ? 'Faolsizlantirildi' : 'Qayta faollashtirildi'),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Restoranlar</h1>
          <p className="text-sm text-slate-500">Platforma tenantlarini boshqarish</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          + Yangi restoran
        </button>
      </div>

      {isLoading ? (
        <p className="text-slate-500">Yuklanmoqda…</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(restaurants ?? []).map((r) => (
            <div key={r.id} className={`card p-4 ${!r.isActive ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{r.name}</h3>
                  <p className="text-sm text-slate-400">{r.subdomain}.pos.uz</p>
                </div>
                <span
                  className={`badge ${
                    r.isActive
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-red-100 text-red-600'
                  }`}
                >
                  {r.isActive ? 'Faol' : 'Yopiq'}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2 text-xs">
                <span className="badge bg-blue-50 text-blue-600">
                  {SUB_LABEL[r.subscriptionType]}
                </span>
                <span className="text-slate-500">
                  {r.subscriptionType === 'LIFETIME'
                    ? 'Muddatsiz'
                    : r.expiresAt
                      ? `tugashi: ${new Date(r.expiresAt).toLocaleDateString('uz')}`
                      : ''}
                </span>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => setAdminFor(r)}
                  className="btn-ghost flex-1 !py-1.5 text-xs"
                >
                  👤 Admin
                </button>
                <button
                  onClick={() => toggleActive(r)}
                  className={`!py-1.5 text-xs ${r.isActive ? 'btn-danger' : 'btn-success'}`}
                >
                  {r.isActive ? 'Yopish' : '✅ Faollashtirish'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create restaurant */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Yangi restoran">
        <form onSubmit={submitRestaurant} className="space-y-3">
          <div>
            <label className="label">Nomi</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="label">Subdomain</label>
            <input
              className="input"
              value={subdomain}
              onChange={(e) => setSubdomain(e.target.value.toLowerCase())}
              placeholder="urgut-lazzat"
              pattern="[a-z0-9-]+"
              required
            />
          </div>
          <div>
            <label className="label">Obuna turi</label>
            <div className="grid grid-cols-3 gap-2">
              {(['MONTHLY', 'YEARLY', 'LIFETIME'] as SubscriptionType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSubType(t)}
                  className={`rounded-lg py-2 text-sm font-medium ${
                    subType === t ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {SUB_LABEL[t]}
                </button>
              ))}
            </div>
          </div>
          {subType !== 'LIFETIME' && (
            <div>
              <label className="label">Obuna tugash sanasi</label>
              <input
                type="date"
                className="input"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                required
              />
            </div>
          )}
          <button className="btn-primary w-full" disabled={createRestaurant.isPending}>
            {createRestaurant.isPending ? 'Saqlanmoqda…' : 'Yaratish'}
          </button>
        </form>
      </Modal>

      {/* Create admin */}
      <Modal
        open={!!adminFor}
        onClose={() => setAdminFor(null)}
        title={`Admin: ${adminFor?.name ?? ''}`}
      >
        <form onSubmit={submitAdmin} className="space-y-3">
          <div>
            <label className="label">Ism</label>
            <input className="input" value={aName} onChange={(e) => setAName(e.target.value)} required />
          </div>
          <div>
            <label className="label">Login</label>
            <input className="input" value={aUser} onChange={(e) => setAUser(e.target.value)} required />
          </div>
          <div>
            <label className="label">Parol</label>
            <input className="input" value={aPass} onChange={(e) => setAPass(e.target.value)} minLength={4} required />
          </div>
          <button className="btn-primary w-full" disabled={createStaff.isPending}>
            {createStaff.isPending ? 'Saqlanmoqda…' : 'Admin yaratish'}
          </button>
        </form>
      </Modal>
    </div>
  );
}

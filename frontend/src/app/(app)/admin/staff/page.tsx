'use client';

import { FormEvent, useEffect, useState } from 'react';
import { Modal } from '@/components/Modal';
import {
  useCreateStaff,
  useDeleteStaff,
  useStaff,
  useUpdateStaff,
} from '@/hooks/useStaff';
import { toast } from '@/store/toast.store';
import type { StaffUser, UserRole } from '@/types';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'ADMIN', label: 'Administrator' },
  { value: 'CASHIER', label: 'Kassir' },
  { value: 'WAITER', label: 'Ofitsiant' },
  { value: 'KITCHEN', label: 'Oshxona' },
];
const roleLabel = (r: string) =>
  ROLE_OPTIONS.find((o) => o.value === r)?.label ?? r;

const ROLE_BADGE: Record<string, string> = {
  ADMIN: 'bg-purple-100 text-purple-700',
  CASHIER: 'bg-blue-100 text-blue-700',
  WAITER: 'bg-amber-100 text-amber-700',
  KITCHEN: 'bg-emerald-100 text-emerald-700',
};

export default function StaffPage() {
  const { data: staff, isLoading } = useStaff();
  const createStaff = useCreateStaff();
  const updateStaff = useUpdateStaff();
  const deleteStaff = useDeleteStaff();

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<StaffUser | null>(null);

  // shared form state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('WAITER');

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setRole(editing.role);
      setPassword('');
    }
  }, [editing]);

  const openCreate = () => {
    setName('');
    setUsername('');
    setPassword('');
    setRole('WAITER');
    setCreating(true);
  };

  const submitCreate = (e: FormEvent) => {
    e.preventDefault();
    createStaff.mutate(
      { name, username, password, role },
      {
        onSuccess: () => {
          toast.success('Xodim qoʻshildi');
          setCreating(false);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const submitEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateStaff.mutate(
      { id: editing.id, input: { name, role, password: password || undefined } },
      {
        onSuccess: () => {
          toast.success('Saqlandi');
          setEditing(null);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const remove = (u: StaffUser) => {
    if (!confirm(`"${u.name}" oʻchirilsinmi?`)) return;
    deleteStaff.mutate(u.id, {
      onSuccess: () => toast.success('Oʻchirildi'),
      onError: (e) => toast.error(e.message),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Xodimlar</h1>
          <p className="text-sm text-slate-500">Restoran xodimlarini boshqarish</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          + Xodim qoʻshish
        </button>
      </div>

      {isLoading ? (
        <p className="text-slate-500">Yuklanmoqda…</p>
      ) : (
        <div className="card divide-y divide-slate-100">
          {(staff ?? []).map((u) => (
            <div key={u.id} className="flex items-center justify-between p-3.5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 font-semibold text-slate-500">
                  {u.name.charAt(0)}
                </div>
                <div>
                  <div className="font-medium">{u.name}</div>
                  <div className="text-sm text-slate-400">@{u.username}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`badge ${ROLE_BADGE[u.role] ?? 'bg-slate-100'}`}>
                  {roleLabel(u.role)}
                </span>
                <button
                  onClick={() => setEditing(u)}
                  className="text-sm text-blue-600 hover:underline"
                >
                  Tahrirlash
                </button>
                <button
                  onClick={() => remove(u)}
                  className="text-sm text-red-500 hover:underline"
                >
                  Oʻchirish
                </button>
              </div>
            </div>
          ))}
          {(staff ?? []).length === 0 && (
            <p className="p-4 text-slate-500">Hali xodim yoʻq.</p>
          )}
        </div>
      )}

      {/* Create */}
      <Modal open={creating} onClose={() => setCreating(false)} title="Yangi xodim">
        <form onSubmit={submitCreate} className="space-y-3">
          <Field label="Ism familiya" value={name} onChange={setName} required />
          <Field label="Login" value={username} onChange={setUsername} required />
          <Field label="Parol" value={password} onChange={setPassword} required minLength={4} />
          <RoleSelect role={role} setRole={setRole} />
          <button className="btn-primary w-full" disabled={createStaff.isPending}>
            {createStaff.isPending ? 'Saqlanmoqda…' : 'Qoʻshish'}
          </button>
        </form>
      </Modal>

      {/* Edit */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Tahrirlash: ${editing?.username ?? ''}`}>
        <form onSubmit={submitEdit} className="space-y-3">
          <Field label="Ism familiya" value={name} onChange={setName} required />
          <RoleSelect role={role} setRole={setRole} />
          <Field
            label="Yangi parol (ixtiyoriy)"
            value={password}
            onChange={setPassword}
            placeholder="oʻzgartirmaslik uchun boʻsh qoldiring"
          />
          <button className="btn-primary w-full" disabled={updateStaff.isPending}>
            {updateStaff.isPending ? 'Saqlanmoqda…' : 'Saqlash'}
          </button>
        </form>
      </Modal>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
  minLength,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  minLength?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        minLength={minLength}
        placeholder={placeholder}
      />
    </div>
  );
}

function RoleSelect({
  role,
  setRole,
}: {
  role: UserRole;
  setRole: (r: UserRole) => void;
}) {
  return (
    <div>
      <label className="label">Lavozim</label>
      <select className="input" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
        {ROLE_OPTIONS.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
    </div>
  );
}

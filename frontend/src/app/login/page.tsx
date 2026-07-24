'use client';

import { FormEvent, useState } from 'react';
import { useLogin } from '@/hooks/useAuth';

const DEMO = [
  { label: 'SUPERADMIN', u: 'superadmin', p: 'superadmin123' },
  { label: 'ADMIN', u: 'admin', p: 'admin123' },
  { label: 'KASSIR', u: 'kassir', p: 'kassir123' },
  { label: 'OFITSIANT', u: 'ofitsiant', p: 'ofitsiant123' },
  { label: 'OSHPAZ', u: 'oshpaz', p: 'oshpaz123' },
];

export default function LoginPage() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const login = useLogin();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    login.mutate({ username, password });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-2xl font-black">
            P
          </div>
          <h1 className="text-2xl font-bold">POS Tizimi</h1>
          <p className="text-sm text-white/70">Restoran va choyxonalar uchun</p>
        </div>

        <form onSubmit={onSubmit} className="card space-y-4 p-6">
          <div>
            <label className="label">Login</label>
            <input
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div>
            <label className="label">Parol</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          {login.isError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {login.error.message}
            </p>
          )}

          <button
            type="submit"
            disabled={login.isPending}
            className="btn-primary w-full"
          >
            {login.isPending ? 'Kirilmoqda…' : 'Kirish'}
          </button>
        </form>

        <div className="mt-4 rounded-xl bg-white/10 p-3">
          <p className="mb-2 text-center text-xs font-medium text-white/70">
            Demo hisoblar (bosing)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO.map((d) => (
              <button
                key={d.u}
                onClick={() => {
                  setUsername(d.u);
                  setPassword(d.p);
                }}
                className="rounded-lg bg-white/15 px-2 py-1.5 text-xs font-medium text-white hover:bg-white/25"
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

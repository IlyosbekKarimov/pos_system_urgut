'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { SyncStatusBar } from '@/components/SyncStatusBar';
import { Toaster } from '@/components/Toaster';
import { useRealtime } from '@/hooks/useRealtime';
import { isActive, navForRole } from '@/lib/nav';
import { useAuthStore } from '@/store/auth.store';

const ROLE_LABEL: Record<string, string> = {
  SUPERADMIN: 'Platforma',
  ADMIN: 'Administrator',
  CASHIER: 'Kassir',
  WAITER: 'Ofitsiant',
  KITCHEN: 'Oshxona',
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, user, logout, hasHydrated } = useAuthStore();

  // Subscribe to live order/table updates (no-op until token is present).
  useRealtime();

  useEffect(() => {
    // Only decide after localStorage has been read (avoids refresh logout).
    if (hasHydrated && !isAuthenticated) router.replace('/login');
  }, [hasHydrated, isAuthenticated, router]);

  if (!hasHydrated) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-400">
        Yuklanmoqda…
      </div>
    );
  }
  if (!isAuthenticated || !user) return null;

  const nav = navForRole(user.role);

  return (
    <div className="flex min-h-screen flex-col">
      <SyncStatusBar />
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-blue-600">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-white">
                P
              </span>
              POS
            </span>
            <nav className="hidden gap-1 md:flex">
              {nav.map((item) => {
                const active = isActive(item, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="mr-1">{item.icon}</span>
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold leading-tight">
                {user.name}
              </div>
              <div className="text-xs text-slate-400">
                {ROLE_LABEL[user.role] ?? user.role}
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                router.replace('/login');
              }}
              className="btn-ghost !px-3 !py-1.5"
            >
              Chiqish
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 md:hidden">
          {nav.map((item) => {
            const active = isActive(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-600'
                }`}
              >
                {item.icon} {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 p-4">{children}</main>
      <Toaster />
    </div>
  );
}

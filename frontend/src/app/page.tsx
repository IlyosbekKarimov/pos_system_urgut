'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { landingFor } from '@/lib/nav';
import { useAuthStore } from '@/store/auth.store';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, user, hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!hasHydrated) return;
    if (isAuthenticated && user) router.replace(landingFor(user.role));
    else router.replace('/login');
  }, [hasHydrated, isAuthenticated, user, router]);

  return (
    <div className="flex h-screen items-center justify-center text-gray-500">
      Yuklanmoqda…
    </div>
  );
}

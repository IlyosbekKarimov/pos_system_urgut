'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api/endpoints';
import { landingFor } from '@/lib/nav';
import { useAuthStore } from '@/store/auth.store';
import type { LoginResponse } from '@/types';

export function useLogin() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation<LoginResponse, Error, { username: string; password: string }>({
    mutationFn: ({ username, password }) => authApi.login(username, password),
    onSuccess: (data) => {
      setSession(data);
      router.replace(landingFor(data.user.role));
    },
  });
}

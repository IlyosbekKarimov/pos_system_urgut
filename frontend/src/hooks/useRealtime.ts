'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/auth.store';

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ??
  (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1').replace(
    /\/api\/v1\/?$/,
    '',
  );

/**
 * Live updates: connects to the backend Socket.IO gateway (authenticated by
 * JWT), joins the tenant room server-side, and invalidates the relevant React
 * Query caches whenever orders or tables change — so the floor & orders screens
 * refresh themselves the instant a waiter takes an order or a cashier pays.
 */
export function useRealtime() {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (!token) return;

    const socket: Socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('orders:changed', () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    });
    socket.on('tables:changed', () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    });

    return () => {
      socket.disconnect();
    };
  }, [token, queryClient]);
}

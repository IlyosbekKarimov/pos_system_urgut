import type { OrderStatus } from '@/types';

/** Centralised query keys — avoids string typos and eases invalidation. */
export const qk = {
  tables: ['tables'] as const,
  table: (id: string) => ['tables', id] as const,
  menu: (category?: string) => ['menu', category ?? 'all'] as const,
  orders: (status?: OrderStatus) => ['orders', status ?? 'all'] as const,
  order: (id: string) => ['orders', id] as const,
};

/** Mutation keys — must be stable so persisted/paused mutations can resume. */
export const mk = {
  createOrder: ['orders', 'create'] as const,
  payOrder: ['orders', 'pay'] as const,
  cancelOrder: ['orders', 'cancel'] as const,
  setTableStatus: ['tables', 'status'] as const,
};

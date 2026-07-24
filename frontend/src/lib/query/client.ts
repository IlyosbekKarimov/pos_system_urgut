import { QueryClient } from '@tanstack/react-query';
import { ordersApi, tablesApi } from '@/lib/api/endpoints';
import type {
  CreateOrderInput,
  PayOrderInput,
  Table,
  TableStatus,
} from '@/types';
import { mk, qk } from './keys';

/**
 * The QueryClient is the heart of our offline-first strategy.
 *
 * - `networkMode: 'online'` (default): while offline, queries serve the
 *   persisted cache and mutations are PAUSED (queued), not failed.
 * - Mutation *defaults* (mutationFn + optimistic onMutate) are registered by
 *   key here so that mutations restored from storage after a reload can be
 *   resumed — the queue survives a full page refresh while offline.
 * - On reconnect, PersistQueryClientProvider calls resumePausedMutations()
 *   and the queue flushes to the backend in order.
 */
export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 1000 * 60 * 60 * 24, // 24h — keep cache for offline boots
        retry: 2,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 3,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
      },
    },
  });

  // ── Create order: optimistic table → OCCUPIED ──────────────
  client.setMutationDefaults(mk.createOrder, {
    mutationFn: (input: CreateOrderInput) => ordersApi.create(input),
    onMutate: async (input: CreateOrderInput) => {
      await client.cancelQueries({ queryKey: qk.tables });
      const prev = client.getQueryData<Table[]>(qk.tables);
      client.setQueryData<Table[]>(qk.tables, (old) =>
        old?.map((t) =>
          t.id === input.tableId
            ? { ...t, status: 'OCCUPIED' as TableStatus }
            : t,
        ),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      const c = ctx as { prev?: Table[] } | undefined;
      if (c?.prev) client.setQueryData(qk.tables, c.prev);
    },
    onSettled: () => {
      client.invalidateQueries({ queryKey: qk.tables });
      client.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  // ── Pay order: optimistic table → FREE ─────────────────────
  client.setMutationDefaults(mk.payOrder, {
    mutationFn: (vars: { id: string; input: PayOrderInput }) =>
      ordersApi.pay(vars.id, vars.input),
    onSettled: () => {
      client.invalidateQueries({ queryKey: qk.tables });
      client.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  // ── Cancel order ───────────────────────────────────────────
  client.setMutationDefaults(mk.cancelOrder, {
    mutationFn: (vars: { id: string; reason: string }) =>
      ordersApi.cancel(vars.id, vars.reason),
    onSettled: () => {
      client.invalidateQueries({ queryKey: qk.tables });
      client.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  // ── Set table status: optimistic update ────────────────────
  client.setMutationDefaults(mk.setTableStatus, {
    mutationFn: (vars: { id: string; status: TableStatus }) =>
      tablesApi.updateStatus(vars.id, vars.status),
    onMutate: async (vars: { id: string; status: TableStatus }) => {
      await client.cancelQueries({ queryKey: qk.tables });
      const prev = client.getQueryData<Table[]>(qk.tables);
      client.setQueryData<Table[]>(qk.tables, (old) =>
        old?.map((t) => (t.id === vars.id ? { ...t, status: vars.status } : t)),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      const c = ctx as { prev?: Table[] } | undefined;
      if (c?.prev) client.setQueryData(qk.tables, c.prev);
    },
    onSettled: () => client.invalidateQueries({ queryKey: qk.tables }),
  });

  return client;
}

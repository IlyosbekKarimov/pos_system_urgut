'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api/endpoints';
import { mk, qk } from '@/lib/query/keys';
import type {
  CreateOrderInput,
  Order,
  OrderStatus,
  PayOrderInput,
} from '@/types';

export function useOrders(status?: OrderStatus) {
  return useQuery({
    queryKey: qk.orders(status),
    queryFn: () => ordersApi.list(status),
  });
}

export function useOrder(id: string | null | undefined) {
  return useQuery({
    queryKey: qk.order(id ?? 'none'),
    queryFn: () => ordersApi.get(id as string),
    enabled: !!id,
  });
}

/** KDS: active kitchen tickets (kept live via useRealtime invalidation). */
export function useKitchenOrders() {
  return useQuery({
    queryKey: ['orders', 'kitchen'],
    queryFn: () => ordersApi.kitchen(),
  });
}

export function useSetOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; status: OrderStatus }) =>
      ordersApi.setStatus(v.id, v.status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
}

/** "Dopis" — add items to an existing open order. */
export function useAddItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; items: CreateOrderInput['items'] }) =>
      ordersApi.addItems(v.id, v.items),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['tables'] });
    },
  });
}

/** Offline-capable: queues & optimistically marks the table OCCUPIED. */
export function useCreateOrder() {
  return useMutation<Order, Error, CreateOrderInput>({
    mutationKey: mk.createOrder,
  });
}

export function usePayOrder() {
  return useMutation<Order, Error, { id: string; input: PayOrderInput }>({
    mutationKey: mk.payOrder,
  });
}

export function useCancelOrder() {
  return useMutation<Order, Error, { id: string; reason: string }>({
    mutationKey: mk.cancelOrder,
  });
}

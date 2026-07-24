'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { menuApi } from '@/lib/api/endpoints';
import { qk } from '@/lib/query/keys';
import type { CreateMenuItemInput } from '@/types';

export function useMenu(category?: string) {
  return useQuery({
    queryKey: qk.menu(category),
    queryFn: () => menuApi.list({ category }),
  });
}

function invalidateMenu(qc: ReturnType<typeof useQueryClient>) {
  return qc.invalidateQueries({ queryKey: ['menu'] });
}

export function useCreateMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMenuItemInput) => menuApi.create(input),
    onSuccess: () => invalidateMenu(qc),
  });
}

export function useSetMenuAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; isAvailable: boolean }) =>
      menuApi.setAvailability(v.id, v.isAvailable),
    onSuccess: () => invalidateMenu(qc),
  });
}

export function useDeleteMenuItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => menuApi.remove(id),
    onSuccess: () => invalidateMenu(qc),
  });
}

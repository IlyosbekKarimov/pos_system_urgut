'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api/endpoints';
import type { CreateUserInput, UpdateUserInput } from '@/types';

const key = (restaurantId?: string) => ['users', restaurantId ?? 'self'];

export function useStaff(restaurantId?: string) {
  return useQuery({
    queryKey: key(restaurantId),
    queryFn: () => usersApi.list(restaurantId),
  });
}

export function useCreateStaff(restaurantId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => usersApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useUpdateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; input: UpdateUserInput }) =>
      usersApi.update(v.id, v.input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useDeleteStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

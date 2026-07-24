'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { restaurantsApi } from '@/lib/api/endpoints';
import type { CreateRestaurantInput } from '@/types';

const KEY = ['restaurants'];

export function useRestaurants() {
  return useQuery({ queryKey: KEY, queryFn: () => restaurantsApi.list() });
}

export function useCreateRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRestaurantInput) => restaurantsApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; input: Partial<CreateRestaurantInput> }) =>
      restaurantsApi.update(v.id, v.input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteRestaurant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => restaurantsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { restaurantsApi } from '@/lib/api/endpoints';
import type { CreateRestaurantInput } from '@/types';

const KEY = ['restaurant', 'current'];

/** Current restaurant settings (service %, currency, name) for the tenant. */
export function useRestaurantSettings() {
  return useQuery({ queryKey: KEY, queryFn: () => restaurantsApi.current() });
}

export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<CreateRestaurantInput>) =>
      restaurantsApi.updateCurrent(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

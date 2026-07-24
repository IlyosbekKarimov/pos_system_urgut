'use client';

import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/lib/api/endpoints';

export function useAdminSummary() {
  return useQuery({
    queryKey: ['reports', 'summary'],
    queryFn: () => reportsApi.summary(),
    refetchInterval: 30_000,
  });
}

export function usePlatformSummary() {
  return useQuery({
    queryKey: ['reports', 'platform'],
    queryFn: () => reportsApi.platform(),
  });
}

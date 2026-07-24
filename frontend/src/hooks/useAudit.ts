'use client';

import { useQuery } from '@tanstack/react-query';
import { auditApi } from '@/lib/api/endpoints';

export function useAuditLogs(actionType?: string) {
  return useQuery({
    queryKey: ['audit', actionType ?? 'all'],
    queryFn: () => auditApi.list(actionType),
  });
}

export function useAuditTypes() {
  return useQuery({ queryKey: ['audit', 'types'], queryFn: () => auditApi.types() });
}

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { tablesApi } from '@/lib/api/endpoints';
import { mk, qk } from '@/lib/query/keys';
import type { CreateTableInput, Table, TableStatus } from '@/types';

export function useTables(hall?: string) {
  return useQuery({
    queryKey: hall ? [...qk.tables, hall] : qk.tables,
    queryFn: () => tablesApi.list(hall),
  });
}

export function useCreateTable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTableInput) => tablesApi.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.tables }),
  });
}

export function useDeleteTable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tablesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.tables }),
  });
}

/** Uses the mutation defaults registered in client.ts (optimistic + offline). */
export function useSetTableStatus() {
  const qc = useQueryClient();
  return useMutation<Table, Error, { id: string; status: TableStatus }>({
    mutationKey: mk.setTableStatus,
    // mutationFn intentionally omitted — defaults provide it (resumable).
    onSettled: () => qc.invalidateQueries({ queryKey: qk.tables }),
  });
}

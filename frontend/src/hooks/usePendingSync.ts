'use client';

import { useIsMutating } from '@tanstack/react-query';

/**
 * Number of mutations currently in-flight or paused (waiting for network).
 * Powers the "N ta o'zgarish sinxronlanmoqda" badge.
 */
export function usePendingSync(): number {
  return useIsMutating();
}

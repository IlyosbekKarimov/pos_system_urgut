import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';

/**
 * Persists the React Query cache (queries + queued mutations) to localStorage.
 * On a fresh load — even offline — the app rehydrates the last-known data and
 * any unsent mutations, then replays them once back online.
 */
export function createPersister() {
  if (typeof window === 'undefined') return undefined;
  return createSyncStoragePersister({
    storage: window.localStorage,
    key: 'pos-query-cache',
    throttleTime: 1000,
  });
}
